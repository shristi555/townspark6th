#!/usr/bin/env bash

# Find the root directory of the project
ROOT_DIR=$(git rev-parse --show-toplevel 2>/dev/null)

# Fallback in case the script isn't run inside a git repository
if [ -z "$ROOT_DIR" ]; then
  ROOT_DIR=$(pwd)
fi

cd "$ROOT_DIR" || exit 1

possibleWorkspaces=("." "backend" "frontend" "database" "typebox" "drizzle-typebox")

# Clean node_modules in a single pass
for workspace in "${possibleWorkspaces[@]}"; do
  if [ -d "$workspace/node_modules" ]; then
    echo "Removing node_modules in: $workspace"
    rm -rf "$workspace/node_modules"
  fi
done

#  Reinstall everything efficiently from the root
echo "Reinstalling all dependencies with Bun..."
bun install
