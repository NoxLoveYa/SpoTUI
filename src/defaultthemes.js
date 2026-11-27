import { DEFAULT_THEMES_SEEDED_KEY } from "./constants.js";
import { storageGet, storageSet } from "./storage.js";

// Saved themes this build ships (same shape as the theme-saves blob in
// saves.js). Seeded into the library once per name, see seedDefaultThemes.
// Values are verbatim snapshots; only look keys, never personal config.
const DATA = {
    miku_cozy: {
        savedAt: 1790210403617,
        settings: {
            "spotui:posters-theme": "#f5f1e6",
            "spotui:posters-symmetric": "1",
            "spotui:posters-on": "1",
            "spotui:posters-layout": "[{\"u\":\"https://i.pinimg.com/236x/8d/64/11/8d6411b89bae6b1ab31c56e3ec1138f0.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":63,\"w\":12,\"r\":4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/2c/52/cf/2c52cf5d4f0164b3d9ec934fb061ea60.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":63,\"w\":12,\"r\":-4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/23/2a/d8/232ad82197a8f10b3b40bb85053419dc.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":44,\"w\":12,\"r\":-2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/2b/10/35/2b1035bc9c9c0113eeb341d304c39e6b.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":44,\"w\":12,\"r\":2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/c7/e3/4b/c7e34bd7a5683ffd81ebcc082fb2fc7c.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":23,\"w\":12,\"r\":3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/78/d3/5e/78d35efb388250dab0263ec8cfe6a2c2.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":23,\"w\":12,\"r\":-3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/1b/d0/2a/1bd02aca19adb450ff6502eef60b6602.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":2,\"w\":12,\"r\":-4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/ff/a8/96/ffa89671365de829cee3c88e8734c06c.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":2,\"w\":12,\"r\":3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/74/8c/fc/748cfc521203921fcc48d00fad2455aa.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":20,\"y\":1,\"w\":11,\"r\":2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/78/e6/2f/78e62f739b42c42a6763fcd42eaab0a9.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":69,\"y\":1,\"w\":11,\"r\":-2},\"mult\":0.8}]",
            "spotui:wp-rich": "100",
            "spotui:wp-url": "https://moewalls.com/wp-content/uploads/preview/2026/miku-lakeside-stars-preview.webm",
            "spotui:posters-seed": "91190",
            "spotui:posters-imgs": "[{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/8d/64/11/8d6411b89bae6b1ab31c56e3ec1138f0.jpg\",\"id\":\"651473902398062971\"},{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/1f/34/71/1f3471b9611a6297adb2f62780f4497d.jpg\",\"id\":\"651473902398062974\"},{\"u\":\"https://i.pinimg.com/236x/ca/82/41/ca8241d84c69adf166ef7797b8c6254a.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/74/8c/fc/748cfc521203921fcc48d00fad2455aa.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/91/7c/7c/917c7cd3d0138d580bcc3bda223c007f.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ff/a8/96/ffa89671365de829cee3c88e8734c06c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/1b/d0/2a/1bd02aca19adb450ff6502eef60b6602.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/d3/5e/78d35efb388250dab0263ec8cfe6a2c2.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/be/f0/3a/bef03a08973f79cc67f9bb78b0954d8b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ed/91/a9/ed91a9e4f58a5d61fee6b77e8155b456.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/e6/85/ae/e685aeee9ee7085c5aac7c5936e6ac26.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2b/10/35/2b1035bc9c9c0113eeb341d304c39e6b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c7/e3/4b/c7e34bd7a5683ffd81ebcc082fb2fc7c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/23/2a/d8/232ad82197a8f10b3b40bb85053419dc.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2c/52/cf/2c52cf5d4f0164b3d9ec934fb061ea60.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/8c/6e/1d/8c6e1d259def1ea61160a605428829d6.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/e6/2f/78e62f739b42c42a6763fcd42eaab0a9.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c3/de/4e/c3de4e797924e863de136189f822fef9.jpg\",\"b\":\"noxloveya/posters\"}]",
            "spotui:player-bar-visible": "on",
            "spotui:wp-opacity": "0.15",
            "spotui:posters-density": "4",
            "spotui:posters-opacity": "0.2",
            "spotui:custom-bar-enabled": "off",
            "spotui:wp-pos": "center",
            "spotui:posters-count": "10",
            "spotui:lyrics-animation": "on",
            "spotui:wp-fit": "fill",
            "spotui:logo-visible": "on",
            "spotui:shade": "#006aff",
        },
    },
    teto_cozy: {
        savedAt: 1790209282295,
        settings: {
            "spotui:posters-theme": "#f5f1e6",
            "spotui:posters-symmetric": "1",
            "spotui:posters-on": "1",
            "spotui:wp-rich": "100",
            "spotui:wp-url": "https://r4.wallpaperflare.com/wallpaper/728/868/871/kasane-teto-vocaloid-tyler-the-creator-album-covers-cover-art-hd-wallpaper-1ba6dced73e18f69c564cb594d6cfc30.jpg",
            "spotui:posters-seed": "53756",
            "spotui:posters-imgs": "[{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/8d/64/11/8d6411b89bae6b1ab31c56e3ec1138f0.jpg\",\"id\":\"651473902398062971\"},{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/1f/34/71/1f3471b9611a6297adb2f62780f4497d.jpg\",\"id\":\"651473902398062974\"},{\"u\":\"https://i.pinimg.com/236x/ca/82/41/ca8241d84c69adf166ef7797b8c6254a.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/74/8c/fc/748cfc521203921fcc48d00fad2455aa.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/91/7c/7c/917c7cd3d0138d580bcc3bda223c007f.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ff/a8/96/ffa89671365de829cee3c88e8734c06c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/1b/d0/2a/1bd02aca19adb450ff6502eef60b6602.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/d3/5e/78d35efb388250dab0263ec8cfe6a2c2.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/be/f0/3a/bef03a08973f79cc67f9bb78b0954d8b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ed/91/a9/ed91a9e4f58a5d61fee6b77e8155b456.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/e6/85/ae/e685aeee9ee7085c5aac7c5936e6ac26.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2b/10/35/2b1035bc9c9c0113eeb341d304c39e6b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c7/e3/4b/c7e34bd7a5683ffd81ebcc082fb2fc7c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/23/2a/d8/232ad82197a8f10b3b40bb85053419dc.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2c/52/cf/2c52cf5d4f0164b3d9ec934fb061ea60.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/8c/6e/1d/8c6e1d259def1ea61160a605428829d6.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/e6/2f/78e62f739b42c42a6763fcd42eaab0a9.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c3/de/4e/c3de4e797924e863de136189f822fef9.jpg\",\"b\":\"noxloveya/posters\"}]",
            "spotui:player-bar-visible": "on",
            "spotui:wp-opacity": "0.2",
            "spotui:posters-density": "4",
            "spotui:posters-opacity": "0.2",
            "spotui:custom-bar-enabled": "off",
            "spotui:wp-pos": "center",
            "spotui:posters-count": "10",
            "spotui:lyrics-animation": "on",
            "spotui:wp-fit": "fill",
            "spotui:logo-visible": "on",
            "spotui:shade": "#ff3358",
        },
    },
    reze_cozy: {
        savedAt: 1795824000000,
        settings: {
            "spotui:posters-theme": "#1b2030",
            "spotui:posters-symmetric": "1",
            "spotui:posters-on": "1",
            "spotui:posters-layout": "[{\"u\":\"https://i.pinimg.com/236x/8d/64/11/8d6411b89bae6b1ab31c56e3ec1138f0.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":63,\"w\":12,\"r\":4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/2c/52/cf/2c52cf5d4f0164b3d9ec934fb061ea60.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":63,\"w\":12,\"r\":-4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/23/2a/d8/232ad82197a8f10b3b40bb85053419dc.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":44,\"w\":12,\"r\":-2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/2b/10/35/2b1035bc9c9c0113eeb341d304c39e6b.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":44,\"w\":12,\"r\":2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/c7/e3/4b/c7e34bd7a5683ffd81ebcc082fb2fc7c.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":23,\"w\":12,\"r\":3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/78/d3/5e/78d35efb388250dab0263ec8cfe6a2c2.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":23,\"w\":12,\"r\":-3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/1b/d0/2a/1bd02aca19adb450ff6502eef60b6602.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":2,\"y\":2,\"w\":12,\"r\":-4},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/ff/a8/96/ffa89671365de829cee3c88e8734c06c.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":86,\"y\":2,\"w\":12,\"r\":3},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/74/8c/fc/748cfc521203921fcc48d00fad2455aa.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":20,\"y\":1,\"w\":11,\"r\":2},\"mult\":0.8},{\"u\":\"https://i.pinimg.com/236x/78/e6/2f/78e62f739b42c42a6763fcd42eaab0a9.jpg\",\"b\":\"noxloveya/posters\",\"slot\":{\"x\":69,\"y\":1,\"w\":11,\"r\":-2},\"mult\":0.8}]",
            "spotui:wp-rich": "100",
            "spotui:wp-url": "https://cdn.jsdelivr.net/gh/NoxLoveYa/SpoTUI@e520f3395564714f20f476b3e88883ab5b213000/assets/wallpapers/reze-cherry-blossoms.webm",
            "spotui:posters-seed": "91190",
            "spotui:posters-imgs": "[{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/8d/64/11/8d6411b89bae6b1ab31c56e3ec1138f0.jpg\",\"id\":\"651473902398062971\"},{\"b\":\"noxloveya/posters\",\"k\":\"video\",\"p\":\"https://i.pinimg.com/236x/1f/34/71/1f3471b9611a6297adb2f62780f4497d.jpg\",\"id\":\"651473902398062974\"},{\"u\":\"https://i.pinimg.com/236x/ca/82/41/ca8241d84c69adf166ef7797b8c6254a.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/74/8c/fc/748cfc521203921fcc48d00fad2455aa.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/91/7c/7c/917c7cd3d0138d580bcc3bda223c007f.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ff/a8/96/ffa89671365de829cee3c88e8734c06c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/1b/d0/2a/1bd02aca19adb450ff6502eef60b6602.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/d3/5e/78d35efb388250dab0263ec8cfe6a2c2.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/be/f0/3a/bef03a08973f79cc67f9bb78b0954d8b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/ed/91/a9/ed91a9e4f58a5d61fee6b77e8155b456.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/e6/85/ae/e685aeee9ee7085c5aac7c5936e6ac26.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2b/10/35/2b1035bc9c9c0113eeb341d304c39e6b.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c7/e3/4b/c7e34bd7a5683ffd81ebcc082fb2fc7c.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/23/2a/d8/232ad82197a8f10b3b40bb85053419dc.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/2c/52/cf/2c52cf5d4f0164b3d9ec934fb061ea60.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/8c/6e/1d/8c6e1d259def1ea61160a605428829d6.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/78/e6/2f/78e62f739b42c42a6763fcd42eaab0a9.jpg\",\"b\":\"noxloveya/posters\"},{\"u\":\"https://i.pinimg.com/236x/c3/de/4e/c3de4e797924e863de136189f822fef9.jpg\",\"b\":\"noxloveya/posters\"}]",
            "spotui:player-bar-visible": "on",
            "spotui:wp-opacity": "0.15",
            "spotui:posters-density": "4",
            "spotui:posters-opacity": "0.2",
            "spotui:custom-bar-enabled": "off",
            "spotui:wp-pos": "center",
            "spotui:posters-count": "10",
            "spotui:lyrics-animation": "on",
            "spotui:wp-fit": "fill",
            "spotui:logo-visible": "on",
            "spotui:shade": "#ff8fb8",
        },
    },
};

