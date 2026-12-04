#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/utils.sh"

require_cmd bun

TEST_DB_PATH="$(get_backend_path ".dev/db/test.sqlite")"
ENV_TEST_PATH="$(get_backend_path ".env.test")"

cleanup() {
    stop_garage
    if [[ -f "$TEST_DB_PATH" ]]; then
        log_info "Removing test database: $TEST_DB_PATH"
        rm -f "$TEST_DB_PATH"
    fi
}
trap cleanup EXIT

ensure_garage_running
run_in_backend env CONSOLE_LOG_ERRORS="false" bun --env-file="$ENV_TEST_PATH" test "$@"