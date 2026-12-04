#!/usr/bin/env bash
set -euo pipefail

# Prevent double-sourcing
[[ -n "${_UTILS_SH_LOADED:-}" ]] && return 0
readonly _UTILS_SH_LOADED=1

# ------------------------------------------------------------------------------
# Logging (always writes to stderr so stdout stays safe for command substitution)
# ------------------------------------------------------------------------------
log_info() { echo "▸ $*" >&2; }
log_warn() { echo "⚠ $*" >&2; }
log_err()  { echo "❌ $*" >&2; }

# ------------------------------------------------------------------------------
# Repo & Monorepo Path Resolution
# ------------------------------------------------------------------------------
GIT_ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

# Auto-detect monorepo unless explicitly overridden via INSIDE_MONOREPO
if [[ -z "${INSIDE_MONOREPO:-}" ]]; then
    if [[ -d "$GIT_ROOT/backend" && -d "$GIT_ROOT/frontend" ]]; then
        INSIDE_MONOREPO=true
    else
        INSIDE_MONOREPO=false
    fi
fi

if [[ "$INSIDE_MONOREPO" == true ]]; then
    FRONTEND_PATH="$GIT_ROOT/frontend"
    BACKEND_PATH="$GIT_ROOT/backend"
else
    FRONTEND_PATH="$GIT_ROOT"
    BACKEND_PATH="$GIT_ROOT"
fi

readonly GIT_ROOT INSIDE_MONOREPO FRONTEND_PATH BACKEND_PATH

# Internal resolver: handles "./foo", "foo", "../foo", empty args, and absolute paths
_resolve_path() {
    local base="$1"
    local target="${2:-.}"

    if [[ "$target" == /* ]]; then
        realpath  "$target"
    else
        realpath "$base/$target"
    fi
}

get_root_path()     { _resolve_path "$GIT_ROOT"      "${1:-.}"; }
get_backend_path()  { _resolve_path "$BACKEND_PATH"  "${1:-.}"; }
get_frontend_path() { _resolve_path "$FRONTEND_PATH" "${1:-.}"; }

# ------------------------------------------------------------------------------
# Shared Config & Helpers
# ------------------------------------------------------------------------------
GARAGE_CONFIG_FILE="${GARAGE_CONFIG_FILE:-$(get_backend_path "garage.toml")}"
export CONFIG_FILE="$GARAGE_CONFIG_FILE"
GARAGE_PID=""

require_cmd() {
    local cmd="$1"
    if ! command -v "$cmd" >/dev/null 2>&1; then
        log_err "Required command '$cmd' not found in PATH."
        exit 1
    fi
}

run_in_backend() {
    local exit_code=0
    (cd "$BACKEND_PATH" && "$@") || exit_code=$?

    if [[ $exit_code -ne 0 ]]; then
        echo "" >&2
        log_err "Command failed with exit code $exit_code: $*"
        log_info "Debug manually: cd \"$BACKEND_PATH\" && $*"
        exit "$exit_code"
    fi
}

# ------------------------------------------------------------------------------
# Garage Daemon Lifecycle
# ------------------------------------------------------------------------------
garage_cmd() {
    garage -c "$GARAGE_CONFIG_FILE" "$@"
}

is_garage_running() {
    garage_cmd status >/dev/null 2>&1
}

ensure_garage_running() {
    require_cmd garage

    if [[ ! -f "$GARAGE_CONFIG_FILE" ]]; then
        log_err "Garage config not found: $GARAGE_CONFIG_FILE"
        exit 1
    fi

    if is_garage_running; then
        log_info "Garage daemon is already running ($GARAGE_CONFIG_FILE)."
        return 0
    fi

    log_info "Starting Garage daemon ($GARAGE_CONFIG_FILE)..."
    RUST_LOG=garage=warn garage_cmd server &
    GARAGE_PID=$!

    for _ in {1..50}; do
        if is_garage_running; then
            log_info "Garage daemon is ready (PID: $GARAGE_PID)."
            return 0
        fi
        # Abort early if the background process crashed immediately
        if ! kill -0 "$GARAGE_PID" 2>/dev/null; then
            log_err "Garage daemon exited unexpectedly during startup."
            exit 1
        fi
        sleep 0.1
    done

    log_err "Timed out waiting for Garage daemon to initialize."
    stop_garage
    exit 1
}

stop_garage() {
    # Only stop Garage if THIS script started it
    if [[ -n "$GARAGE_PID" ]] && kill -0 "$GARAGE_PID" 2>/dev/null; then
        log_info "Shutting down temporary Garage server (PID: $GARAGE_PID)..."
        kill "$GARAGE_PID" 2>/dev/null || true
        wait "$GARAGE_PID" 2>/dev/null || true
        GARAGE_PID=""
    fi
}