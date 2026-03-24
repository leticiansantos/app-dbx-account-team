#!/usr/bin/env python3
"""
sync_sharepoint_to_drive.py
Copies new files from Alexandre's OneDrive Recordings folder to a shared Google Drive folder.
Skips files already present (matched by name). Tokens are cached locally.

Usage:
  python3 sync_sharepoint_to_drive.py          # normal run
  python3 sync_sharepoint_to_drive.py --login  # force re-login to Microsoft

OneDrive source : alexandre.stratikopoulos@databricks.com / Documents/Recordings
Google Drive dst: https://drive.google.com/drive/folders/1pu5QslJaVNs80EI7tnqSrnP5GoLeamA1
"""

import sys
import os
import json
import tempfile
import time
import pathlib
import argparse
from datetime import datetime

import requests
import msal
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import service_account
import google.auth
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

# ── Config ────────────────────────────────────────────────────────────────────

ONEDRIVE_USER       = "alexandre.stratikopoulos@databricks.com"
ONEDRIVE_FOLDER     = "Documents/Recordings"

DRIVE_FOLDER_ID     = "1pu5QslJaVNs80EI7tnqSrnP5GoLeamA1"
QUOTA_PROJECT       = "gcp-sandbox-field-eng"

# Azure app registration — public client (no secret needed, device code flow)
# Using the well-known Microsoft "Azure CLI" app ID works for personal/work accounts.
# For org tenants that restrict device code, a custom app registration is needed.
AZURE_CLIENT_ID     = "04b07795-8ddb-461a-bbee-02f9e1bf7b46"   # MS Azure CLI public app
AZURE_TENANT_ID     = "9f37a392-f0ae-4280-9796-f1864a10effc"   # databricksinc tenant

TOKEN_CACHE_FILE    = pathlib.Path(__file__).parent / ".msal_token_cache.json"

SCRIPT_DIR = pathlib.Path(__file__).parent
LOG_FILE   = SCRIPT_DIR / "sync_sharepoint_to_drive.log"


# ── Logging ───────────────────────────────────────────────────────────────────

def log(msg):
    ts = datetime.now().strftime("%H:%M:%S")
    line = f"[{ts}] {msg}"
    print(line)
    with open(LOG_FILE, "a") as f:
        f.write(line + "\n")


# ── Microsoft auth ────────────────────────────────────────────────────────────

def _load_token_cache():
    cache = msal.SerializableTokenCache()
    if TOKEN_CACHE_FILE.exists():
        cache.deserialize(TOKEN_CACHE_FILE.read_text())
    return cache


def _save_token_cache(cache):
    if cache.has_state_changed:
        TOKEN_CACHE_FILE.write_text(cache.serialize())


def get_ms_token(force_login=False):
    """Return a valid Microsoft Graph access token, prompting for device code if needed."""
    cache = _load_token_cache()
    app = msal.PublicClientApplication(
        AZURE_CLIENT_ID,
        authority=f"https://login.microsoftonline.com/{AZURE_TENANT_ID}",
        token_cache=cache,
    )

    scopes = ["https://graph.microsoft.com/Files.Read", "https://graph.microsoft.com/User.Read"]

    # Try silent refresh first (unless forced)
    if not force_login:
        accounts = app.get_accounts()
        if accounts:
            result = app.acquire_token_silent(scopes, account=accounts[0])
            if result and "access_token" in result:
                _save_token_cache(cache)
                return result["access_token"]

    # Device code flow
    flow = app.initiate_device_flow(scopes=scopes)
    if "user_code" not in flow:
        raise RuntimeError(f"Device flow failed: {flow.get('error_description', flow)}")

    print("\n" + "=" * 60)
    print(flow["message"])
    print("=" * 60 + "\n")

    result = app.acquire_token_by_device_flow(flow)
    if "access_token" not in result:
        raise RuntimeError(f"MS auth failed: {result.get('error_description', result)}")

    _save_token_cache(cache)
    return result["access_token"]


# ── OneDrive helpers ──────────────────────────────────────────────────────────

def graph_get(token, path, stream=False):
    headers = {"Authorization": f"Bearer {token}"}
    url = f"https://graph.microsoft.com/v1.0{path}"
    r = requests.get(url, headers=headers, stream=stream)
    r.raise_for_status()
    return r


