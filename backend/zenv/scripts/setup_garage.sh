#!/usr/bin/env bash
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/utils.sh"

TARGET_ENV_FILE="$(get_backend_path ".env")"

S3_ENDPOINT="http://127.0.0.1:3900"
S3_REGION="garage"
PUBLIC_BUCKET_NAME="townspark-public"
PRIVATE_BUCKET_NAME="townspark-vault"
KEY_ALIAS_NAME="local-dev-key"

trap stop_garage EXIT
ensure_garage_running

# 1. Assign layout idempotently
NODE_ID="$(garage_cmd node id -q | cut -d'@' -f1)"
garage_cmd layout assign -z local -c 10G "$NODE_ID" >/dev/null
garage_cmd layout apply --version 1 >/dev/null 2>&1 || true

# 2. Ensure buckets exist
ensure_bucket() {
    local bucket="$1"
    if ! garage_cmd bucket info "$bucket" >/dev/null 2>&1; then
        log_info "Creating bucket '$bucket'..."
        garage_cmd bucket create "$bucket" >/dev/null
    else
        log_info "Bucket '$bucket' already exists."
    fi
}

ensure_bucket "$PUBLIC_BUCKET_NAME"
ensure_bucket "$PRIVATE_BUCKET_NAME"

# Expose public bucket over port 3902 for unsigned HTTP reads
garage_cmd bucket website --allow "$PUBLIC_BUCKET_NAME" >/dev/null

# 3. Replace any existing keys matching the alias with a fresh keypair
cleanup_existing_keys() {
    local key_name="$1"
    local existing_ids
    existing_ids="$(garage_cmd key list | awk -v name="$key_name" '$NF == name && $1 ~ /^GK/ {print $1}')"

    for id in $existing_ids; do
        log_info "Removing existing key '$key_name' (ID: $id)..."
        garage_cmd key delete "$id" --yes >/dev/null
    done
}

create_key() {
    local key_name="$1"
    cleanup_existing_keys "$key_name"

    log_info "Creating fresh key '$key_name'..."
    local output
    output="$(garage_cmd key create "$key_name")"

    KEY_ID="$(awk '/Key ID:/ {print $3}' <<< "$output")"
    SECRET_KEY="$(awk '/Secret key:/ {print $3}' <<< "$output")"

    if [[ -z "$KEY_ID" || -z "$SECRET_KEY" ]]; then
        log_err "Failed to parse Key ID or Secret Key from Garage output."
        exit 1
    fi
}

create_key "$KEY_ALIAS_NAME"

# 4. Grant and verify bucket permissions
grant_bucket_access() {
    local bucket="$1"
    local allowed_key
    allowed_key="$(garage_cmd bucket allow --read --write --owner "$bucket" --key "$KEY_ID" | awk '/GK/ {print $2}')"

    if [[ "$allowed_key" != "$KEY_ID" ]]; then
        log_err "Bucket permission verification failed for '$bucket' (got: '${allowed_key:-none}')."
        exit 1
    fi
    log_info "Granted read/write/owner on '$bucket' to $KEY_ID."
}

grant_bucket_access "$PUBLIC_BUCKET_NAME"
grant_bucket_access "$PRIVATE_BUCKET_NAME"

# 5. Update .env cleanly
update_env_file() {
    local env_file="$1"
    touch "$env_file"

    log_info "Updating $env_file..."
    sed -i.bak \
        -e '/# === GARAGE AUTO-GENERATED CONFIG ===/,/# === END GARAGE AUTO-GENERATED CONFIG ===/d' \
        -e '/^S3_ENDPOINT=/d' \
        -e '/^S3_REGION=/d' \
        -e '/^S3_PUBLIC_BUCKET_NAME=/d' \
        -e '/^S3_PRIVATE_BUCKET_NAME=/d' \
        -e '/^S3_SECRET_KEY_ID=/d' \
        -e '/^S3_SECRET_ACCESS_KEY=/d' "$env_file"
    rm -f "${env_file}.bak"

    cat << EOF >> "$env_file"

# === GARAGE AUTO-GENERATED CONFIG ===
# WARNING: Auto-managed by setup.sh. Re-run setup.sh to regenerate keys cleanly.
S3_ENDPOINT="$S3_ENDPOINT"
S3_REGION="$S3_REGION"
S3_PUBLIC_BUCKET_NAME="$PUBLIC_BUCKET_NAME"
S3_PRIVATE_BUCKET_NAME="$PRIVATE_BUCKET_NAME"
S3_SECRET_KEY_ID="$KEY_ID"
S3_SECRET_ACCESS_KEY="$SECRET_KEY"
# === END GARAGE AUTO-GENERATED CONFIG ===
EOF

    log_info "Updated $env_file with Key ID: $KEY_ID"
}

update_env_file "$TARGET_ENV_FILE"