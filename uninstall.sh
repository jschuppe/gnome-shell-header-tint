#!/usr/bin/env bash
# Removes the extension for the current user.
set -euo pipefail

UUID=header-tint@jschuppe.github.io

if gnome-extensions list | grep -qx "$UUID"; then
  gnome-extensions uninstall "$UUID"
  echo "$UUID uninstalled."
else
  echo "$UUID is not installed." >&2
  exit 1
fi
