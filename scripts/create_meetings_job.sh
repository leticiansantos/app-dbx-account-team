#!/bin/bash
# Creates the Databricks job for processing Drive meetings.
# Run once; copy the returned job_id to server/.env → PROCESS_MEETINGS_JOB_ID
#
# Prerequisites:
#   - Notebook uploaded to Databricks workspace at /Shared/process_drive_meetings
#     (upload notebooks/process_drive_meetings.py via the Databricks UI or CLI)
#   - Databricks secrets configured (or rely on env vars passed as job params)
#
# Usage:
#   ./create_meetings_job.sh

PROFILE="account-team"
HOST=$(databricks auth env -p "$PROFILE" 2>/dev/null | grep DATABRICKS_HOST | cut -d= -f2)
TOKEN=$(databricks auth token -p "$PROFILE" 2>/dev/null | grep token | awk '{print $2}')

# Upload the notebook first
echo "→ Uploading notebook to workspace..."
databricks workspace import \
  --file "$(dirname "$0")/../notebooks/process_drive_meetings.py" \
  --format SOURCE \
  --language PYTHON \
  --overwrite \
  /Shared/process_drive_meetings \
  -p "$PROFILE"

echo "→ Creating job..."
JOB_ID=$(databricks jobs create --json '{
  "name": "Process Drive Meetings",
  "tasks": [
    {
      "task_key": "process_meetings",
      "notebook_task": {
        "notebook_path": "/Shared/process_drive_meetings",
        "source": "WORKSPACE"
      },
      "new_cluster": {
        "spark_version": "15.4.x-scala2.12",
        "node_type_id": "i3.xlarge",
        "num_workers": 0,
        "spark_env_vars": {
          "DATABRICKS_MODEL": "databricks-meta-llama-3-3-70b-instruct",
          "LAKEBASE_CLI_PROFILE": "account-team"
        }
      },
      "timeout_seconds": 3600
    }
  ],
  "schedule": {
    "quartz_cron_expression": "0 0 6 * * ?",
    "timezone_id": "America/Sao_Paulo",
    "pause_status": "UNPAUSED"
  },
  "max_concurrent_runs": 1
}' -p "$PROFILE" | jq -r '.job_id')

echo ""
echo "✅ Job criado com ID: $JOB_ID"
echo ""
echo "Adicione ao server/.env:"
echo "  PROCESS_MEETINGS_JOB_ID=$JOB_ID"
