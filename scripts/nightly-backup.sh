#!/usr/bin/env bash
# Crontab: 30 3 * * * /path/to/scripts/nightly-backup.sh
# Encrypted nightly PostgreSQL backups with 30-day retention & off-site R2/S3 upload
set -euo pipefail

BACKUP_DIR="/var/backups/nahidshoppingbd"
mkdir -p "$BACKUP_DIR"
STAMP=$(date +"%Y-%m-%d_%H%M")
PLAIN_FILE="$BACKUP_DIR/nahidshoppingbd-$STAMP.sql.gz"
ENC_FILE="$PLAIN_FILE.gpg"

pg_dump "$DATABASE_URL" | gzip > "$PLAIN_FILE"

if [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase "$BACKUP_PASSPHRASE" -o "$ENC_FILE" "$PLAIN_FILE"
  rm -f "$PLAIN_FILE"
  FINAL_FILE="$ENC_FILE"
else
  echo "WARNING: BACKUP_PASSPHRASE not set — refusing to store unencrypted backup!" >&2
  rm -f "$PLAIN_FILE"
  exit 1
fi

# Off-site Cloudflare R2 / S3 upload (recommended: set R2_BUCKET and R2_ENDPOINT in cron env)
if [ -n "${R2_BUCKET:-}" ] && [ -n "${R2_ENDPOINT:-}" ]; then
  aws s3 cp "$FINAL_FILE" "s3://$R2_BUCKET/backups/" --endpoint-url "$R2_ENDPOINT"
  echo "Off-site R2 upload completed: $FINAL_FILE"
fi

# Retention: delete local encrypted backups older than 30 days
find "$BACKUP_DIR" -name "*.sql.gz.gpg" -type f -mtime +30 -delete
echo "Encrypted backup completed: $FINAL_FILE"
