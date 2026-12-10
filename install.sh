#!/usr/bin/env bash
# Packs the extension and installs it for the current user.
set -euo pipefail

UUID=header-tint@jschuppe.github.io
cd "$(dirname "$0")"

out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT

gnome-extensions pack --force --out-dir="$out" --extra-source=LICENSE .
gnome-extensions install --force "$out/$UUID.shell-extension.zip"

echo "$UUID installed."
echo "Wayland: log out and back in, then run: gnome-extensions enable $UUID"
echo "X11: press Alt+F2, enter r, then run: gnome-extensions enable $UUID"
