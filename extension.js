// SPDX-License-Identifier: GPL-2.0-or-later
// Header Tint – legt eine halbtransparente Farbfläche über die Kopfleiste
// eines Fensters. Die Farbe wählt man im Fenstermenü (Rechtsklick auf die
// Kopfleiste bzw. Alt+Leertaste) im Untermenü "Tint Header Bar" (deutsch:
// "Kopfleiste färben"; Übersetzungen liegen unter po/).
// Alternativ setzt ein Programm kurzzeitig den Titel "🎨 <farbe>" (englischer
// oder deutscher Name): Die Farbe bleibt am Fenster haften, auch wenn der Titel
// danach wieder dynamisch überschrieben wird. "🎨 off" bzw. "🎨 aus" entfernt sie.
import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import St from 'gi://St';
import {Extension, gettext as _} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import {WindowMenu} from 'resource:///org/gnome/shell/ui/windowMenu.js';

// Markiert Texte für xgettext, übersetzt wird erst beim Aufbau des Menüs: _()
// funktioniert erst, wenn die Extension geladen ist, nicht schon beim Import.
const N_ = s => s;

// Marker-Farbname -> RGB und Beschriftung im Fenstermenü
const COLORS = new Map([
    ['red', {rgb: '224,27,36', label: N_('Red')}],
    ['orange', {rgb: '255,120,0', label: N_('Orange')}],
    ['yellow', {rgb: '246,211,45', label: N_('Yellow')}],
    ['green', {rgb: '51,209,122', label: N_('Green')}],
    ['blue', {rgb: '53,132,228', label: N_('Blue')}],
    ['purple', {rgb: '145,65,172', label: N_('Purple')}],
    ['brown', {rgb: '134,94,60', label: N_('Brown')}],
    ['black', {rgb: '61,56,70', label: N_('Black')}],
    ['white', {rgb: '222,221,218', label: N_('White')}],
]);
const MARKER = /^🎨\s*([a-zäöüß]+)/;
const MARKER_OFF = 'off';
// Umlaute im Marker umschreiben, bevor die Namen nachgeschlagen werden
const UMLAUTS = {'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss'};
// Deutsche Marker-Namen -> englische Schlüssel von COLORS (bzw. MARKER_OFF)
const MARKER_ALIASES = {
    rot: 'red',
    gelb: 'yellow',
    gruen: 'green',
    blau: 'blue',
    lila: 'purple',
    violett: 'purple',
    braun: 'brown',
    schwarz: 'black',
    weiss: 'white',
    aus: 'off',
};
const MENU_TITLE = N_('Tint Header Bar');
const MENU_OFF_LABEL = N_('Off');
const SWATCH_SIZE = 14; // Kantenlänge des Farbmusters im Menü (px)

// Anpassen: Höhe der Kopfleiste (libadwaita/Ptyxis ~46 px, GNOME Terminal ~38–46 px)
const HEADER_HEIGHT = 46;
const ALPHA = 0.45;   // Deckkraft der Farbfläche
const RADIUS = 12;    // Eckenradius oben bei nicht maximierten Fenstern

// Nur Fenster mit Kopfleiste verfolgen, nicht Menüs, Tooltips, Popups usw.
const TINTABLE_TYPES = new Set([
    Meta.WindowType.NORMAL,
    Meta.WindowType.DIALOG,
    Meta.WindowType.MODAL_DIALOG,
]);
// So oft wartet _update() höchstens auf den Actor eines neuen Fensters
const MAX_ACTOR_RETRIES = 10;

// Gemerkte Farben je Fenster (stable sequence). Liegt auf Modulebene, damit sie
// ein disable()/enable() der Extension (z.B. beim Sperrbildschirm) überstehen.
const savedColors = new Map();

export default class HeaderTint extends Extension {
    enable() {
        this._windows = new Map();
        this._createdId = global.display.connect('window-created',
            (_display, win) => this._track(win));
        for (const actor of global.get_window_actors())
            this._track(actor.get_meta_window());

        // Fenstermenü um das Untermenü "Tint Header Bar" erweitern
        const ext = this;
        this._origBuildMenu = WindowMenu.prototype._buildMenu;
        const origBuildMenu = this._origBuildMenu;
        WindowMenu.prototype._buildMenu = function (window) {
            origBuildMenu.call(this, window);
            try {
                ext._addColorMenu(this, window);
            } catch (e) {
                console.error(`header-tint: Fenstermenü: ${e}`);
            }
        };
    }

    disable() {
        if (this._origBuildMenu) {
            WindowMenu.prototype._buildMenu = this._origBuildMenu;
            this._origBuildMenu = null;
        }
        global.display.disconnect(this._createdId);
        for (const win of [...this._windows.keys()])
            this._untrack(win);
        this._windows = null;
    }

