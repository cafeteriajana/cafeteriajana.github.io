#!/bin/sh
# PreToolUse (Bash): bloquea cualquier `git push`; los commits sí se permiten.
# Fallo cerrado: si falta jq o no puede leer la entrada, bloquea todo lo que mencione "push".
entrada=$(cat)
bloquear() { echo "El push lo hace Adam tras revisar${1:+ ($1)}" >&2; exit 2; }

# Sin jq no se puede analizar el comando: se bloquea cualquier cosa que contenga "push".
sin_jq() {
  case "$entrada" in *push*) bloquear "$1; se bloquea por precaución" ;; esac
  exit 0
}
command -v jq >/dev/null 2>&1 || sin_jq "falta jq"

# Comando original y comando "limpio": sin cuerpos de heredoc ni texto entre comillas,
# así "git push" dentro de un mensaje de commit no cuenta como push.
original=$(printf '%s' "$entrada" | jq -r '.tool_input.command // ""' 2>/dev/null) || sin_jq "jq falló"
limpio=$(printf '%s' "$entrada" | jq -r '
  .tool_input.command // ""
  | gsub("\\\\[\\s\\S]"; "")
  | gsub("<<-?[ \\t]*[\"\\x27]?(?<d>[A-Za-z_][A-Za-z0-9_]*)[\"\\x27]?(?<resto>[^\\n]*)\\n[\\s\\S]*?\\n[ \\t]*\\k<d>(?=\\n|$)"; " Q\(.resto)")
  | gsub("\"[^\"]*\""; "Q")
  | gsub("\\x27[^\\x27]*\\x27"; "Q")
' 2>/dev/null) || sin_jq "jq falló"

# Cada subcomando (separado por ; & | ( ) ` o salto de línea):
#   "push"  si es git … push;
#   "shell" si ejecuta texto (sh -c, bash -c, eval), que puede llevar un push entre comillas.
resultado=$(printf '%s\n' "$limpio" | tr ';&|()`' '\n\n\n\n\n\n' | awk '
  {
    i = 1
    # Saltar asignaciones VAR=valor y envoltorios habituales.
    while (i <= NF && ($i ~ /^[A-Za-z_][A-Za-z0-9_]*=/ || $i ~ /^(sudo|env|command|exec|time|nohup|\$)$/)) i++
    if (i > NF) next
    if ($i == "eval") { shell = 1; next }
    if ($i ~ /^(.*\/)?(sh|bash|zsh)$/) {
      # Solo cuenta si ejecuta texto: sh -c, bash -lc… (sh script.sh es un archivo, no texto).
      for (j = i + 1; j <= NF && $j ~ /^-/; j++) if ($j ~ /^-[A-Za-z]*c/) shell = 1
      next
    }
    if ($i != "git" && $i !~ /\/git$/) next
    i++
    # Opciones globales de git; -C y -c (y las largas sin "=") llevan valor aparte.
    while (i <= NF && $i ~ /^-/) {
      if ($i ~ /^(-C|-c|--git-dir|--work-tree|--namespace|--super-prefix|--config-env)$/) i += 2
      else i++
    }
    if (i <= NF && $i == "push") { print "push"; exit }
  }
  END { if (shell) print "shell" }
')
case "$resultado" in
  push*) bloquear ;;
  shell)
    if printf '%s' "$original" | grep -Eq 'git[^;&|]*[[:space:]]push([^[:alnum:]_-]|$)'; then
      bloquear "push dentro de sh -c / eval"
    fi ;;
esac
exit 0
