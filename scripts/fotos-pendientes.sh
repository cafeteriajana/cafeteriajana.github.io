#!/bin/sh
# Lista las fotos de platos y del local que aún no están en img/.
cd "$(dirname "$0")/.." || exit 1
exec node scripts/check.mjs --fotos
