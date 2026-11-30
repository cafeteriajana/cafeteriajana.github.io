#!/bin/sh
# PreToolUse (Bash): bloquea cualquier push; los commits sí se permiten.
comando=$(jq -r '.tool_input.command // ""' 2>/dev/null)
if printf '%s' "$comando" | grep -Eq '(^|[^[:alnum:]_-])git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*[[:space:]]+push([[:space:]]|$)'; then
  echo "El push lo hace Adam tras revisar" >&2
  exit 2
fi
exit 0
