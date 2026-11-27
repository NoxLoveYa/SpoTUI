import { applyCustomBarState, applyInputButtonsVisibility, applyInputColors, applyLyricColors, applyLyricLineSpacing, applyPanelColors, applyPlayerBarColors, applyPlayerBarVisibility, applyProgressBarColors, applyVisualizerColor, toggleLogo } from "./appearance.js";
import { resetGrid } from "./ascii.js";
import { ACTIONS_STORAGE_KEY, ANIMATION_KEY, DEBUG_KEY, DEFAULT_THEMES_SEEDED_KEY, HISTORY_KEY, JAM_STATE_KEY, KEYBIND_STORAGE_KEY, LAUNCHED_KEY, LYRICS_STORAGE_KEY, PIN_TOKEN_KEY, SHADE_KEY, UPDATE_BANNER_KEY, VIDEO_MODE_KEY, VISUALIZER_STORAGE_KEY, WP_FIT_KEY, WP_HOSTS_KEY, WP_OPACITY_KEY, WP_POS_KEY, WP_RICH_KEY, WP_URL_KEY } from "./constants.js";
import { seedDefaultThemes } from "./defaultthemes.js";
import { POSTERS_IMGS, POSTERS_LAYOUT, renderPosters, renderSavedLayout, startRotateTimer } from "./posters.js";
import { applyShade, isValidShade } from "./shade.js";
import { app } from "./state.js";
import { storageGet, storageSet } from "./storage.js";
import { dbg, pinToast } from "./utils.js";
import { refreshVideoMode } from "./videomode.js";
import { refreshVisualizer } from "./visualizer.js";
import { setWallpaper } from "./wallpaper.js";
import { clearPendingWallpaper } from "./wpconsent.js";

// Local theme snapshots: everything a Spotify restart preserves, saved
// under one name — except personal config and secrets (history, keybinds,
// actions, pin token) and app/UI state, which are not a look. storage.js has no key enumeration, so this
// module touches localStorage directly (guarded) for the snapshot/restore
// loops only.
const SAVES_KEY = "spotui:theme-saves";

// Cap: every save duplicates the whole poster library + layout, so the blob
// would otherwise grow without bound (and readSaves re-parses all of it).
const MAX_SAVES = 100;

// Parsed-blob memo: menus call savedThemeDetails() per keypress, so cache
// until the next local mutation (save/delete are the only writers).
let savesCache = null;

// Personal config and secrets, not a look: never snapshotted, never wiped,
// and never restored over live values (old snapshots may still carry these
// keys, e.g. the Pinterest token). The approved wallpaper hosts are the
// user's consent, so a snapshot or a theme must never carry or change them.
const PERSONAL_KEYS = new Set([HISTORY_KEY, KEYBIND_STORAGE_KEY, ACTIONS_STORAGE_KEY, PIN_TOKEN_KEY, WP_HOSTS_KEY]);

// App or UI state, not a look either: never snapshotted, never wiped, never
// restored from an old snapshot (wiping launched re-triggers onboarding,
// wiping the banner flag resurrects a dismissed banner, a stale jam-state
// would try to rejoin a dead jam, wiping the seeded-defaults list would bring
// back default themes the user deleted).
const NEVER_WIPE_KEYS = new Set([LAUNCHED_KEY, UPDATE_BANNER_KEY, DEFAULT_THEMES_SEEDED_KEY, JAM_STATE_KEY, DEBUG_KEY, VISUALIZER_STORAGE_KEY, LYRICS_STORAGE_KEY]);

// What a plain `tui restore` leaves in place: personal config and secrets,
// the saved-themes library (and its corrupt-blob backup; saved themes are the
// user's data, not a look) and the launched/banner/seeded-defaults flags
// (wiping them would replay onboarding, resurrect a dismissed banner and
// bring back deleted default themes). Everything else spotui:* is a look or
// transient state and is removed.
export const RESTORE_KEEP_KEYS = new Set([...PERSONAL_KEYS, SAVES_KEY, SAVES_KEY + ".corrupt", LAUNCHED_KEY, UPDATE_BANNER_KEY, DEFAULT_THEMES_SEEDED_KEY]);

// Only spotui:* keys that are actually a look take part in snapshots. The
// library itself and its corrupt-blob backup are internal, not a look.
function isLookKey(k) {
    return Boolean(k) && k.startsWith("spotui:")
        && k !== SAVES_KEY && k !== SAVES_KEY + ".corrupt"
        && !PERSONAL_KEYS.has(k) && !NEVER_WIPE_KEYS.has(k);
}

// Old snapshots may still hold keys that are not a look (e.g. the Pinterest
// token). They are never restored, but would stay duplicated in storage:
// drop them in place. Returns true when something was removed.
function stripNonLookKeys(saves) {
    let changed = false;
    for (const snap of Object.values(saves)) {
        if (!snap || typeof snap.settings !== "object" || !snap.settings) continue;
        for (const k of Object.keys(snap.settings)) {
            if (!isLookKey(k)) {
                delete snap.settings[k];
                changed = true;
            }
        }
    }
    return changed;
}

