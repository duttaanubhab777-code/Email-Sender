import { createHash } from "node:crypto";
import { THEMES, DEFAULT_THEME_ID } from "../lib/themes.js";

const ETAG = (() => {
    const hash = createHash("sha256")
        .update(JSON.stringify(THEMES))
        .digest("hex")
        .slice(0, 16);
    return `W/"themes-${hash}"`;
})();

// GET /api/themes — একক থিম ক্যাটালগ (Sync ও Email Sender দুজনেই এখান থেকে নেবে, ETag + 304 সহ)
export default function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "If-None-Match");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "GET") return res.status(405).end();

    res.setHeader("ETag", ETAG);
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");

    const inm = String(req.headers?.["if-none-match"] || "").trim();
    if (inm && inm === ETAG) {
        return res.status(304).end();
    }

    const id = String(req.query?.id || "").trim().toLowerCase();
    if (id) {
        const matched = THEMES.find(t => t.id === id) || THEMES.find(t => t.id === DEFAULT_THEME_ID);
        return res.status(200).json({
            success: true,
            data: { theme: matched, fallback: matched.id !== id, etag: ETAG }
        });
    }

    return res.status(200).json({
        success: true,
        data: {
            defaultThemeId: DEFAULT_THEME_ID,
            etag: ETAG,
            count: THEMES.length,
            themes: THEMES
        }
    });
}
