#!/bin/bash
# Wrapper for sync_sharepoint_to_drive.py
# Pass --login on first run or to re-authenticate with Microsoft.
#
# Usage:
#   ./sync_sharepoint_to_drive.sh           # normal run
#   ./sync_sharepoint_to_drive.sh --login   # force Microsoft login

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$SCRIPT_DIR/.venv/bin/python3"

echo "────────────────────────────────"
"$VENV" "$SCRIPT_DIR/sync_sharepoint_to_drive.py" "$@"
