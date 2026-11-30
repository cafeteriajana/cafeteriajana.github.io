#!/bin/sh
# Stop: no deja terminar si scripts/check.sh falla. stop_hook_active evita el bucle.
entrada=$(cat)
if printf '%s' "$entrada" | grep -Eq '"stop_hook_active"[[:space:]]*:[[:space:]]*true'; then exit 0; fi
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
salida=$(sh scripts/check.sh 2>&1) && exit 0
printf 'scripts/check.sh falla, arréglalo antes de terminar:\n%s\n' "$salida" >&2
exit 2
