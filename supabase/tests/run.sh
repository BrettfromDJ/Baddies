#!/usr/bin/env bash
# Runs the migration and access-rule checks against a throwaway local Postgres.
set -euo pipefail
cd "$(dirname "$0")/../.."
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true); export PATH="${BIN:+$BIN:}$PATH"
D=$(mktemp -d); RUN=()
if [ "$(id -u)" = 0 ]; then chown postgres "$D"; RUN=(runuser -u postgres --); fi
"${RUN[@]}" env PATH="$PATH" initdb -D "$D/db" -A trust -U postgres >/dev/null
"${RUN[@]}" env PATH="$PATH" pg_ctl -D "$D/db" -o "-k $D -c listen_addresses=''" -w start >/dev/null
trap '"${RUN[@]}" env PATH="$PATH" pg_ctl -D "$D/db" -m immediate stop >/dev/null; rm -rf "$D"' EXIT
psql -h "$D" -U postgres -At -f supabase/tests/rls.sql 2>&1 | grep -E "ok:|FAILED|ERROR" | sed 's/.*NOTICE:  //'
psql_status=${PIPESTATUS[0]}; [ "$psql_status" = 0 ] && echo "All database checks passed" || exit 1
