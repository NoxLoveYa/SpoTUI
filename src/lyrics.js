import { emitPaneClose } from "./actions.js";
import { startAsciiPaintLoop } from "./ascii.js";
import { LRC_STAMP_REGEX, LRC_STAMP_STRIP_REGEX, LYRICS_STORAGE_KEY } from "./constants.js";
import { closeActivePanel, handleGlobalEsc } from "./panels.js";
import { normalizeTrackItem } from "./playlists.js";
import { app } from "./state.js";
import { storageGet, storageSet } from "./storage.js";
import { sleep } from "./utils.js";

// Check if Spotifys lyrics panel is visible in DOM
export function detectLyricsSurface() {
    return Boolean(
        document.querySelector(
            ".main-nowPlayingView-lyricsContent, .main-lyricsCinema-container, .lyrics-lyricsContainer-LyricsContainer"
        )
    );
}

export function syncLyricsState() {
    if (!document.body) return;
    const open = detectLyricsSurface();
    if (document.body.classList.contains("spotui-lyrics-open") === open) return;
    document.body.classList.toggle("spotui-lyrics-open", open);
}

// Hook into Spotifys native lyrics button to track panel state changes
export function hookLyricsButton() {
    const button = document.querySelector(".main-nowPlayingBar-lyricsButton");
    if (!button || button.dataset.spotuiTuiLyricsHooked === "1") return;
    button.dataset.spotuiTuiLyricsHooked = "1";
    button.addEventListener(
        "click",
        () => {
            setTimeout(syncLyricsState, 50);
            setTimeout(syncLyricsState, 250);
            setTimeout(syncLyricsState, 1000);
        },
        true
    );
}

// Track Spotifys lyrics panel visibility
let lyricsRefreshRaf = 0;

export function initLyricsBridge() {
    if (!document.body) {
        setTimeout(initLyricsBridge, 250);
        return;
    }
    // Mutation bursts (progress, lists) coalesce into one refresh per frame.
    const refresh = () => {
        if (lyricsRefreshRaf) return;
        lyricsRefreshRaf = requestAnimationFrame(() => {
            lyricsRefreshRaf = 0;
            hookLyricsButton();
            syncLyricsState();
        });
    };
    refresh();
    if (!app.lyricsObserver) {
        app.lyricsObserver = new MutationObserver(refresh);
        app.lyricsObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "style"],
        });
        window.addEventListener(
            "beforeunload",
            () => { app.lyricsObserver?.disconnect(); },
            { once: true }
        );
    }
}
// Get lyrics panel DOM elements
export function getLyricsEls() {
    const root = document.getElementById("spotui-lyrics");
    if (!root) return null;
    return {
        root,
        track: root.querySelector(".spotui-lyrics-track"),
        meta: root.querySelector(".spotui-lyrics-meta"),
        lines: root.querySelector(".spotui-lyrics-lines"),
    };
}

// Extract current playing track metadata for lyrics fetching
function getCurrentTrackLyricsInfo() {
    const item = Spicetify.Player?.data?.item;
    if (!item?.uri || !String(item.uri).includes(":track:")) return null;

    const track = normalizeTrackItem(item);
    const album = item.album?.name || item.metadata?.album_title || item.metadata?.album || "";
    // Catalog duration first: after a natural track end Player.getDuration() is
    // the decoded audio length (~2 s short), which makes spolyrc answer with
    // unsynced text only.
    const durationMs = Number(item.duration?.milliseconds) || Spicetify.Player.getDuration() || 0;

    return {
        uri: item.uri,
        title: track.name,
        artist: track.artist || "Unknown",
        album: album || track.name,
        durationMs,
        durationSec: Math.round(durationMs / 1000),
    };
}

// Parse LRC format lyrics to line objects with timestamps
// LRC format: [mm:ss.ms]lyric text
// Return an array of {startTime: milliseconds, text: string}
export function parseLrc(lrcText) {
    if (!lrcText) return [];
    const lines = [];
    for (const raw of String(lrcText).split(/\r?\n/)) {
        const stamps = [...raw.matchAll(LRC_STAMP_REGEX)];
        if (!stamps.length) continue;
        const text = raw.replace(LRC_STAMP_STRIP_REGEX, "").trim();
        if (!text) continue;
        for (const stamp of stamps) {
            lines.push({ startTime: (Number(stamp[1]) * 60 + Number(stamp[2])) * 1000, text });
        }
    }
    lines.sort((a, b) => a.startTime - b.startTime);
    return lines;
}

