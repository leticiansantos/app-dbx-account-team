#!/usr/bin/env python3
"""
sync_salesforce.py
Reads Grego's accounts + UCOs from Logfood (main.sfdc_bronze) and syncs to Lakebase.
Designed to run as a local cron job (daily at 6am).

Profiles used:
  - logfood       → Azure workspace with main.sfdc_bronze
  - account-team  → FE-VM workspace / Lakebase
"""

import json
import subprocess
import sys
import time
from datetime import datetime

import psycopg2
from databricks.sdk import WorkspaceClient
from databricks.sdk.service.sql import StatementState

# ── Config ────────────────────────────────────────────────────────────────────

LOGFOOD_PROFILE    = "logfood"
LAKEBASE_PROFILE   = "account-team"
WAREHOUSE_ID       = "071969b1ec9a91ca"   # Shared SQL Endpoint - Cutting Edge
GREGO_NAME         = "Stratikopoulos"

LAKEBASE_HOST      = "ep-young-lake-d1vo9oph.database.us-west-2.cloud.databricks.com"
LAKEBASE_DATABASE  = "accountteam"
LAKEBASE_USER      = "leticia.santos@databricks.com"
LAKEBASE_ENDPOINT  = "projects/account-team-db/branches/production/endpoints/primary"

# ── Logfood query ─────────────────────────────────────────────────────────────

QUERY = f"""
SELECT
    uc.Id                        AS uco_id,
    uc.Name                      AS uco_name,
    a.Id                         AS account_id,
    a.Name                       AS account_name,
    uc.Stages__c                 AS stage,
    uc.Implementation_Status__c  AS health,
    uc.Demand_Plan_Next_Steps__c AS reason,
    uc.Full_Production_Date__c   AS target_live,
    uc.Use_Case_Type__c          AS products
FROM main.sfdc_bronze.usecase__c uc
JOIN main.sfdc_bronze.account a
    ON uc.Account__c = a.Id
    AND a.processDate      = (SELECT MAX(processDate) FROM main.sfdc_bronze.account)
JOIN main.sfdc_bronze.accountteammember atm
    ON a.Id = atm.AccountId
    AND atm.processDate    = (SELECT MAX(processDate) FROM main.sfdc_bronze.accountteammember)
JOIN main.sfdc_bronze.user u
    ON atm.UserId = u.Id
    AND u.processDate      = (SELECT MAX(processDate) FROM main.sfdc_bronze.user)
WHERE uc.processDate       = (SELECT MAX(processDate) FROM main.sfdc_bronze.usecase__c)
  AND u.Name LIKE '%{GREGO_NAME}%'
  AND atm.TeamMemberRole   = 'Account Executive'
  AND uc.Stages__c NOT IN  ('Lost', 'Disqualified', 'U6')
ORDER BY a.Name, uc.Stages__c
"""

def run_logfood_query():
    """Execute SQL against Logfood and return list of row dicts."""
    client = WorkspaceClient(profile=LOGFOOD_PROFILE)

    print("  Submitting query to Logfood...")
    stmt = client.statement_execution.execute_statement(
        warehouse_id=WAREHOUSE_ID,
        statement=QUERY,
        wait_timeout="50s",
    )

    # Poll until done
    while stmt.status.state in (StatementState.PENDING, StatementState.RUNNING):
        time.sleep(3)
        stmt = client.statement_execution.get_statement(stmt.statement_id)
        print(f"  ... {stmt.status.state.value}")

    if stmt.status.state != StatementState.SUCCEEDED:
        raise RuntimeError(f"Logfood query failed: {stmt.status.error}")

    cols = [col.name for col in stmt.manifest.schema.columns]
    rows = []

    # Fetch all chunks
    total_chunks = stmt.manifest.total_chunk_count or 1
    for i in range(total_chunks):
        chunk = client.statement_execution.get_statement_result_chunk_n(stmt.statement_id, i)
        if chunk.data_array:
            for row in chunk.data_array:
                rows.append(dict(zip(cols, row)))

    return rows

# ── Lakebase connection ───────────────────────────────────────────────────────

def get_lakebase_token():
    result = subprocess.run(
        ["databricks", "postgres", "generate-database-credential",
         LAKEBASE_ENDPOINT, "-p", LAKEBASE_PROFILE, "-o", "json"],
        capture_output=True, text=True, check=True,
    )
    return json.loads(result.stdout)["token"]

def get_db_conn():
    return psycopg2.connect(
        host=LAKEBASE_HOST, port=5432,
        database=LAKEBASE_DATABASE, user=LAKEBASE_USER,
        password=get_lakebase_token(), sslmode="require",
    )

# ── Sync ──────────────────────────────────────────────────────────────────────

def sync(rows):
    # Derive distinct accounts from the UCO result set
    accounts = {r["account_id"]: r["account_name"] for r in rows}

    conn = get_db_conn()
    cur  = conn.cursor()

    # Upsert accounts — ON CONFLICT preserves account_profiles (FK cascade)
    for account_id, account_name in accounts.items():
        cur.execute("""
            INSERT INTO accounts (id, name, updated_at)
            VALUES (%s, %s, NOW())
            ON CONFLICT (id) DO UPDATE SET
                name       = EXCLUDED.name,
                updated_at = NOW()
        """, (account_id, account_name))
    conn.commit()
    print(f"  ✓ {len(accounts)} contas upsertadas")

    # Overwrite UCOs
    cur.execute("DELETE FROM ucos")
    for r in rows:
        products = [p.strip() for p in (r["products"] or "").split(";") if p.strip()]
        cur.execute("""
            INSERT INTO ucos (id, account_id, name, stage, health, reason, target_live, products, updated_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, NOW())
            ON CONFLICT (id) DO UPDATE SET
                account_id  = EXCLUDED.account_id,
                name        = EXCLUDED.name,
                stage       = EXCLUDED.stage,
                health      = EXCLUDED.health,
                reason      = EXCLUDED.reason,
                target_live = EXCLUDED.target_live,
                products    = EXCLUDED.products,
                updated_at  = NOW()
        """, (
            r["uco_id"], r["account_id"], r["uco_name"],
            r["stage"], r["health"], r["reason"],
            r["target_live"], json.dumps(products),
        ))
    conn.commit()
    print(f"  ✓ {len(rows)} UCOs sobrescritos")

    cur.close()
    conn.close()

# ── Main ──────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    start = datetime.now()
    print(f"[{start:%Y-%m-%d %H:%M:%S}] Iniciando sync Salesforce → Lakebase")
    try:
        rows = run_logfood_query()
        print(f"  Logfood: {len(rows)} UCOs encontrados")
        sync(rows)
        elapsed = (datetime.now() - start).seconds
        print(f"[{datetime.now():%H:%M:%S}] ✅ Concluído em {elapsed}s")
    except Exception as e:
        print(f"[{datetime.now():%H:%M:%S}] ❌ Erro: {e}", file=sys.stderr)
        sys.exit(1)
