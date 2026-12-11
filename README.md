# Header Tint

GNOME Shell extension that tints the header bar of individual windows with a
semi-transparent color. Useful to tell apart several windows of the same app at
a glance, e.g. terminals connected to different servers or projects.

The color sticks to the window until you remove it or close the window.

## Usage

### Window menu

Right-click the header bar (or press Alt+Space) and open the submenu
**Kopfleiste färben**. Pick a color, or **Aus** to remove it.

### Title marker

Any program can set the color by briefly setting the window title to
`🎨 <color>`. The extension locks the color to the window, so the title can be
changed again right afterwards.

```sh
printf '\033]0;🎨 blau\007'   # tint the current terminal window blue
printf '\033]0;🎨 aus\007'    # remove the tint
```

Colors: `rot`, `orange`, `gelb`, `gruen`, `blau`, `lila`, `braun`, `schwarz`,
`weiss`, and `aus` to remove the tint. `grün` and `weiß` work as well.

## Installation

```sh
./install.sh
```

Then log out and back in (Wayland) or restart GNOME Shell with Alt+F2, `r`
(X11), and enable the extension:

```sh
gnome-extensions enable header-tint@jschuppe.github.io
```

Remove it with `./uninstall.sh`.

Supported GNOME Shell versions: 45 to 51.

## Configuration

The header height, opacity and corner radius are constants at the top of
`extension.js` (`HEADER_HEIGHT`, `ALPHA`, `RADIUS`). The default height of
46 px fits libadwaita apps such as Ptyxis.

## Lock screen

The extension also runs in the `unlock-dialog` session mode. Otherwise GNOME
Shell would disable it while the screen is locked, and the tints would vanish
and be redrawn on every unlock.

## Integrations

### Shell script

`integrations/header-tint.sh <color>` sets the title marker for the terminal
window it runs in. It walks up the process tree to find the terminal, so it
also works from subprocesses without their own TTY, such as tool calls, hooks
or slash commands of AI assistants (Claude Code, Codex, Gemini CLI, ...).
German and English color names are accepted (`grün`/`green`, `weiß`/`white`,
...).

```sh
integrations/header-tint.sh blau
```

### Claude Code

`integrations/claude-code` adds a `/farbe <color>` slash command to Claude Code
that tints the terminal window Claude runs in. It installs
`integrations/header-tint.sh` to `~/.claude/bin`.

```sh
integrations/claude-code/install.sh
```

## License

GPL-2.0-or-later, see [LICENSE](LICENSE).