// Convert plain text lyrics to line objects (unsynced)
// startTime -1 indicates no timing data
export function plainLyricsToLines(plainText) {
    return String(plainText || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(text => ({ startTime: -1, text }));
}

// Fetch lyrics from Spotify's color-lyrics API
// Returns {lines, synced, provider, instrumental} or null
export async function fetchSpotifyColorLyrics(uri) {
    if (!uri || !Spicetify.CosmosAsync?.get) return null;
    const id = uri.split(":").pop();
    if (!id) return null;
    try {
        const body = await Spicetify.CosmosAsync.get(
            `https://spclient.wg.spotify.com/color-lyrics/v2/track/${id}?format=json&vocalRemoval=false&market=from_token`
        );
        const lyrics = body?.lyrics;
        if (!lyrics?.lines?.length) return null;
        const synced = lyrics.syncType === "LINE_SYNCED";
        const lines = lyrics.lines
            .map(line => ({ startTime: synced ? Number(line.startTimeMs) || 0 : -1, text: String(line.words || "").trim() }))
            .filter(line => line.text && line.text !== "♪");
        if (!lines.length) return null;
        return { lines, synced, provider: "Spotify", instrumental: false };
    } catch { return null; }
}

// Fetch lyrics from lrclib.net (fallback source)
// Tries exact match first, then searches by closest duration
export async function fetchLrclibLyrics(info) {
    const headers = { "Lrclib-Client": "SpoTUI (https://github.com/SkenS/SpoTUI)" };
    const artistName = info.artist.split(",")[0].trim();
    const exactParams = new URLSearchParams({
        track_name: info.title,
        artist_name: artistName,
        album_name: info.album || info.title,
        duration: String(info.durationSec || 0),
    });
    try {
        const exactRes = await fetch(`https://lrclib.net/api/get?${exactParams}`, { headers });
        if (exactRes.ok) {
            const data = await exactRes.json();
            const result = normalizeLrclibPayload(data);
            if (result) return result;
        }
    } catch { }
    try {
        const searchParams = new URLSearchParams({
            track_name: info.title,
            artist_name: artistName,
        });
        const searchRes = await fetch(`https://lrclib.net/api/search?${searchParams}`, { headers });
        if (!searchRes.ok) return null;
        const results = await searchRes.json();
        if (!Array.isArray(results) || !results.length) return null;
        const target = info.durationSec || 0;
        results.sort((a, b) => {
            const da = Math.abs((a.duration || 0) - target);
            const db = Math.abs((b.duration || 0) - target);
            const syncBonus = x => x.syncedLyrics ? -0.5 : 0;
            return (da + syncBonus(a)) - (db + syncBonus(b));
        });
        return normalizeLrclibPayload(results[0]);
    } catch { return null; }
}

// Normalize lrclib API response to common format
export function normalizeLrclibPayload(data) {
    if (!data) return null;
    if (data.instrumental) return { lines: [], synced: false, provider: "lrclib", instrumental: true };
    const syncedLines = parseLrc(data.syncedLyrics);
    if (syncedLines.length) return { lines: syncedLines, synced: true, provider: "lrclib", instrumental: false };
    const plainLines = plainLyricsToLines(data.plainLyrics);
    if (plainLines.length) return { lines: plainLines, synced: false, provider: "lrclib", instrumental: false };
    return null;
}

const SPOLYRC_TIMEOUT_MS = 4000;

export async function fetchSpolyrcLyrics(info) {
    const params = new URLSearchParams({
        title: info.title,
        artist: info.artist.split(",")[0].trim(),
    });
    if (info.album) params.set("album", info.album);
    if (info.durationSec) params.set("duration", String(info.durationSec));
    if (info.uri) params.set("spotify_id", info.uri);
    const url = `https://spolyrc-spotui.root.sx/lyrics?${params}`;
    // One shared deadline for the whole spolyrc attempt: a hung host must not
    // block the Spotify/lrclib fallbacks.
    const deadline = Date.now() + SPOLYRC_TIMEOUT_MS;
    let data = null;
    if (Spicetify.CosmosAsync?.get) {
        let timer;
        try {
            data = await Promise.race([
                Spicetify.CosmosAsync.get(url),
                new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("spolyrc timeout")), SPOLYRC_TIMEOUT_MS); }),
            ]);
            if (typeof data === "string") {
                try { data = JSON.parse(data); } catch { data = null; }
            }
        } catch { data = null; }
        clearTimeout(timer);
    }
    if (!data || typeof data !== "object") {
        const left = deadline - Date.now();
        if (left <= 0) return null;
        try {
            const res = await fetch(url, { signal: AbortSignal.timeout(left) });
            if (!res.ok) return null;
            data = await res.json();
        } catch { return null; }
    }
    if (!data || typeof data !== "object") return null;
    if (data.instrumental) return { lines: [], synced: false, provider: "spolyrc", instrumental: true };
    const syncedLines = Array.isArray(data.synced)
        ? data.synced
            .map(line => ({ startTime: Number(line.start_ms) || 0, text: String(line.text || "").trim() }))
            .filter(line => line.text && line.text !== "♪")
        : [];
    if (syncedLines.length) return { lines: syncedLines, synced: true, provider: "spolyrc", instrumental: false };
    const plainLines = plainLyricsToLines(data.unsynced);
    if (plainLines.length) return { lines: plainLines, synced: false, provider: "spolyrc", instrumental: false };
    return null;
}

