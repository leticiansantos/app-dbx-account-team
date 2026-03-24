#!/bin/bash
# Wrapper for crontab — activates venv and runs the sync script.
# Logs output to ~/workspace/app-dbx-account-team/scripts/sync_salesforce.log

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG="$SCRIPT_DIR/sync_salesforce.log"
VENV="$SCRIPT_DIR/.venv/bin/python3"

echo "────────────────────────────────" >> "$LOG"
"$VENV" "$SCRIPT_DIR/sync_salesforce.py" >> "$LOG" 2>&1
echo "" >> "$LOG"
