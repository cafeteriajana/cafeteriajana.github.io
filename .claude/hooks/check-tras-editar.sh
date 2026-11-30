#!/bin/sh
# PostToolUse (Edit|Write): pasa scripts/check.sh; si falla, exit 2 para que el error vuelva a Claude.
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
salida=$(sh scripts/check.sh 2>&1) && exit 0
printf '%s\n' "$salida" >&2
exit 2
