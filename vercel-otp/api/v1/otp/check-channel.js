import {
    EMAIL_RE,
    authenticateOtpKey,
    fail,
    ok,
    parseBody,
    setCors
} from "../../../src/auth.js";
import { checkSyncRecipient, isSyncConfigured } from "../../../src/sync.js";

export default async function handler(req, res) {
    setCors(req, res, "POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    try {
        const body = parseBody(req);
        const auth = await authenticateOtpKey(req, body);
        if (auth.error) return fail(res, auth.error[0], auth.error[1]);

        const cleanEmail = String(body.email || req.query?.email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(cleanEmail)) {
            return fail(res, 400, "A valid email is required");
        }

        const allowSync = auth.app.deliveryPolicy !== "email_only" && isSyncConfigured();
        const syncAvailable = allowSync ? await checkSyncRecipient(cleanEmail) : false;

        return ok(
            res,
            {
                email: cleanEmail,
                syncAvailable,
                recommendedChannel: syncAvailable ? "sync" : "email",
                deliveryPolicy: auth.app.deliveryPolicy
            },
            "Channel availability checked"
        );
    } catch (err) {
        console.error("[vercel-otp/check-channel]", err);
        return fail(res, 500, "Failed to check channel availability");
    }
}
