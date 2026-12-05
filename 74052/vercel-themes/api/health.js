import { THEMES, DEFAULT_THEME_ID } from "../lib/themes.js";

export default function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (req.method === "OPTIONS") return res.status(204).end();
    return res.status(200).json({
        success: true,
        service: "theme-service",
        defaultThemeId: DEFAULT_THEME_ID,
        themeCount: THEMES.length,
        endpoints: [
            "GET /api/themes",
            "POST /api/render-otp",
            "POST /api/render-lead"
        ],
        timestamp: new Date().toISOString()
    });
}