function deepFreeze(o) {
    for (const v of Object.values(o)) if (v && typeof v === "object") deepFreeze(v);
    return Object.freeze(o);
}

export const DEFAULT_THEMES = deepFreeze(DATA);

// The theme a brand-new install starts out as.
export const DEFAULT_LOOK_THEME = "miku_cozy";

function copyTheme(t) {
    return { savedAt: t.savedAt, settings: { ...t.settings } };
}

// Boot-time seeding. Each default theme enters the library at most once:
// the names already seeded live in DEFAULT_THEMES_SEEDED_KEY, so a theme the
// user deleted stays deleted, and one the user already has under that name is
// never overwritten. An unreadable library blob is left alone (saves.js backs
// it up on first read). `fresh` (never launched, no look keys) additionally
// writes DEFAULT_LOOK_THEME's look keys so the normal boot restore shows it.
// Returns true when the library blob changed.
export function seedDefaultThemes(savesKey, fresh) {
    let changed = false;
    try {
        let seeded = [];
        try {
            const parsed = JSON.parse(storageGet(DEFAULT_THEMES_SEEDED_KEY) || "[]");
            if (Array.isArray(parsed)) seeded = parsed.filter((n) => typeof n === "string");
        } catch (e) {}
        const todo = Object.keys(DEFAULT_THEMES).filter((n) => !seeded.includes(n));
        if (todo.length) {
            let saves = null;
            try {
                const raw = storageGet(savesKey);
                const obj = raw ? JSON.parse(raw) : {};
                if (obj && typeof obj === "object" && !Array.isArray(obj)) saves = obj;
            } catch (e) {}
            if (saves) {
                let added = false;
                for (const n of todo) {
                    if (Object.hasOwn(saves, n)) continue;
                    saves[n] = copyTheme(DEFAULT_THEMES[n]);
                    added = true;
                }
                if ((!added || storageSet(savesKey, JSON.stringify(saves)))
                    && storageSet(DEFAULT_THEMES_SEEDED_KEY, JSON.stringify([...seeded, ...todo]))) {
                    changed = added;
                }
            }
        }
    } catch (e) {}
    if (fresh) {
        for (const [k, v] of Object.entries(DEFAULT_THEMES[DEFAULT_LOOK_THEME].settings)) storageSet(k, v);
    }
    return changed;
}