// Fetch lyrics from all available sources
// Tries spolyrc, then Spotify, then lrclib, one at a time. A synced or
// instrumental result returns at once. A plain (unsynced) result is kept as
// fallback (the first one wins) while the next source is tried for timings.
async function resolveTrackLyrics(info) {
    let plain = null;
    const sources = [
        () => fetchSpolyrcLyrics(info),
        () => fetchSpotifyColorLyrics(info.uri),
        () => fetchLrclibLyrics(info),
    ];
    for (const fetchSource of sources) {
        const result = await fetchSource();
        if (!result) continue;
        if (result.synced || result.instrumental) return result;
        plain = plain || result;
    }
    return plain || { lines: [], synced: false, provider: "", instrumental: false, error: "No lyrics found" };
}

// Display empty state message in lyrics panel
export function renderLyricsEmpty(message, detail = "") {
    const els = getLyricsEls();
    if (!els?.lines) return;
    app.lyricsActiveIndex = -1;
    app.cachedLyricsRows = [];
    app.cachedLyricsLoaders = [];
    els.lines.classList.remove("unsynced");
    els.lines.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "spotui-lyrics-empty";
    empty.textContent = "¯\\_(ツ)_/¯";
    els.lines.appendChild(empty);
}

// Animate lyrics panel sliding out (exit transition)
export function slideLyricsOut() {
    return new Promise((resolve) => {
        const els = getLyricsEls();
        if (!els?.lines) { resolve(); return; }
        const lines = els.lines;
        lines.classList.remove("spotui-lyrics-enter", "spotui-lyrics-enter-active");
        lines.classList.add("spotui-lyrics-exit-active");
        let done = false;
        const finish = (e) => {
            if (e && e.target !== lines) return;
            if (done) return;
            done = true;
            lines.removeEventListener("transitionend", finish);
            resolve();
        };
        lines.addEventListener("transitionend", finish);
        setTimeout(finish, 400);
    });
}

// Reset transform classes after slide transition
export function resetLyricsTransform() {
    const els = getLyricsEls();
    if (!els?.lines) return;
    const lines = els.lines;
    lines.style.transition = "none";
    lines.classList.remove("spotui-lyrics-exit-active");
    void lines.offsetWidth;
    lines.style.transition = "";
}

// Animate lyrics panel sliding in (enter transition)
export function slideLyricsIn() {
    const els = getLyricsEls();
    if (!els?.lines) return;
    const lines = els.lines;
    lines.classList.remove("spotui-lyrics-exit-active");
    lines.classList.add("spotui-lyrics-enter");
    void lines.offsetWidth;
    lines.classList.add("spotui-lyrics-enter-active");
    setTimeout(() => {
        lines.classList.remove("spotui-lyrics-enter", "spotui-lyrics-enter-active");
    }, 400);
}

// Display a loader while fetching lyrics
export function renderLyricsLoading() {
    const els = getLyricsEls();
    if (!els?.lines) return;
    app.lyricsActiveIndex = -1;
    app.cachedLyricsRows = [];
    app.cachedLyricsLoaders = [];
    els.lines.classList.remove("unsynced");
    els.lines.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "spotui-lyrics-loading";
    const spinner = document.createElement("span");
    spinner.className = "spotui-lyrics-fetch-loader";
    wrap.appendChild(spinner);
    els.lines.appendChild(wrap);
}

