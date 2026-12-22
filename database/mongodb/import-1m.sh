#!/usr/bin/env bash
# Muat 1.000.000 dokumen harga simulasi ke MongoDB lokal.
# Pakai: ./import-1m.sh
#        ./import-1m.sh mongoimport
set -euo pipefail

cd "$(dirname "$0")"

MODE="${1:-insert}"
HOST="${MONGO_HOST:-127.0.0.1}"
PORT="${MONGO_PORT:-27017}"
if [[ -n "${MONGO_URI:-}" ]]; then
  URI_ARGS=(--uri "$MONGO_URI")
else
  URI_ARGS=(--host "$HOST" --port "$PORT")
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js tidak ada di PATH." >&2
  exit 1
fi

if [[ ! -d node_modules/mongodb ]]; then
  npm install
fi

node setup.js --reset "${URI_ARGS[@]}"

if [[ "$MODE" == "mongoimport" ]]; then
  if ! command -v mongoimport >/dev/null 2>&1; then
    echo "mongoimport tidak ada di PATH. Pasang MongoDB Database Tools, atau jalankan tanpa argumen (insertMany)." >&2
    exit 1
  fi
  if [[ -n "${MONGO_URI:-}" ]]; then
    node generate-1m.mjs --ndjson - | mongoimport --uri "$MONGO_URI" --db hpn_monitor --collection harga_harian
  else
    node generate-1m.mjs --ndjson - | mongoimport --host "$HOST" --port "$PORT" --db hpn_monitor --collection harga_harian
  fi
elif [[ "$MODE" == "insert" ]]; then
  node generate-1m.mjs --insert "${URI_ARGS[@]}"
else
  echo "Mode tidak dikenal: $MODE. Pakai insert atau mongoimport." >&2
  exit 1
fi

echo "Selesai. Demo query: mongosh --quiet --host $HOST --port $PORT benchmark-queries.js"
