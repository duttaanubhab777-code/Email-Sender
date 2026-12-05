import { getSyncConfig } from "./syncConfig.js";
import { THEMES as LOCAL_THEMES } from "./emailThemes.js";

const buildLocalFallback = () =>
    LOCAL_THEMES.map(t => ({
        id: t.id,
        version: 1,
        status: "active",
        label: t.label,
        tag: t.tag,
        desc: t.desc,
        accentColor: "#6366f1",
        icon: t.icon || "sparkles",
        layoutVariant: "standard"
    }));

// Pure factory — unit-testable with mocked fetch (কোনো cronjob নেই, রিকোয়েস্ট এলে lazy refresh + ETag)
export const createSyncThemesCache = ({
    fetchImpl = (...args) => fetch(...args),
    getSyncUrl = () => getSyncConfig().apiUrl,
    fallbackThemes = buildLocalFallback,
    ttlMs = 5 * 60 * 1000,
    nowFn = () => Date.now()
} = {}) => {
    let cached = null;
    let cachedEtag = "";
    let fetchedAt = 0;

    const getCatalogue = async ({ force = false } = {}) => {
        const now = nowFn();
        if (!force && cached && now - fetchedAt < ttlMs) {
            return { ...cached, cacheHit: true };
        }

        const url = `${getSyncUrl()}/api/v1/themes`;
        const headers = {};
        if (cachedEtag) headers["If-None-Match"] = cachedEtag;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
            const res = await fetchImpl(url, {
                method: "GET",
                headers,
                signal: controller.signal
            });

            if (res.status === 304 && cached) {
                fetchedAt = now;
                return { ...cached, cacheHit: true, notModified: true };
            }

            if (res.ok) {
                const json = await res.json().catch(() => null);
                const data = json?.data;
                if (data && Array.isArray(data.themes) && data.themes.length > 0) {
                    const etag = res.headers?.get?.("etag") || data.etag || "";
                    cachedEtag = etag;
                    cached = {
                        source: "sync",
                        defaultThemeId: data.defaultThemeId || "modern",
                        etag,
                        themes: data.themes
                    };
                    fetchedAt = now;
                    return { ...cached, cacheHit: false };
                }
            }
        } catch (err) {
            console.warn("[Sync Themes Cache] fetch failed, using fallback:", err?.message || err);
        } finally {
            clearTimeout(timer);
        }

        if (cached) {
            return { ...cached, cacheHit: true, stale: true };
        }

        return {
            source: "fallback",
            defaultThemeId: "modern",
            etag: "",
            themes: fallbackThemes(),
            cacheHit: false
        };
    };

    return { getCatalogue };
};

const defaultCache = createSyncThemesCache();

export const getSyncThemesCatalogue = opts => defaultCache.getCatalogue(opts);
