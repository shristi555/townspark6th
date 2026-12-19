#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/utils.sh"

require_cmd bun
trap stop_garage EXIT

ensure_garage_running
# run_in_backend bun dev "$@"