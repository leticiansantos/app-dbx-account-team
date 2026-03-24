# Databricks notebook source
# MAGIC %md
# MAGIC # Process Drive Meetings
# MAGIC
# MAGIC Reads files from a Google Drive folder, transcribes audio/video, and generates
# MAGIC meeting summaries (topics discussed + next steps) stored in Lakebase.
# MAGIC
# MAGIC **Supported file types**
# MAGIC - Audio/video: `.mp4`, `.mp3`, `.m4a`, `.wav`, `.ogg` → transcribed via Whisper
# MAGIC - Transcripts: `.vtt`, `.srt`, `.txt`, `.docx` → read directly
# MAGIC
# MAGIC **Idempotent**: only processes files not yet in `auto_meeting_summaries`.

# COMMAND ----------

# MAGIC %pip install google-api-python-client google-auth openai psycopg2-binary python-docx openai-whisper imageio-ffmpeg databricks-sdk>=0.40.0 -q

# COMMAND ----------

import imageio_ffmpeg, os, shutil
_ffmpeg_src = imageio_ffmpeg.get_ffmpeg_exe()
try:
    _ffmpeg_dst = "/usr/local/bin/ffmpeg"
    shutil.copy2(_ffmpeg_src, _ffmpeg_dst)
    os.chmod(_ffmpeg_dst, 0o755)
    print("✓ ffmpeg instalado em:", _ffmpeg_dst)
except PermissionError:
    # Fallback para notebooks interativos sem acesso root
    os.environ["PATH"] = os.path.dirname(_ffmpeg_src) + os.pathsep + os.environ.get("PATH", "")
    print("✓ ffmpeg via PATH:", _ffmpeg_src)

# COMMAND ----------

import os, re, json, tempfile, subprocess
from datetime import datetime, timezone
from pathlib import Path

# ── Env / secrets ─────────────────────────────────────────────────────────────

def _secret(scope, key, fallback_env=None):
    try:
        return dbutils.secrets.get(scope=scope, key=key)
    except Exception:
        pass
    if fallback_env:
        v = os.getenv(fallback_env)
        if v:
            return v
    return None

DRIVE_FOLDER_ID   = "1pu5QslJaVNs80EI7tnqSrnP5GoLeamA1"
DATABRICKS_HOST   = _secret("account-team", "databricks_host",  "DATABRICKS_HOST") or \
                    f"https://{spark.conf.get('spark.databricks.workspaceUrl')}"
DATABRICKS_TOKEN  = _secret("account-team", "databricks_token", "DATABRICKS_TOKEN") or \
                    dbutils.notebook.entry_point.getDbutils().notebook().getContext().apiToken().get()
DATABRICKS_MODEL  = os.getenv("DATABRICKS_MODEL", "databricks-meta-llama-3-3-70b-instruct")
QUOTA_PROJECT     = "gcp-sandbox-field-eng"

LAKEBASE_HOST     = _secret("account-team", "lakebase-host",     "LAKEBASE_HOST")
LAKEBASE_DATABASE = _secret("account-team", "lakebase-database", "LAKEBASE_DATABASE") or "accountteam"
LAKEBASE_USER     = _secret("account-team", "lakebase-user",     "LAKEBASE_USER")
LAKEBASE_ENDPOINT = _secret("account-team", "lakebase_endpoint", "LAKEBASE_ENDPOINT_PATH")
LAKEBASE_PROFILE  = os.getenv("LAKEBASE_CLI_PROFILE", "account-team")

# COMMAND ----------

# ── Google Drive auth ─────────────────────────────────────────────────────────

import google.auth
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload
import io

def get_drive_service():
    cred_json = _secret("account-team", "google_credentials_json")
    if cred_json:
        info = json.loads(cred_json)
        cred_type = info.get("type")
        if cred_type == "service_account":
            from google.oauth2 import service_account as sa_lib
            creds = sa_lib.Credentials.from_service_account_info(
                info,
                scopes=["https://www.googleapis.com/auth/drive.readonly"],
            )
        elif cred_type == "authorized_user":
            # OAuth2 user credentials (from gcloud auth application-default login)
            from google.oauth2.credentials import Credentials
            creds = Credentials(
                token=None,
                refresh_token=info["refresh_token"],
                token_uri=info.get("token_uri", "https://oauth2.googleapis.com/token"),
                client_id=info["client_id"],
                client_secret=info["client_secret"],
                quota_project_id=info.get("quota_project_id", QUOTA_PROJECT),
            )
            creds.refresh(Request())
        else:
            raise ValueError(f"Unsupported credential type: {cred_type}")
    else:
        creds, _ = google.auth.default(
            scopes=["https://www.googleapis.com/auth/drive.readonly"],
            quota_project_id=QUOTA_PROJECT,
        )
    return build("drive", "v3", credentials=creds, cache_discovery=False)

drive = get_drive_service()
print("✓ Google Drive conectado")

# COMMAND ----------

# ── List Drive files ──────────────────────────────────────────────────────────

