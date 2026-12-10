import { renderLeadThemeHtml, isLeadTheme } from "../lib/leadHtmlTemplates.js";

// POST /api/render-lead — Render all Contact Form / Lead email HTML templates through a single endpoint.
export default function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") {
        return res.status(405).json({ success: false, message: "Use POST" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const requestedTheme = String(body.theme || "classic").trim().toLowerCase();
    const resolvedTheme = isLeadTheme(requestedTheme) ? requestedTheme : "classic";
    const opts = body.opts && typeof body.opts === "object" ? body.opts : body;

    try {
        const html = renderLeadThemeHtml(resolvedTheme, opts);
        return res.status(200).json({
            success: true,
            data: {
                theme: resolvedTheme,
                fallback: resolvedTheme !== requestedTheme,
                html
            }
        });
    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err?.message || "Failed to render Lead template"
        });
    }
}
