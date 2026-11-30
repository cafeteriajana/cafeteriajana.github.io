#!/bin/sh
# Validación de la carta (ver scripts/check.mjs). Exit ≠ 0 si hay errores.
cd "$(dirname "$0")/.." || exit 1
exec node scripts/check.mjs "$@"
