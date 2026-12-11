# Header Tint

GNOME Shell extension that tints the header bar of individual windows with a
semi-transparent color. Useful to tell apart several windows of the same app at
a glance, e.g. terminals connected to different servers or projects.

The color sticks to the window until you remove it or close the window.

## Usage

### Window menu

Right-click the header bar (or press Alt+Space) and open the submenu
**Tint Header Bar** (German: **Kopfleiste färben**). Pick a color, or **Off**
to remove it.

### Title marker

Any program can set the color by briefly setting the window title to
`🎨 <color>`. The extension locks the color to the window, so the title can be
changed again right afterwards.

```sh
printf '\033]0;🎨 blue\007'   # tint the current terminal window blue
printf '\033]0;🎨 off\007'    # remove the tint
```

Colors: `red`, `orange`, `yellow`, `green`, `blue`, `purple`, `brown`, `black`,
`white`, and `off` to remove the tint. The German names work as well (`rot`,
`gelb`, `grün`/`gruen`, `blau`, `lila`, `braun`, `schwarz`, `weiß`/`weiss`,
`aus`).

## Installation

`install.sh` compiles the translations with `msgfmt` from gettext
(Debian/Ubuntu: `sudo apt install gettext`). Without it the extension is
installed with its English texts only.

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

## Translations

The menu texts are English and translated with gettext. Translations live in
`po/`; `install.sh` compiles them into the extension. To add or update a
language after changing the texts:

```sh
xgettext --from-code=UTF-8 --keyword=_ --keyword=N_ -o po/header-tint.pot extension.js
msgmerge --update po/de.po po/header-tint.pot     # existing language
msginit -i po/header-tint.pot -o po/fr.po -l fr   # new language
```

The color names in the title marker are fixed (English and German, see above)
and do not depend on the language setting.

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
It accepts the same English and German color names as the title marker.

```sh
integrations/header-tint.sh blue
```

### Claude Code

`integrations/claude-code` adds a `/tint <color>` slash command to Claude Code
that tints the terminal window Claude runs in, e.g. `/tint blue` or `/tint off`.
`/farbe <farbe>` is the same command in German. Both accept English and German
color names and work regardless of the system language. The installer copies
`integrations/header-tint.sh` to `~/.claude/bin`.

```sh
integrations/claude-code/install.sh
```

## License

GPL-2.0-or-later, see [LICENSE](LICENSE).
