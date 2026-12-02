#!/bin/sh
set -e
upload_dir="${UPLOAD_DIR:-/app/apps/api/uploads}"
mkdir -p "$upload_dir"
if [ "$(id -u)" = "0" ]; then
  chown -R app:app "$upload_dir"
  exec su-exec app "$@"
fi
exec "$@"