def list_onedrive_files(token):
    """Return list of dicts with name, id, size, created datetime, mime type."""
    # Encode the folder path for the API
    path = f"/users/{ONEDRIVE_USER}/drive/root:/{ONEDRIVE_FOLDER}:/children"
    items = []
    url_override = None

    while True:
        if url_override:
            r = requests.get(url_override, headers={"Authorization": f"Bearer {token}"})
            r.raise_for_status()
            data = r.json()
        else:
            data = graph_get(token, path).json()

        for item in data.get("value", []):
            # Skip folders
            if "folder" in item:
                continue
            items.append({
                "id":       item["id"],
                "name":     item["name"],
                "size":     item.get("size", 0),
                "created":  item.get("createdDateTime"),
                "mime":     item.get("file", {}).get("mimeType", ""),
                "download": item.get("@microsoft.graph.downloadUrl"),
            })

        url_override = data.get("@odata.nextLink")
        if not url_override:
            break

    return items


def download_onedrive_file(token, item, dest_path):
    """Download an OneDrive file to dest_path."""
    url = item.get("download")
    if not url:
        # Fetch a fresh download URL
        data = graph_get(token, f"/users/{ONEDRIVE_USER}/drive/items/{item['id']}").json()
        url = data.get("@microsoft.graph.downloadUrl")
        if not url:
            raise RuntimeError(f"No download URL for {item['name']}")

    r = requests.get(url, stream=True)
    r.raise_for_status()
    with open(dest_path, "wb") as f:
        for chunk in r.iter_content(chunk_size=1024 * 1024):
            f.write(chunk)


# ── Google Drive helpers ──────────────────────────────────────────────────────

def get_drive_service():
    creds, _ = google.auth.default(
        scopes=["https://www.googleapis.com/auth/drive"],
        quota_project_id=QUOTA_PROJECT,
    )
    return build("drive", "v3", credentials=creds, cache_discovery=False)


def list_drive_filenames(service):
    """Return set of filenames already in the destination Drive folder."""
    names = set()
    page_token = None
    while True:
        resp = service.files().list(
            q=f"'{DRIVE_FOLDER_ID}' in parents and trashed=false",
            fields="nextPageToken, files(name)",
            pageToken=page_token,
        ).execute()
        for f in resp.get("files", []):
            names.add(f["name"])
        page_token = resp.get("nextPageToken")
        if not page_token:
            break
    return names


def upload_to_drive(service, local_path, filename, mime_type, created_time):
    """Upload a local file to Drive with the original creation time as metadata."""
    # Drive accepts RFC 3339 for createdTime
    meta = {
        "name": filename,
        "parents": [DRIVE_FOLDER_ID],
        "createdTime": created_time,   # preserve original date
    }
    media = MediaFileUpload(local_path, mimetype=mime_type or "application/octet-stream",
                            resumable=True)
    req = service.files().create(body=meta, media_body=media, fields="id,name")
    response = None
    while response is None:
        _, response = req.next_chunk()
    return response


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--login", action="store_true", help="Force re-login to Microsoft")
    args = parser.parse_args()

    start = datetime.now()
    log(f"{'─'*50}")
    log(f"Iniciando sync SharePoint → Google Drive")

    # Auth
    log("  Autenticando com Microsoft Graph...")
    ms_token = get_ms_token(force_login=args.login)
    log("  ✓ Token Microsoft obtido")

    log("  Autenticando com Google Drive...")
    drive_service = get_drive_service()
    log("  ✓ Google Drive conectado")

    # List files
    log(f"  Listando arquivos em {ONEDRIVE_FOLDER}...")
    od_files = list_onedrive_files(ms_token)
    log(f"  {len(od_files)} arquivos encontrados no OneDrive")

    log(f"  Listando arquivos já existentes no Drive...")
    existing = list_drive_filenames(drive_service)
    log(f"  {len(existing)} arquivos já no Drive")

    # Filter new files
    to_copy = [f for f in od_files if f["name"] not in existing]
    log(f"  {len(to_copy)} arquivos novos para copiar")

    if not to_copy:
        log("  Nada a copiar. Concluído.")
        return

    # Copy
    copied = 0
    failed = []
    with tempfile.TemporaryDirectory() as tmp_dir:
        for item in to_copy:
            name = item["name"]
            size_mb = item["size"] / (1024 * 1024)
            log(f"  → Copiando: {name} ({size_mb:.1f} MB)")
            tmp_path = os.path.join(tmp_dir, name)
            try:
                download_onedrive_file(ms_token, item, tmp_path)
                upload_to_drive(drive_service, tmp_path, name, item["mime"], item["created"])
                copied += 1
                log(f"    ✓ {name}")
            except Exception as e:
                log(f"    ✗ {name}: {e}")
                failed.append(name)

    elapsed = (datetime.now() - start).seconds
    log(f"Concluído em {elapsed}s — {copied} copiados, {len(failed)} erros")
    if failed:
        log(f"  Erros: {', '.join(failed)}")
        sys.exit(1)


if __name__ == "__main__":
    main()
