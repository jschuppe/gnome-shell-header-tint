#!/usr/bin/env bash
# Sendet den Farb-Marker "🎨 <farbe>" als Terminaltitel, auch aus Subprozessen
# ohne eigenes /dev/tty (z.B. Tool-Aufrufe, Hooks oder Slash-Commands von
# KI-Assistenten wie Claude Code). Die Extension merkt sich die Farbe am
# Fenster; der Titel darf danach ganz normal dynamisch überschrieben werden.
#
# Aufruf: header-tint.sh <farbe>
#   farbe: red orange yellow green blue purple brown black white | off
#          (oder deutsch: rot orange gelb grün blau lila braun schwarz weiß | aus)

case "${1:-}" in
  red|rot)             color="red" ;;
  orange)              color="orange" ;;
  yellow|gelb)         color="yellow" ;;
  green|grün|gruen)    color="green" ;;
  blue|blau)           color="blue" ;;
  purple|lila|violett) color="purple" ;;
  brown|braun)         color="brown" ;;
  black|schwarz)       color="black" ;;
  white|weiß|weiss)    color="white" ;;
  off|aus)             color="off" ;;
  *) echo "Unbekannte Farbe: ${1:-<leer>}" >&2; exit 1 ;;
esac

# In der Prozesskette nach oben laufen, bis ein Prozess an einem /dev/pts hängt
pid=$$
tty=""
while [ -n "$pid" ] && [ "$pid" -gt 1 ]; do
  for fd in 0 1 2; do
    t=$(readlink "/proc/$pid/fd/$fd" 2>/dev/null)
    case "$t" in
      /dev/pts/*) tty="$t"; break 2 ;;
    esac
  done
  pid=$(ps -o ppid= -p "$pid" | tr -d ' ')
done

if [ -z "$tty" ] || [ ! -w "$tty" ]; then
  echo "Kein beschreibbares Terminal gefunden." >&2
  exit 1
fi

printf '\033]0;🎨 %s\007' "$color" > "$tty"
echo "Farbe gesetzt: $color ($tty)"
