// Sync থিম ক্যাটালগের ক্লায়েন্ট ক্যাশ — আসল ডেটা শুধু vercel-themes সার্ভারে থাকে (Single Source of Truth)।
// এখানে কোনো থিম/রঙ কপি করা হয় না: শুধু একবার আনা ক্যাটালগ মেমোরি + localStorage-এ ধরে রাখা হয়,
// যাতে প্রিভিউ পরের বার সঙ্গে সঙ্গে সঠিক রঙে আসে (stale-while-revalidate)।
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

// ক্যাটালগ আনে (একসাথে একটাই রিকোয়েস্ট) — ব্যর্থ হলে আগের ক্যাশ থাকলে সেটাই থাকে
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