function readSaves() {
    if (savesCache) return savesCache;
    try {
        const raw = storageGet(SAVES_KEY);
        const obj = raw ? JSON.parse(raw) : {};
        savesCache = obj && typeof obj === "object" ? obj : {};
        if (stripNonLookKeys(savesCache)) storageSet(SAVES_KEY, JSON.stringify(savesCache));
    } catch (e) {
        savesCache = {};
        backupCorruptSaves();
    }
    return savesCache;
}

// A corrupt blob must never silently evaporate on next save: stash the raw
// value once (single bounded backup key) so nothing is lost.
let savesCorruptNote = false;

function backupCorruptSaves() {
    try {
        const raw = storageGet(SAVES_KEY);
        if (!raw || storageGet(SAVES_KEY + ".corrupt")) return;
        if (storageSet(SAVES_KEY + ".corrupt", raw)) {
            savesCorruptNote = true;
        }
        console.error("[SpoTUI] saved themes unreadable — raw blob backed up, starting fresh.");
    } catch (e) {}
}

// External mutations bypass readSaves writers (e.g. tui restore wiping
// storage): callers must invalidate so menus never show ghost themes.
export function invalidateSavesCache() {
    savesCache = null;
}

// tui restore: remove SpoTUI's own localStorage keys (spotui:*) and nothing
// else, because the origin is shared with Spotify and other extensions. With
// `full` every spotui:* key goes; otherwise RESTORE_KEEP_KEYS survive.
export function wipeSpotuiStorage(full = false) {
    try {
        const doomed = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith("spotui:") && (full || !RESTORE_KEEP_KEYS.has(k))) doomed.push(k);
        }
        for (const k of doomed) {
            try { localStorage.removeItem(k); } catch (e) {}
        }
    } catch (e) {}
    invalidateSavesCache();
}

function snapshotSettings() {
    const out = {};
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (isLookKey(k)) out[k] = localStorage.getItem(k);
        }
    } catch (e) {}
    return out;
}

// Boot: seed the shipped default themes into the library (once per name, and
// refresh unmodified ones when the build ships a newer version, see
// defaultthemes.js; snapshotSettings lets it see the live look). On a brand-new install (SpoTUI never launched and no look
// key stored) the first default also becomes the live look. Call before the
// boot look-restore reads storage. `firstBoot` is onboarding's isFirstBoot().
export function seedDefaultThemesOnBoot(firstBoot) {
    const fresh = Boolean(firstBoot) && Object.keys(snapshotSettings()).length === 0;
    seedDefaultThemes(SAVES_KEY, fresh, snapshotSettings);
    invalidateSavesCache();
}

// One-line inventory of a snapshot so save/apply toasts show what is
// actually inside (e.g. whether a wallpaper URL was stored at all).
function describeSnapshot(settings) {
    const parts = [];
    const wp = settings[WP_URL_KEY];
    parts.push(wp
        ? `wallpaper ${String(wp).split("/").pop().slice(0, 30)} @${settings[WP_OPACITY_KEY] || "1"} ${settings[WP_FIT_KEY] || "cover"}/${settings[WP_POS_KEY] || "center"} rich${settings[WP_RICH_KEY] || "100"}`
        : "no wallpaper");
    let posters = 0;
    const boards = {};
    try {
        const arr = JSON.parse(settings[POSTERS_IMGS] || "[]");
        if (Array.isArray(arr)) {
            posters = arr.length;
            for (const e of arr) {
                const b = (e && e.b) || "?";
                boards[b] = (boards[b] || 0) + 1;
            }
        }
    } catch (e) {}
    const names = Object.keys(boards);
    parts.push(`${posters} poster${posters === 1 ? "" : "s"}${names.length ? ` (${names.map((b) => `${b}:${boards[b]}`).join(", ")})` : ""}${settings[POSTERS_LAYOUT] ? " +layout" : ""}`);
    parts.push(settings[SHADE_KEY] && isValidShade(settings[SHADE_KEY])
        ? `shade ${settings[SHADE_KEY]}`
        : (settings[SHADE_KEY] ? `shade ${settings[SHADE_KEY]} invalid, ignored` : "orange"));
    if (settings[VIDEO_MODE_KEY] === "1") parts.push("video mode");
    return parts.join(" · ");
}

// Re-run the boot look-restore against current storage (mirrors main.js:
// appearance everywhere, wallpaper, wall, shade, video mode — no session resume).
function refreshLook() {
    toggleLogo(storageGet("spotui:logo-visible") === "off" ? "off" : "on");
    if (storageGet(ANIMATION_KEY) === "off") {
        app.asciiEnabled = false;
        resetGrid();
    } else {
        app.asciiEnabled = true;
    }
    applyLyricColors();
    applyLyricLineSpacing();
    applyVisualizerColor();
    refreshVisualizer();
    applyPlayerBarColors();
    applyPlayerBarVisibility();
    applyCustomBarState();
    applyProgressBarColors();
    applyInputColors();
    applyInputButtonsVisibility();
    applyPanelColors();
    applyShade();
    const url = storageGet(WP_URL_KEY);
    if (url) {
        setWallpaper(url, storageGet(WP_OPACITY_KEY) || "1", false, {
            fit: storageGet(WP_FIT_KEY) || undefined,
            pos: storageGet(WP_POS_KEY) || undefined,
            rich: storageGet(WP_RICH_KEY) || undefined,
        });
    } else {
        const wp = document.getElementById("spotui-wallpaper");
        if (wp) wp.remove();
    }
    restoreWall();
    refreshVideoMode();
}

