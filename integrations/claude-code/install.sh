#!/usr/bin/env bash
# Installs the /tint (English) and /farbe (German) slash commands for Claude
# Code into ~/.claude.
set -euo pipefail

cd "$(dirname "$0")"
mkdir -p ~/.claude/bin ~/.claude/commands
install -m 755 ../header-tint.sh ~/.claude/bin/header-tint.sh
install -m 644 tint.md ~/.claude/commands/tint.md
install -m 644 farbe.md ~/.claude/commands/farbe.md
echo "Installed: ~/.claude/bin/header-tint.sh, ~/.claude/commands/tint.md, ~/.claude/commands/farbe.md"
