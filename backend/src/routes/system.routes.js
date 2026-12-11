import { Router } from "express";
import crypto from "node:crypto";
import { ApiResponse } from "../utils/ApiResponse.js";
import { ApiError } from "../utils/ApiError.js";
import { getPublicStatus } from "../services/killSwitch.service.js";
import { sweep, queueStats } from "../services/mailQueue.service.js";

const router = Router();

// Public: frontend polls this route to show the countdown (stays open even when the kill switch is active)
router
    .route("/status")
    .get((req, res) =>
        res
            .status(200)
            .json(new ApiResponse(200, getPublicStatus(), "System status"))
    );

const same = (a, b) => {
    const x = Buffer.from(String(a));
    const y = Buffer.from(String(b));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// cron-job.org calls this endpoint at 8 AM and 8 PM to wake the sleeping Render server
// and retry all emails that could not be delivered.
// The endpoint responds immediately because cron-job.org has a short timeout; processing continues in the background.
const requireCronKey = req => {
    const secret = process.env.CRON_SECRET;
    if (!secret)
        throw new ApiError(503, "CRON_SECRET is not set on the server");
    const given = req.header("x-cron-key") || req.query.key || "";
    if (!same(given, secret)) throw new ApiError(401, "Invalid cron key");
};

// For viewing in a mobile browser: how many emails are pending/failed, last error, and active provider.
// Open: /api/v1/system/mail-queue?key=CRON_SECRET
router.route("/mail-queue").get(async (req, res, next) => {
    try {
        requireCronKey(req);
        res.set("Cache-Control", "no-store");
        res.status(200).json(
            new ApiResponse(200, await queueStats(), "Mail queue status")
        );
    } catch (error) {
        next(error);
    }
});

router.route("/cron").get((req, res) => {
    requireCronKey(req);

    setImmediate(() =>
        sweep({ force: true })
            .then(n => console.log(`[cron] retry sweep done — ${n} sent`))
            .catch(e => console.error("[cron] sweep failed:", e.message))
    );
    res.set("Cache-Control", "no-store");
    res.status(202).json(
        new ApiResponse(202, { started: true }, "Retry sweep started")
    );
});

export default router;