// Theme apply restores the snapshot's exact wall: each poster back to its
// saved slot. Falls back to a seed roll when the snapshot has no layout.
function restoreWall() {
    if (!renderSavedLayout()) renderPosters();
    startRotateTimer();
}

export function saveTheme(name) {
    const n = String(name || "").trim();
    if (!n) {
        console.warn("[SpoTUI] usage: tui -t save <name>  (quote multi-word names, e.g. tui -t save cozy or tui -t save \"my theme\")");
        return;
    }
    if (n === "__proto__") {
        console.warn("[SpoTUI] \"__proto__\" is a reserved name, pick another theme name.");
        return;
    }
    const saves = readSaves();
    const existed = Object.hasOwn(saves, n);
    const settings = snapshotSettings();
    saves[n] = { savedAt: Date.now(), settings };
    // Evict oldest snapshots past the cap (never the one just saved).
    const names = Object.keys(saves).filter((k) => k !== n)
        .sort((a, b) => ((saves[a] && saves[a].savedAt) || 0) - ((saves[b] && saves[b].savedAt) || 0));
    let evicted = null;
    while (Object.keys(saves).length > MAX_SAVES && names.length) {
        evicted = names.shift();
        delete saves[evicted];
    }
    if (!storageSet(SAVES_KEY, JSON.stringify(saves))) {
        invalidateSavesCache();
        pinToast(`theme save failed: storage full (delete a theme or clear posters)`);
        console.error("[SpoTUI] theme save failed: storage write failed for", n);
        return;
    }
    invalidateSavesCache();
    const corruptNote = savesCorruptNote ? `\n(previous library was corrupt — backed up, starting fresh)` : "";
    savesCorruptNote = false;
    pinToast(`${existed ? "theme updated" : "theme saved"}: ${n}\n${describeSnapshot(settings)}${evicted ? `\n(oldest snapshot ${evicted} evicted, cap ${MAX_SAVES})` : ""}${corruptNote}`);
    dbg("[SpoTUI] theme saved:", n);
}

export function listThemes() {
    // Non-empty case opens the menu (see commands); this stays as the
    // empty-library hint.
    pinToast("no saved themes — save one with: tui -t save <name>");
    dbg("[SpoTUI] saved themes: none");
}

export function savedThemeNames() {
    return Object.keys(readSaves());
}

export function savedThemeDetails() {
    const saves = readSaves();
    return Object.keys(saves).map((n) => ({ name: n, savedAt: (saves[n] && saves[n].savedAt) || 0 }));
}

export function deleteTheme(name) {
    const n = String(name || "").trim();
    if (!n) {
        console.warn("[SpoTUI] usage: tui -t delete <name>  (see tui -t list)");
        return;
    }
    const saves = readSaves();
    if (!Object.hasOwn(saves, n)) {
        console.warn(`[SpoTUI] no saved theme "${n}". See: tui -t list`);
        return;
    }
    delete saves[n];
    storageSet(SAVES_KEY, JSON.stringify(saves));
    invalidateSavesCache();
    pinToast(`theme deleted: ${n}`);
    dbg("[SpoTUI] theme deleted:", n);
}

export function applyTheme(name) {
    const n = String(name || "").trim();
    if (!n) {
        console.warn("[SpoTUI] usage: tui -t apply <name>  (see tui -t list)");
        return;
    }
    const saves = readSaves();
    const snap = Object.hasOwn(saves, n) ? saves[n] : null;
    if (!snap || typeof snap.settings !== "object") {
        console.warn(`[SpoTUI] no saved theme "${n}". See: tui -t list`);
        return;
    }
    try {
        const keep = new Set(Object.keys(snap.settings));
        for (const [k, v] of Object.entries(snap.settings)) {
            if (!isLookKey(k)) continue;
            localStorage.setItem(k, v);
        }
        for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i);
            if (isLookKey(k) && !keep.has(k)) localStorage.removeItem(k);
        }
    } catch (e) {
        console.error("[SpoTUI] theme apply failed:", e.message);
        return;
    }
    // The saved look replaced the wallpaper keys: an older feed theme's offer is void.
    clearPendingWallpaper();
    try {
        refreshLook();
    } catch (e) {
        console.error("[SpoTUI] theme refresh failed:", e.message);
        return;
    }
    pinToast(`theme applied: ${n}\n${describeSnapshot(snap.settings)}`);
    dbg("[SpoTUI] theme applied:", n);
}