    _addColorMenu(menu, window) {
        if (!TINTABLE_TYPES.has(window.get_window_type()))
            return;
        const current = savedColors.get(window.get_stable_sequence()) ?? null;
        const sub = new PopupMenu.PopupSubMenuMenuItem(_(MENU_TITLE));

        for (const {rgb, label} of COLORS.values()) {
            const item = sub.menu.addAction(_(label),
                () => this._setColor(window, rgb));
            item.setOrnament(rgb === current
                ? PopupMenu.Ornament.DOT : PopupMenu.Ornament.NO_DOT);
            const swatch = new St.Widget({
                style: `background-color: rgb(${rgb}); border-radius: 3px;`,
                width: SWATCH_SIZE,
                height: SWATCH_SIZE,
                y_align: Clutter.ActorAlign.CENTER,
            });
            item.insert_child_below(swatch, item.label);
        }

        const off = sub.menu.addAction(_(MENU_OFF_LABEL),
            () => this._setColor(window, null));
        off.setOrnament(current === null
            ? PopupMenu.Ornament.DOT : PopupMenu.Ornament.NO_DOT);

        // Vor dem letzten Trenner (über "Schließen") einfügen, sonst ans Ende
        const items = menu._getMenuItems();
        let pos = items.length;
        for (let i = items.length - 1; i >= 0; i--) {
            if (items[i] instanceof PopupMenu.PopupSeparatorMenuItem) {
                pos = i;
                break;
            }
        }
        menu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem(), pos);
        menu.addMenuItem(sub, pos + 1);
    }

    _setColor(win, rgb) {
        if (!this._windows)
            return;
        if (!this._windows.has(win))
            this._track(win);
        const state = this._windows.get(win);
        if (!state)
            return;
        state.rgb = rgb;
        if (rgb)
            savedColors.set(win.get_stable_sequence(), rgb);
        else
            savedColors.delete(win.get_stable_sequence());
        this._update(win);
    }

    _track(win) {
        if (!win || this._windows.has(win) ||
            !TINTABLE_TYPES.has(win.get_window_type()))
            return;
        // markerTitle: zuletzt ausgewerteter Marker-Titel. Ein Marker wirkt nur
        // einmal, damit eine Farbwahl im Menü nicht beim nächsten Neuzeichnen
        // vom noch stehenden "🎨 <farbe>"-Titel überschrieben wird.
        const state = {overlay: null, ids: [], idleId: 0, markerTitle: null,
            rgb: savedColors.get(win.get_stable_sequence()) ?? null};
        this._windows.set(win, state);

        const update = () => this._update(win);
        state.ids.push(win.connect('notify::title', update));
        state.ids.push(win.connect('size-changed', update));
        state.ids.push(win.connect('unmanaged', () => {
            // Fenster geschlossen -> gemerkte Farbe verwerfen
            savedColors.delete(win.get_stable_sequence());
            this._untrack(win);
        }));
        update();
    }

    _untrack(win) {
        const state = this._windows?.get(win);
        if (!state)
            return;
        for (const id of state.ids)
            win.disconnect(id);
        if (state.idleId)
            GLib.source_remove(state.idleId);
        try {
            state.overlay?.destroy();
        } catch (_e) {
            // Actor wurde schon mit dem Fenster zerstört
        }
        this._windows.delete(win);
    }

    _isMaximized(win) {
        if (typeof win.is_maximized === 'function')
            return win.is_maximized();
        return win.get_maximized?.() === 3; // Meta.MaximizeFlags.BOTH
    }

    // retry: Zahl der bisherigen Versuche, auf den Actor zu warten. Aufrufe aus
    // Signalen beginnen bei 0, nur die Leerlauf-Wiederholung zählt hoch.
    _update(win, retry = 0) {
        const state = this._windows?.get(win);
        if (!state)
            return;

        // Beim Erzeugen existiert der Actor evtl. noch nicht -> später erneut
        // versuchen, aber nicht endlos
        const actor = win.get_compositor_private();
        if (!actor) {
            if (!state.idleId && retry < MAX_ACTOR_RETRIES) {
                state.idleId = GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
                    state.idleId = 0;
                    this._update(win, retry + 1);
                    return GLib.SOURCE_REMOVE;
                });
            }
            return;
        }

        // Marker im Titel? Dann Farbe am Fenster einrasten (oder löschen)
        const title = (win.get_title() ?? '').trim();
        const match = title.match(MARKER);
        if (!match)
            state.markerTitle = null;
        if (match && title !== state.markerTitle) {
            state.markerTitle = title;
            let name = match[1].replace(/[äöüß]/g, c => UMLAUTS[c]);
            name = MARKER_ALIASES[name] ?? name;
            state.rgb = name === MARKER_OFF ? null : COLORS.get(name)?.rgb ?? state.rgb;
            if (state.rgb)
                savedColors.set(win.get_stable_sequence(), state.rgb);
            else
                savedColors.delete(win.get_stable_sequence());
        }
        const rgb = state.rgb;

        if (!rgb || win.is_fullscreen()) {
            state.overlay?.hide();
            return;
        }

        if (!state.overlay) {
            // reactive: false -> Klicks gehen durch die Fläche hindurch
            state.overlay = new St.Widget({reactive: false});
            actor.add_child(state.overlay);
        }

        // Fenster-Actor umfasst auch Schatten; Kopfleiste beginnt am Frame-Rect
        const frame = win.get_frame_rect();
        const buffer = win.get_buffer_rect();
        const r = this._isMaximized(win) ? 0 : RADIUS;

        state.overlay.set_style(
            `background-color: rgba(${rgb}, ${ALPHA}); border-radius: ${r}px ${r}px 0 0;`);
        state.overlay.set_position(frame.x - buffer.x, frame.y - buffer.y);
        state.overlay.set_size(frame.width, HEADER_HEIGHT);
        state.overlay.show();
    }
}
