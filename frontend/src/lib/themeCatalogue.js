// Client-side cache for the Sync theme catalogue. The Vercel themes service is the single source of truth.
// No theme or color definitions are copied here; the fetched catalogue is retained in memory and localStorage
// so previews can display the correct colors immediately on subsequent visits (stale-while-revalidate).
import { getSyncCardThemes } from "../services/api";

export const SYNC_DM_DEFAULT_THEME_ID = "classic";

const STORAGE_KEY = "es.syncThemeCatalogue.v1";
const clean = u => String(u || "").trim().replace(/\/+$/, "");

let memory = null;
let inflight = null;
const listeners = new Set();

const readStored = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed && Array.isArray(parsed.themes) && parsed.themes.length ? parsed : null;
    } catch {
        return null;
    }
};

export const getCachedThemeCatalogue = () => {
    if (!memory) memory = readStored();
    return memory;
};

export const subscribeThemeCatalogue = fn => {
    listeners.add(fn);
    return () => listeners.delete(fn);
};

// Fetches catalog (single in-flight request) — falls back to existing cache on failure
export const loadThemeCatalogue = () => {
    if (inflight) return inflight;
    inflight = getSyncCardThemes()
        .then(data => {
            const themes = Array.isArray(data?.themes) ? data.themes : [];
            if (themes.length) {
                memory = { themes, themeServiceUrl: clean(data?.themeServiceUrl) };
                try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
                } catch {
                    /* storage unavailable */
                }
                listeners.forEach(fn => fn(memory));
            } else if (data?.themeServiceUrl && memory) {
                memory = { ...memory, themeServiceUrl: clean(data.themeServiceUrl) };
            }
            return memory || { themes: [], themeServiceUrl: clean(data?.themeServiceUrl) };
        })
        .catch(() => memory || { themes: [], themeServiceUrl: "" })
        .finally(() => {
            inflight = null;
        });
    return inflight;
};