// Render lyric lines with optional gap loaders for synced lyrics
export function renderLyricsLines(lines, synced = true) {
    const els = getLyricsEls();
    if (!els?.lines) return;
    els.lines.innerHTML = "";
    els.lines.classList.toggle("unsynced", !synced);
    app.lyricsActiveIndex = -1;
    app.cachedLyricsRows = [];
    app.cachedLyricsLoaders = [];
    if (!lines.length) { renderLyricsEmpty("¯\\_(ツ)_/¯"); return; }

    const GAP_THRESHOLD = 8000;
    const LYRIC_DURATION_ESTIMATE = 2000;

    if (synced && lines[0].startTime > 3000) {
        const startLoader = document.createElement("div");
        startLoader.className = "spotui-lyrics-loader";
        startLoader.dataset.gapStart = "0";
        startLoader.dataset.gapEnd = String(lines[0].startTime);
        els.lines.appendChild(startLoader);
        app.cachedLyricsLoaders.push(startLoader);
    }

    lines.forEach((line, idx) => {
        const row = document.createElement("div");
        row.className = "spotui-lyrics-line";
        row.dataset.index = String(idx);
        row.textContent = line.text;
        els.lines.appendChild(row);
        app.cachedLyricsRows.push(row);

        if (synced && idx < lines.length - 1) {
            const currentLineStart = line.startTime;
            const nextLineStart = lines[idx + 1].startTime;
            const gap = nextLineStart - currentLineStart;

            if (gap >= GAP_THRESHOLD) {
                const currentLineEnd = currentLineStart + LYRIC_DURATION_ESTIMATE;
                const loader = document.createElement("div");
                loader.className = "spotui-lyrics-loader";
                loader.dataset.gapStart = String(currentLineEnd);
                loader.dataset.gapEnd = String(nextLineStart);
                els.lines.appendChild(loader);
                app.cachedLyricsLoaders.push(loader);
            }
        }
    });

    if (synced) {
        const lastLine = lines[lines.length - 1];
        const lastLineEnd = lastLine.startTime + LYRIC_DURATION_ESTIMATE;
        const endLoader = document.createElement("div");
        endLoader.className = "spotui-lyrics-loader";
        endLoader.dataset.gapStart = String(lastLineEnd);
        endLoader.dataset.gapEnd = "999999999";
        els.lines.appendChild(endLoader);
        app.cachedLyricsLoaders.push(endLoader);
    }
}

export function findActiveLyricIndex(lines, progressMs) {
    if (!lines?.length || lines[0].startTime < 0) return -1;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].startTime <= progressMs) idx = i;
        else break;
    }
    return idx;
}

// Update lyric highlight and scroll position based on playback progress
export function syncLyricsHighlight(force = false) {
    if (!app.lyricsPanelOpen || !app.lyricsCache.synced || !app.lyricsCache.lines.length) return;
    const els = getLyricsEls();
    if (!els?.lines) return;
    const progress = Spicetify.Player.getProgress() || 0;
    const next = findActiveLyricIndex(app.lyricsCache.lines, progress);

    let activeLoaderIndex = -1;
    const loaders = app.cachedLyricsLoaders;
    const animationEnabled = document.body.classList.contains("spotui-lyrics-animation-on");

    loaders.forEach((loader, loaderIdx) => {
        const gapStart = Number(loader.dataset.gapStart);
        const gapEnd = Number(loader.dataset.gapEnd);
        const show = progress > gapStart && progress < gapEnd && animationEnabled;
        if (loader.style.display !== (show ? "block" : "none")) {
            loader.style.display = show ? "block" : "none";
        }
        if (loader.classList.contains("active") !== show) {
            loader.classList.toggle("active", show);
        }
        if (show) activeLoaderIndex = loaderIdx;
    });

    const useLoader = activeLoaderIndex !== -1 && animationEnabled;
    const loaderStateChanged = useLoader && activeLoaderIndex !== app.lyricsActiveLoaderIndex;
    if (!force && next === app.lyricsActiveIndex && !useLoader && !loaderStateChanged) return;

    const rows = app.cachedLyricsRows;
    const prevIndex = app.lyricsActiveIndex;

    if (useLoader) {
        const activeLoader = loaders[activeLoaderIndex];
        // Single DOM-order pass; rows only pay for real changes.
        const allElements = Array.from(els.lines.children);
        const pos = new Map();
        let p = 0;
        for (const child of allElements) pos.set(child, p++);
        const loaderPosition = pos.get(activeLoader);
        for (const row of rows) {
            const distance = Math.abs((pos.get(row) ?? -99) - loaderPosition);
            if (row.classList.contains("active")) row.classList.remove("active");
            const near = distance === 1;
            if (row.classList.contains("near") !== near) row.classList.toggle("near", near);
        }
    } else {
        // Common path: only the old and new neighborhoods can change.
        const prev = prevIndex;
        for (const i of [prev - 1, prev, prev + 1, next - 1, next, next + 1]) {
            const row = rows[i];
            if (!row) continue;
            if (row.classList.contains("active") !== (i === next)) {
                row.classList.toggle("active", i === next);
            }
            const near = i === next - 1 || i === next + 1;
            if (row.classList.contains("near") !== near) {
                row.classList.toggle("near", near);
            }
        }
    }

    app.lyricsActiveIndex = useLoader ? -1 : next;
    app.lyricsActiveLoaderIndex = useLoader ? activeLoaderIndex : -1;

    if (!useLoader && next >= 0) {
        // Step-by-step scrolls smooth; jumps (seek/track change) snap.
        const jumped = force || prevIndex < 0 || Math.abs(next - prevIndex) > 3;
        rows[next]?.scrollIntoView({ block: "center", behavior: jumped ? "auto" : "smooth" });
    } else if (useLoader && (loaderStateChanged || force)) {
        loaders[activeLoaderIndex]?.scrollIntoView({ block: "center", behavior: force ? "auto" : "smooth" });
    }
}

