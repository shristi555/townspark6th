#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/utils.sh"

require_cmd bun

FOLDERS_TO_EXCLUDE=("node_modules" "dist" "build" ".git" ".vscode" ".idea" "coverage")

cd "$GIT_ROOT"
log_info "Starting cleanup in: $GIT_ROOT"

exclude_args=()
for folder in "${FOLDERS_TO_EXCLUDE[@]}"; do
    [[ ${#exclude_args[@]} -gt 0 ]] && exclude_args+=(-o)
    exclude_args+=(-name "$folder" -prune)
done

log_info "Removing stray .d.ts files..."
find . \( "${exclude_args[@]}" \) -o -type f -name "*.d.ts" -exec rm -f {} +

log_info "Removing compiled .js files with matching .ts sources..."
while IFS= read -r -d '' js_file; do
    if [[ -f "${js_file%.js}.ts" ]]; then
        rm -f "$js_file"
    fi
done < <(find . \( "${exclude_args[@]}" \) -o -type f -name "*.js" -print0)

log_info "Removing all node_modules directories..."
find . -name "node_modules" -type d -prune -exec rm -rf {} +

log_info "Running clean bun install..."
bun install

log_info "Rebuilding project..."
bun run build --force

if [[ "$INSIDE_MONOREPO" == true ]]; then
    log_info "Rebuilding backend..."
    bun run build:backend --force
fi

log_info "Cleanup and rebuild complete."