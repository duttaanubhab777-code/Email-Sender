import { THEMES } from "../lib/themes.js";

export default function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.status(200).json({
        success: true,
        service: "email-sender-theme-service",
        themeCount: THEMES.length,
        region: process.env.VERCEL_REGION || "local",
        timestamp: new Date().toISOString()
    });
}
