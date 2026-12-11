#!/usr/bin/env bash
# Packs the extension and installs it for the current user.
set -euo pipefail

UUID=header-tint@jschuppe.github.io
cd "$(dirname "$0")"

# gnome-extensions pack compiles po/*.po with msgfmt (package "gettext").
# Without it the extension is installed with its English texts only.
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT

podir=po
if ! command -v msgfmt >/dev/null; then
  # pack would use po/ by default, so point it at an empty folder
  podir="$out/no-po"
  mkdir "$podir"
fi

gnome-extensions pack --force --out-dir="$out" --extra-source=LICENSE --podir="$podir" .
gnome-extensions install --force "$out/$UUID.shell-extension.zip"

echo "$UUID installed."
if [ "$podir" != po ]; then
  echo
  echo "Note: msgfmt not found, so the extension was installed in English only."
  echo "For other languages (e.g. German) run: sudo apt install gettext"
  echo "and then ./install.sh again."
  echo
fi
echo "Wayland: log out and back in, then run: gnome-extensions enable $UUID"
echo "X11: press Alt+F2, enter r, then run: gnome-extensions enable $UUID"
