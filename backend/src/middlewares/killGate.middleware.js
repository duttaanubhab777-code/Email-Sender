import { getPublicStatus } from "../services/killSwitch.service.js";

// Kill switch চালু থাকলে পুরো ওয়েবসাইটের সব request এখানেই আটকে যাবে
export const killGate = (req, res, next) => {
    const status = getPublicStatus();
    if (!status.active) return next();

    if (req.method === "OPTIONS") return next(); // CORS preflight
    // The frontend is served by the same server, so page and file requests must remain available for the countdown screen.
    if (!req.path.startsWith("/api/")) return next();
    if (req.method === "GET" && req.path === "/api/v1/system/status") return next();
    // Render health check: returning 503 during the countdown would make Render treat the server as unhealthy and restart it prematurely.
    if (req.method === "GET" && req.path === "/api/v1/mail/ping") return next();

    res.set("Retry-After", String(status.remainingSeconds));
    return res.status(503).json({
        statusCode: 503,
        success: false,
        message: "System is shutting down. All services are stopped.",
        data: { killSwitch: status }
    });
};
