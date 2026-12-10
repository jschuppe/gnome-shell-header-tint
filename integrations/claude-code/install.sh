#!/usr/bin/env bash
# Installs the /farbe slash command for Claude Code into ~/.claude.
set -euo pipefail

cd "$(dirname "$0")"
mkdir -p ~/.claude/bin ~/.claude/commands
install -m 755 claude-color.sh ~/.claude/bin/claude-color.sh
install -m 644 farbe.md ~/.claude/commands/farbe.md
echo "Installed: ~/.claude/bin/claude-color.sh, ~/.claude/commands/farbe.md"
