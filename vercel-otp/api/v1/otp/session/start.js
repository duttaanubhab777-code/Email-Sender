import crypto from "crypto";
import { connectDB } from "../../../../src/db.js";
import { EMAIL_RE, checkFlowEnabled, fail, setCors } from "../../../../src/auth.js";
import { OtpApp, OtpSession, SystemState, User } from "../../../../src/models.js";
import { checkSyncRecipient, isSyncConfigured } from "../../../../src/sync.js";

function validateRedirectUrl(raw, appDomain) {
    const s = String(raw || "").trim();
    if (!s) return "";
    try {
        const u = new URL(s);
        if (!["http:", "https:"].includes(u.protocol)) return null;
        const host = u.hostname.toLowerCase();
        const dom = String(appDomain || "").toLowerCase().replace(/^www\./, "");
        const okHost =
            host === dom ||
            host === `www.${dom}` ||
            host.endsWith(`.${dom}`) ||
            host === "localhost" ||
            host === "127.0.0.1";
        return okHost ? u.toString() : null;
    } catch {
        return null;
    }
}

function signStart(apiKey, { email, purpose, redirectUrl, exp }) {
    return crypto
        .createHmac("sha256", apiKey)
        .update(`start:${email}:${purpose}:${redirectUrl}:${exp}`)
        .digest("hex");
}

function matchSignature(apps, payload, sig) {
    for (const app of apps) {
        if (!app.apiKey) continue;
        const expected = signStart(app.apiKey, payload);
        if (
            expected.length === sig.length &&
            crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
        ) {
            return app;
        }
    }
    return null;
}

// Universal Zero-Outbound Entry (works on Free PythonAnywhere + any host)
// GET /api/v1/otp/session/start?domain=...&email=...&purpose=...&redirectUrl=...&exp=...&sig=...
export default async function handler(req, res) {
    setCors(req, res, "GET, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "GET") return fail(res, 405, "Method not allowed");

    try {
        await connectDB();
        if (await SystemState.exists({ key: "kill" })) {
            return fail(res, 503, "System is shutting down.");
        }

        const q = req.query || {};
        const domain = String(q.domain || "").trim().toLowerCase().replace(/^www\./, "");
        const email = String(q.email || "").trim().toLowerCase();
        const purpose =
            String(q.purpose || "register")
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, "")
                .slice(0, 32) || "register";
        const rawRedirect = String(q.redirectUrl || "").trim();
        const exp = Number(q.exp || 0);
        const sig = String(q.sig || "").trim().toLowerCase();

        if (!EMAIL_RE.test(email) || !sig || !exp) {
            return fail(res, 400, "Missing required signed session parameters");
        }
        if (exp < Math.floor(Date.now() / 1000)) {
            return fail(res, 410, "Verification link expired. Please go back and try again.");
        }

        const sigPayload = { email, purpose, redirectUrl: rawRedirect, exp };

        // 1) Fast path: check apps matching domain
        let matchedApp = null;
        if (domain) {
            const byDomain = await OtpApp.find({ domain, isActive: true });
            matchedApp = matchSignature(byDomain, sigPayload, sig);
        }
        // 2) Fallback: check all active OTP apps (handles localhost / subdomain / domain mismatch)
        if (!matchedApp) {
            const allActive = await OtpApp.find({ isActive: true });
            matchedApp = matchSignature(allActive, sigPayload, sig);
        }

        if (!matchedApp) {
            return fail(
                res,
                401,
                "Invalid verification signature. Make sure EMAIL_SENDER_OTP_KEY in .env matches the active key in OTP Studio."
            );
        }

        const owner = await User.findById(matchedApp.user).select("isBlocked").lean();
        if (!owner || owner.isBlocked) {
            return fail(res, 403, "OTP app owner is not permitted");
        }

        const flowErr = checkFlowEnabled(matchedApp, purpose);
        if (flowErr) return fail(res, 403, flowErr);

        const redirectUrl = validateRedirectUrl(rawRedirect, matchedApp.domain);
        if (redirectUrl === null) {
            return fail(
                res,
                400,
                `redirectUrl (${rawRedirect}) must belong to your verified domain (${matchedApp.domain}) or localhost`
            );
        }

        const allowSync = matchedApp.deliveryPolicy !== "email_only" && isSyncConfigured();
        const syncAvailable = allowSync ? await checkSyncRecipient(email) : false;

        const sessionId = `es_sess_${crypto.randomBytes(16).toString("hex")}`;
        await OtpSession.create({
            sessionId,
            otpApp: matchedApp._id,
            user: matchedApp.user,
            email,
            purpose,
            redirectUrl,
            syncAvailable,
            expiresAt: new Date(Date.now() + 10 * 60 * 1000)
        });

        res.setHeader("Location", `/verify.html?s=${sessionId}`);
        return res.status(302).end();
    } catch (err) {
        console.error("[vercel-otp/session/start]", err);
        return fail(res, 500, "Failed to start verification session");
    }
}