TRANSCRIPT_EXTS = {".vtt", ".srt", ".txt", ".docx"}
AUDIO_VIDEO_EXTS = {".mp4", ".mp3", ".m4a", ".wav", ".ogg", ".webm"}

def list_drive_files():
    files = []
    page_token = None
    while True:
        resp = drive.files().list(
            q=f"'{DRIVE_FOLDER_ID}' in parents and trashed=false",
            fields="nextPageToken, files(id, name, mimeType, createdTime)",
            pageSize=100,
            pageToken=page_token,
        ).execute()
        for f in resp.get("files", []):
            ext = Path(f["name"]).suffix.lower()
            if ext in TRANSCRIPT_EXTS or ext in AUDIO_VIDEO_EXTS:
                files.append(f)
        page_token = resp.get("nextPageToken")
        if not page_token:
            break
    return files

all_files = list_drive_files()
print(f"  {len(all_files)} arquivos encontrados no Drive")

# COMMAND ----------

# ── Lakebase connection ───────────────────────────────────────────────────────

import psycopg2

def get_lakebase_token():
    # Pass host explicitly — WorkspaceClient() without args fails in job clusters
    from databricks.sdk import WorkspaceClient
    w = WorkspaceClient(host=DATABRICKS_HOST)
    result = w.api_client.do(
        "POST",
        "/api/2.0/postgres/credentials",
        body={"endpoint": LAKEBASE_ENDPOINT},
    )
    return result["token"]

def get_db_conn():
    return psycopg2.connect(
        host=LAKEBASE_HOST, port=5432,
        database=LAKEBASE_DATABASE, user=LAKEBASE_USER,
        password=get_lakebase_token(), sslmode="require",
    )

# Get IDs already processed
conn = get_db_conn()
cur = conn.cursor()
cur.execute("SELECT id FROM auto_meeting_summaries WHERE error IS NULL")
already_done = {row[0] for row in cur.fetchall()}
cur.close(); conn.close()

to_process = [f for f in all_files if f["id"] not in already_done]
print(f"  {len(already_done)} já processados, {len(to_process)} novos")

# COMMAND ----------

# ── Download helper ───────────────────────────────────────────────────────────

def download_file(file_id, dest_path):
    request = drive.files().get_media(fileId=file_id)
    with open(dest_path, "wb") as fh:
        downloader = MediaIoBaseDownload(fh, request)
        done = False
        while not done:
            _, done = downloader.next_chunk()

# COMMAND ----------

# ── Transcript extractors ─────────────────────────────────────────────────────

def parse_vtt(content):
    """Strip VTT/SRT timestamps and return plain text."""
    lines = content.splitlines()
    text_lines = []
    for line in lines:
        line = line.strip()
        if not line:
            continue
        if line.startswith("WEBVTT") or re.match(r"^\d+$", line):
            continue
        if re.match(r"[\d:.,]+ --> [\d:.,]+", line):
            continue
        # Remove speaker tags like <v Speaker>
        line = re.sub(r"<[^>]+>", "", line)
        if line:
            text_lines.append(line)
    return " ".join(text_lines)

def read_transcript_file(path):
    ext = Path(path).suffix.lower()
    if ext in (".vtt", ".srt"):
        return parse_vtt(open(path, encoding="utf-8", errors="replace").read())
    if ext == ".txt":
        return open(path, encoding="utf-8", errors="replace").read()
    if ext == ".docx":
        from docx import Document
        doc = Document(path)
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    return ""

# COMMAND ----------

# ── Whisper transcription ─────────────────────────────────────────────────────

_whisper_model = None

def transcribe_audio(path):
    global _whisper_model
    if _whisper_model is None:
        import whisper
        _whisper_model = whisper.load_model("base")
    result = _whisper_model.transcribe(str(path))
    return result["text"]

# COMMAND ----------

# ── LLM summarization ─────────────────────────────────────────────────────────

from openai import OpenAI

_llm = None

def get_llm():
    global _llm
    if _llm is None:
        _llm = OpenAI(
            api_key=DATABRICKS_TOKEN,
            base_url=f"{DATABRICKS_HOST.rstrip('/')}/serving-endpoints",
        )
    return _llm

