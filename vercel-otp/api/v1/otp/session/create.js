import crypto from "crypto";
import {
    EMAIL_RE,
    authenticateOtpKey,
    checkFlowEnabled,
    fail,
    ok,
    parseBody,
    setCors
} from "../../../../src/auth.js";
import { OtpSession } from "../../../../src/models.js";
import { checkSyncRecipient, isSyncConfigured } from "../../../../src/sync.js";

function validateRedirectUrl(raw, appDomain) {
    const s = String(raw || "").trim();
    if (!s) return "";
    try {
        const u = new URL(s);
        if (!["http:", "https:"].includes(u.protocol)) return null;
        const host = u.hostname.toLowerCase();
        const dom = String(appDomain || "").toLowerCase();
        const okHost =
            host === dom ||
            host.endsWith(`.${dom}`) ||
            host === "localhost" ||
            host === "127.0.0.1";
        return okHost ? u.toString() : null;
    } catch {
        return null;
    }
}

export default async function handler(req, res) {
    setCors(req, res, "POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    try {
        const body = parseBody(req);
        const auth = await authenticateOtpKey(req, body);
        if (auth.error) return fail(res, auth.error[0], auth.error[1]);
        const { app, owner } = auth;

        const cleanEmail = String(body.email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(cleanEmail)) {
            return fail(res, 400, "A valid recipient email is required");
        }

        const cleanPurpose =
            String(body.purpose || "register")
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, "")
                .slice(0, 32) || "register";

        const flowErr = checkFlowEnabled(app, cleanPurpose);
        if (flowErr) return fail(res, 403, flowErr);

        const redirectUrl = validateRedirectUrl(body.redirectUrl, app.domain);
        if (redirectUrl === null) {
            return fail(
                res,
                400,
                `redirectUrl must belong to your verified domain (${app.domain}) or localhost`
            );
        }

        const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();
        const syncAvailable = allowSync ? await checkSyncRecipient(cleanEmail) : false;

        const sessionId = `es_sess_${crypto.randomBytes(16).toString("hex")}`;
        const expiresInMinutes = 10;
        const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

        await OtpSession.create({
            sessionId,
            otpApp: app._id,
            user: owner._id,
            email: cleanEmail,
            purpose: cleanPurpose,
            redirectUrl,
            syncAvailable,
            expiresAt
        });

        const proto = req.headers["x-forwarded-proto"] || "https";
        const host = req.headers["x-forwarded-host"] || req.headers.host;
        const verifyUrl = `${proto}://${host}/verify.html?s=${sessionId}`;

        return ok(
            res,
            {
                sessionId,
                verifyUrl,
                email: cleanEmail,
                purpose: cleanPurpose,
                syncAvailable,
                expiresInMinutes
            },
            "Hosted OTP verification session created",
            201
        );
    } catch (err) {
        console.error("[vercel-otp/session/create]", err);
        return fail(res, 500, "Failed to create verification session");
    }
}