// Update lyrics panel header with track title and status
export function setLyricsHeader(info, statusText) {
    const els = getLyricsEls();
    if (!els) return;
    if (els.track) els.track.textContent = info ? `${info.title}${info.artist ? ` — ${info.artist}` : ""}` : "Nothing playing";
    if (els.meta) els.meta.textContent = statusText || "";
}

// Load lyrics for currently playing track with optional slide transition
export async function loadLyricsForCurrentTrack(isTransition = false) {
    const token = ++app.lyricsLoadToken;
    const info = getCurrentTrackLyricsInfo();
    const els = getLyricsEls();
    if (!els) return;

    if (isTransition) {
        await slideLyricsOut();
        if (token !== app.lyricsLoadToken) return;
        resetLyricsTransform();
    }

    if (!info) {
        app.lyricsCache = { uri: "", lines: [], synced: false, provider: "", instrumental: false, error: "" };
        setLyricsHeader(null, "");
        renderLyricsEmpty("¯\\_(ツ)_/¯");
        if (isTransition) slideLyricsIn();
        return;
    }

    if (app.lyricsCache.uri === info.uri && (app.lyricsCache.lines.length || app.lyricsCache.instrumental || app.lyricsCache.error)) {
        setLyricsHeader(info, app.lyricsCache.instrumental ? "instrumental" : `${app.lyricsCache.synced ? "synced" : "unsynced"} · ${app.lyricsCache.provider || "cache"}`);
        if (app.lyricsCache.instrumental) renderLyricsEmpty("Instrumental", "No vocals to show for this track.");
        else if (app.lyricsCache.error) renderLyricsEmpty("No lyrics", app.lyricsCache.error);
        else { renderLyricsLines(app.lyricsCache.lines, app.lyricsCache.synced); syncLyricsHighlight(true); }
        if (isTransition) slideLyricsIn();
        return;
    }

    setLyricsHeader(info, "fetching…");
    renderLyricsLoading();

    const fetchPromise = resolveTrackLyrics(info);
    const result = isTransition
        ? (await Promise.all([fetchPromise, sleep(1000)]))[0]
        : await fetchPromise;

    if (token !== app.lyricsLoadToken || !app.lyricsPanelOpen) return;

    app.lyricsCache = {
        uri: info.uri,
        lines: result.lines || [],
        synced: Boolean(result.synced),
        provider: result.provider || "",
        instrumental: Boolean(result.instrumental),
        error: result.error || "",
    };

    if (app.lyricsCache.instrumental) { setLyricsHeader(info, "instrumental"); renderLyricsEmpty("¯\\_(ツ)_/¯"); if (isTransition) slideLyricsIn(); return; }
    if (!app.lyricsCache.lines.length) { setLyricsHeader(info, "not found"); renderLyricsEmpty("¯\\_(ツ)_/¯"); if (isTransition) slideLyricsIn(); return; }
    setLyricsHeader(info, `${app.lyricsCache.synced ? "synced" : "unsynced"} · ${app.lyricsCache.provider}`);
    renderLyricsLines(app.lyricsCache.lines, app.lyricsCache.synced);
    syncLyricsHighlight(true);
    if (isTransition) slideLyricsIn();
}