def generate_summary(transcript, file_name, meeting_date_str):
    """Returns (email_subject, email_body, next_steps_list)."""
    # Truncate very long transcripts to avoid token limits (~60k chars ≈ ~15k tokens)
    MAX_CHARS = 60_000
    if len(transcript) > MAX_CHARS:
        transcript = transcript[:MAX_CHARS] + "\n[... transcript truncado ...]"

    prompt = f"""Você é um assistente especializado em reuniões de vendas da Databricks no Brasil.
Seu papel é redigir e-mails de follow-up profissionais para os clientes após cada reunião.

Reunião: {file_name}
Data: {meeting_date_str}

TRANSCRIÇÃO:
{transcript}

Com base na transcrição acima:
1. Identifique o nome da empresa cliente e os participantes (separe participantes da Databricks dos do cliente).
2. Redija um e-mail de follow-up em português, do ponto de vista da equipe Databricks (Leticia Santos e/ou Alexandre Stratikopoulos), endereçado aos participantes do cliente.
3. O e-mail deve ter tom profissional mas próximo, destacar os temas discutidos como contexto e focar nos próximos passos acordados.

Estrutura do e-mail:
- Saudação pelo nome dos participantes do cliente (ex: "Olá João e Maria,")
- Parágrafo de abertura agradecendo a reunião e mencionando o contexto principal
- Seção "Temas discutidos" com até 5 bullet points objetivos
- Seção "Próximos passos" com as ações acordadas, indicando responsável e prazo quando mencionado
- Fechamento cordial sem assinatura

Responda APENAS com JSON válido neste formato exato:
{{
  "email_subject": "Assunto sugerido do e-mail",
  "email_body": "Corpo completo do e-mail, com quebras de linha usando \\n",
  "next_steps": ["ação 1 - responsável", "ação 2", ...]
}}"""

    llm = get_llm()
    resp = llm.chat.completions.create(
        model=DATABRICKS_MODEL,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=1500,
        temperature=0.3,
    )
    raw = resp.choices[0].message.content.strip()

    # Extract JSON block if wrapped in markdown
    m = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw, re.DOTALL)
    if m:
        raw = m.group(1)

    try:
        data = json.loads(raw)
        return data.get("email_subject", ""), data.get("email_body", ""), data.get("next_steps", [])
    except json.JSONDecodeError:
        # Fallback: treat raw as email body
        return f"Resumo — {file_name}", raw, []

# COMMAND ----------

# ── Main processing loop ──────────────────────────────────────────────────────

errors = []

with tempfile.TemporaryDirectory() as tmp_dir:
    for file in to_process:
        fid   = file["id"]
        fname = file["name"]
        ext   = Path(fname).suffix.lower()
        # Parse meeting date from Drive createdTime (ISO 8601)
        created_raw = file.get("createdTime", "")
        try:
            meeting_dt = datetime.fromisoformat(created_raw.replace("Z", "+00:00"))
            meeting_date = meeting_dt.date().isoformat()
        except Exception:
            meeting_date = None

        print(f"\n→ {fname}  ({meeting_date or 'sem data'})")

        tmp_path = os.path.join(tmp_dir, fname)
        transcript = ""
        file_type = "transcript" if ext in TRANSCRIPT_EXTS else "media"
        email_subject = ""
        email_body = ""
        next_steps = []
        error = None

        try:
            # 1. Download
            print("   Baixando...")
            download_file(fid, tmp_path)

            # 2. Get transcript
            if ext in TRANSCRIPT_EXTS:
                print("   Lendo transcript...")
                transcript = read_transcript_file(tmp_path)
            else:
                print("   Transcrevendo áudio/vídeo (Whisper)...")
                transcript = transcribe_audio(tmp_path)

            if not transcript.strip():
                raise ValueError("Transcript vazio após processamento")

            # 3. Generate email summary
            print("   Gerando e-mail de follow-up com LLM...")
            email_subject, email_body, next_steps = generate_summary(transcript, fname, meeting_date or "desconhecida")
            print(f"   ✓ E-mail gerado ({len(next_steps)} próximos passos)")

        except Exception as e:
            error = str(e)
            print(f"   ✗ Erro: {error}")
            errors.append(fname)

        # 4. Upsert to Lakebase
        try:
            conn = get_db_conn()
            cur = conn.cursor()
            cur.execute("""
                INSERT INTO auto_meeting_summaries
                  (id, file_name, file_type, meeting_date, transcript, email_subject, summary, next_steps, processed_at, error, updated_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s::jsonb, NOW(), %s, NOW())
                ON CONFLICT (id) DO UPDATE SET
                  file_name     = EXCLUDED.file_name,
                  file_type     = EXCLUDED.file_type,
                  meeting_date  = EXCLUDED.meeting_date,
                  transcript    = EXCLUDED.transcript,
                  email_subject = EXCLUDED.email_subject,
                  summary       = EXCLUDED.summary,
                  next_steps    = EXCLUDED.next_steps,
                  processed_at  = EXCLUDED.processed_at,
                  error         = EXCLUDED.error,
                  updated_at    = NOW()
            """, (
                fid, fname, file_type, meeting_date,
                transcript[:100_000] if transcript else None,
                email_subject or None,
                email_body or None,
                json.dumps(next_steps),
                error,
            ))
            conn.commit()
            cur.close(); conn.close()
        except Exception as db_err:
            print(f"   ✗ Erro ao salvar no Lakebase: {db_err}")
            errors.append(f"{fname} (db)")

# COMMAND ----------

total = len(to_process)
ok    = total - len(errors)
print(f"\n{'='*50}")
print(f"Concluído: {ok}/{total} processados com sucesso")
if errors:
    print(f"Erros: {', '.join(errors)}")
    raise Exception(f"{len(errors)} arquivo(s) falharam")
