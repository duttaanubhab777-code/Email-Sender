import { ok, setCors } from "../../../src/auth.js";
import { getSyncConfigStatus, logSyncConfigStatus } from "../../../src/sync.js";
import { isCentralOtpLimiterEnabled } from "../../../src/otpRateLimit.js";

export default function handler(req, res) {
    setCors(req, res, "GET, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    logSyncConfigStatus("es-vercel-otp");
    const syncStatus = getSyncConfigStatus();
    return ok(
        res,
        {
            service: "email-sender-otp",
            status: "ok",
            syncConfigured: syncStatus.configured,
            centralOtpLimiter: isCentralOtpLimiterEnabled(),
            time: new Date().toISOString()
        },
        "Pong"
    );
}