// Persist lyrics panel open/closed state
export function storeLyricsOpen(open) {
    storageSet(LYRICS_STORAGE_KEY, open ? "1" : "0");
}

// Check if a playable track is loaded in Spotify player
export function hasPlayableTrackItem() {
    const item = Spicetify?.Player?.data?.item;
    return Boolean(item?.uri && String(item.uri).includes(":track:"));
}

// Wait for player to load a track, then execute callback
// Polls up to 40 times (10 seconds) before giving up. The token aborts
// chains orphaned by a panel close (or a newer load) at every step.
export function waitForPlayerReadyThen(callback, attempt = 0, token = app.lyricsLoadToken) {
    if (token !== app.lyricsLoadToken) return;
    if (hasPlayableTrackItem()) {
        callback();
        return;
    }
    if (attempt >= 40) {
        callback();
        pollForTrackThenReload(token);
        return;
    }
    setTimeout(() => waitForPlayerReadyThen(callback, attempt + 1, token), 250);
}

// Poll for track availability and reload lyrics when found
export function pollForTrackThenReload(token = app.lyricsLoadToken) {
    if (token !== app.lyricsLoadToken || !app.lyricsPanelOpen) return;
    if (hasPlayableTrackItem()) {
        loadLyricsForCurrentTrack();
        return;
    }
    setTimeout(() => pollForTrackThenReload(token), 1000);
}

// Open lyrics panel and start syncing with playback
export function openLyricsPanel() {
    closeActivePanel();
    app.lyricsPanelOpen = true;
    storeLyricsOpen(true);
    document.body.classList.add("spotui-lyrics-panel");
    
    const logoVisible = storageGet("spotui:logo-visible");
    if (logoVisible === "on") {
        document.body.classList.add("logo-on");
        document.body.classList.remove("logo-off");
    } else if (logoVisible === "off") {
        document.body.classList.add("logo-off");
        document.body.classList.remove("logo-on");
    } else {
        document.body.classList.add("logo-on");
        document.body.classList.remove("logo-off");
    }
    startAsciiPaintLoop();
    
    document.addEventListener("keydown", handleGlobalEsc);
    const root = document.getElementById("spotui-lyrics");
    if (root) {
        root.hidden = false;
        setTimeout(() => root.classList.add("spotui-lyrics-active"), 10);
    }
    bindLyricsEvents();
    loadLyricsForCurrentTrack();
    if (!app.lyricsSyncInterval) {
        app.lyricsSyncInterval = setInterval(() => syncLyricsHighlight(), 200);
    }
}

// Close lyrics panel and clean up interval/listeners
export function closeLyricsPanel() {
    if (!app.lyricsPanelOpen) return;
    app.lyricsPanelOpen = false;
    app.lyricsLoadToken += 1;
    resetLyricsTransform();
    storeLyricsOpen(false);
    document.removeEventListener("keydown", handleGlobalEsc);
    const root = document.getElementById("spotui-lyrics");
    if (root) {
        root.classList.remove("spotui-lyrics-active");
        setTimeout(() => {
            if (!app.lyricsPanelOpen) {
                root.hidden = true;
                document.body.classList.remove("spotui-lyrics-panel");
            }
        }, 500);
    } else {
        document.body.classList.remove("spotui-lyrics-panel");
    }
    if (app.lyricsSyncInterval) { clearInterval(app.lyricsSyncInterval); app.lyricsSyncInterval = null; }
    emitPaneClose("lyrics");
}

// Attach event listener for track changes to reload lyrics
export function bindLyricsEvents() {
    if (app.lyricsBound || !Spicetify.Player?.addEventListener) return;
    app.lyricsBound = true;
    Spicetify.Player.addEventListener("songchange", () => {
        if (!app.lyricsPanelOpen) return;
        app.lyricsCache = { uri: "", lines: [], synced: false, provider: "", instrumental: false, error: "" };
        loadLyricsForCurrentTrack(true);
    });
}

// Handle lyrics command
export function handleLyricsCommand(arg) {
    const mode = String(arg || "").trim().toLowerCase();
    if (mode === "on" || mode === "open") { if (!app.lyricsPanelOpen) openLyricsPanel(); return; }
    if (mode === "off" || mode === "close") { closeLyricsPanel(); return; }
    if (mode && mode !== "toggle") return;
    if (app.lyricsPanelOpen) { closeLyricsPanel(); }
    else { openLyricsPanel(); }
}
