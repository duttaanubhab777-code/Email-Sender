import crypto from "crypto";
import { connectDB } from "./db.js";
import { OtpApp, SystemState, User } from "./models.js";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NONCE_RE = /^[a-fA-F0-9_-]{12,64}$/;
const MAX_TICKET_TTL_SEC = 900; // 15 minutes max future exp

export function setCors(req, res, methods = "POST, OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", methods);
    res.setHeader(
        "Access-Control-Allow-Headers",
        req.headers["access-control-request-headers"] || "content-type, x-api-key"
    );
    res.setHeader("Access-Control-Max-Age", "86400");
}

export function parseBody(req) {
    let body = req.body;
    if (typeof body === "string") {
        try {
            body = JSON.parse(body);
        } catch {
            body = {};
        }
    }
    return body && typeof body === "object" ? body : {};
}

export function ok(res, data, message = "OK", code = 200) {
    return res.status(code).json({ statusCode: code, success: true, data, message });
}

export function fail(res, code, message, extra = {}) {
    return res
        .status(code)
        .json({ statusCode: code, success: false, data: null, message, ...extra });
}

export function hashOtp(appId, email, purpose, code) {
    const secret =
        process.env.OTP_HASH_SECRET ||
        process.env.ACCESS_TOKEN_SECRET ||
        "email-sender-otp-secret";
    return crypto
        .createHmac("sha256", secret)
        .update(`${appId}:${email}:${purpose}:${code}`)
        .digest("hex");
}

function timingSafeHexEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    const cleanA = a.trim().toLowerCase();
    const cleanB = b.trim().toLowerCase();
    if (!cleanA || cleanA.length !== cleanB.length) return false;
    return crypto.timingSafeEqual(Buffer.from(cleanA, "utf8"), Buffer.from(cleanB, "utf8"));
}

export function isOriginAllowed(req, app) {
    if (!app.strictDomain) return true;
    const origin = String(req.headers.origin || req.headers.referer || "").toLowerCase();
    if (!origin) return true;
    try {
        const host = new URL(origin).hostname.toLowerCase();
        const dom = String(app.domain || "").toLowerCase().replace(/^www\./, "");
        return (
            host === dom ||
            host === `www.${dom}` ||
            host.endsWith(`.${dom}`) ||
            host === "localhost" ||
            host === "127.0.0.1"
        );
    } catch {
        return origin.includes(String(app.domain || "").toLowerCase());
    }
}

// =========================================================================
// Zero-Proxy HMAC Helpers (Managed OTP & Encrypted Send-Only)
// =========================================================================

export function signManagedSend(apiKey, { email, purpose, channel, exp }) {
    return crypto
        .createHmac("sha256", apiKey)
        .update(`send:${email}:${purpose}:${channel}:${exp}`)
        .digest("hex");
}

export function signSendOnlyTicket(apiKey, { email, purpose, channel, maskedOtp, nonce, exp }) {
    return crypto
        .createHmac("sha256", apiKey)
        .update(`sendonly:${email}:${purpose}:${channel}:${maskedOtp}:${nonce}:${exp}`)
        .digest("hex");
}

export function signVerifiedProof(apiKey, { token, email, purpose, exp }) {
    return crypto
        .createHmac("sha256", apiKey)
        .update(`verified:${token}:${email}:${purpose}:${exp}`)
        .digest("hex");
}

// Symmetric HMAC-SHA256 stream XOR mask/unmask (Encrypt-then-MAC with sig)
export function unmaskSendOnlyOtp(apiKey, { maskedOtpHex, nonce, email, exp }) {
    if (typeof maskedOtpHex !== "string" || !/^[a-fA-F0-9]{8,24}$/.test(maskedOtpHex)) {
        return null;
    }
    const cipherBuf = Buffer.from(maskedOtpHex, "hex");
    const keystream = crypto
        .createHmac("sha256", apiKey)
        .update(`mask:${nonce}:${email}:${exp}`)
        .digest();
    const out = Buffer.alloc(cipherBuf.length);
    for (let i = 0; i < cipherBuf.length; i++) {
        out[i] = cipherBuf[i] ^ keystream[i];
    }
    return out.toString("utf8");
}

async function findMatchingAppBySig(domain, computeExpected, sig) {
    const cleanDomain = String(domain || "").trim().toLowerCase().replace(/^www\./, "");

    if (cleanDomain) {
        const byDomain = await OtpApp.find({ domain: cleanDomain, isActive: true });
        for (const app of byDomain) {
            if (app.apiKey && timingSafeHexEqual(computeExpected(app.apiKey), sig)) {
                return app;
            }
        }
    }

    // Fallback across all active apps (handles localhost / subdomain / www variations)
    const allActive = await OtpApp.find({ isActive: true });
    for (const app of allActive) {
        if (app.apiKey && timingSafeHexEqual(computeExpected(app.apiKey), sig)) {
            return app;
        }
    }
    return null;
}

// =========================================================================
// Standard Server-to-Server Auth (x-api-key) — 100% Backward Compatible
// =========================================================================
export async function authenticateOtpKey(req, body) {
    await connectDB();

    if (await SystemState.exists({ key: "kill" })) {
        return { error: [503, "System is shutting down. All services are stopped."] };
    }

    const key = req.headers["x-api-key"] || body.access_key || req.query?.apiKey;
    if (!key || typeof key !== "string") {
        return { error: [401, "API Key is missing in x-api-key header"] };
    }

    const app = await OtpApp.findOne({ apiKey: key.trim() });
    if (!app) return { error: [401, "Invalid OTP API Key"] };
    if (!app.isActive) {
        return { error: [403, "This OTP app is paused. Enable it in OTP Studio."] };
    }

    const owner = await User.findById(app.user).select("fullName email isBlocked");
    if (!owner || owner.isBlocked) {
        return { error: [403, "API key owner is not allowed to send OTPs"] };
    }

    if (!isOriginAllowed(req, app)) {
        return { error: [403, `Origin not allowed for domain ${app.domain}`] };
    }

    return { app, owner, transport: "standard" };
}

// =========================================================================
// Dual-Auth for /api/v1/otp/send (supports x-api-key OR Zero-Proxy Signed Ticket)
// =========================================================================
export async function authenticateSendRequest(req, body, { cleanEmail, cleanPurpose, requestedChannel }) {
    const hasApiKey = Boolean(req.headers["x-api-key"] || body.access_key || req.query?.apiKey);
    if (hasApiKey) {
        return authenticateOtpKey(req, body);
    }

    // Zero-Proxy Browser-Relayed Signed Ticket
    await connectDB();
    if (await SystemState.exists({ key: "kill" })) {
        return { error: [503, "System is shutting down. All services are stopped."] };
    }

    const sig = String(body.sig || "").trim().toLowerCase();
    const exp = Number(body.exp || 0);
    const domain = String(body.domain || "").trim().toLowerCase().replace(/^www\./, "");

    if (!sig || !Number.isFinite(exp) || exp <= 0) {
        return {
            error: [
                401,
                "Missing authentication. Provide x-api-key header (Standard API) or signed ticket { domain, exp, sig } (Zero-Proxy)."
            ]
        };
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (exp < nowSec) {
        return { error: [410, "Signed OTP ticket has expired. Please request a fresh code."] };
    }
    if (exp > nowSec + MAX_TICKET_TTL_SEC) {
        return { error: [400, "Signed OTP ticket expiry window is too long (max 15 minutes)."] };
    }

    const hasMaskedOtp =
        body.maskedOtp !== undefined &&
        body.maskedOtp !== null &&
        String(body.maskedOtp).trim() !== "";

    // Security guard: refuse raw plaintext `otp` in Zero-Proxy browser requests
    if (!hasMaskedOtp && body.otp !== undefined && body.otp !== null && String(body.otp).trim() !== "") {
        return {
            error: [
                400,
                "Plaintext otp is not allowed in Zero-Proxy mode. Use maskedOtp + nonce so the OTP stays hidden from browser DevTools."
            ]
        };
    }

    let matchedApp = null;
    let unmaskedOtp = null;
    let nonce = null;

    if (hasMaskedOtp) {
        const maskedOtp = String(body.maskedOtp).trim().toLowerCase();
        nonce = String(body.nonce || "").trim();
        if (!NONCE_RE.test(nonce)) {
            return { error: [400, "A valid random nonce (12–64 hex/alphanumeric chars) is required for Zero-Proxy Send-Only mode"] };
        }
        matchedApp = await findMatchingAppBySig(
            domain,
            apiKey =>
                signSendOnlyTicket(apiKey, {
                    email: cleanEmail,
                    purpose: cleanPurpose,
                    channel: requestedChannel,
                    maskedOtp,
                    nonce,
                    exp
                }),
            sig
        );
        if (matchedApp) {
            unmaskedOtp = unmaskSendOnlyOtp(matchedApp.apiKey, {
                maskedOtpHex: maskedOtp,
                nonce,
                email: cleanEmail,
                exp
            });
        }
    } else {
        matchedApp = await findMatchingAppBySig(
            domain,
            apiKey =>
                signManagedSend(apiKey, {
                    email: cleanEmail,
                    purpose: cleanPurpose,
                    channel: requestedChannel,
                    exp
                }),
            sig
        );
    }

    if (!matchedApp) {
        return {
            error: [
                401,
                "Invalid signed OTP ticket. Make sure EMAIL_SENDER_OTP_KEY in .env matches the active key in OTP Studio."
            ]
        };
    }

    const owner = await User.findById(matchedApp.user).select("fullName email isBlocked");
    if (!owner || owner.isBlocked) {
        return { error: [403, "API key owner is not allowed to send OTPs"] };
    }

    if (!isOriginAllowed(req, matchedApp)) {
        return { error: [403, `Origin not allowed for domain ${matchedApp.domain}`] };
    }

    return {
        app: matchedApp,
        owner,
        transport: "zero_proxy",
        unmaskedOtp,
        nonce,
        ticketExp: exp
    };
}

// =========================================================================
// Public Domain Lookup for Zero-Proxy /api/v1/otp/verify (no secret needed from browser)
// =========================================================================
export async function resolveAppsForPublicVerify(req, body) {
    await connectDB();

    if (await SystemState.exists({ key: "kill" })) {
        return { error: [503, "System is shutting down. All services are stopped."] };
    }

    const domain = String(body.domain || "").trim().toLowerCase().replace(/^www\./, "");
    if (!domain) {
        return {
            error: [
                401,
                "Missing authentication. Provide x-api-key header (Standard API) or domain (Zero-Proxy Verify)."
            ]
        };
    }

    const apps = await OtpApp.find({ domain, isActive: true });
    if (!apps.length) {
        return { error: [404, `No active OTP app found for domain ${domain}`] };
    }

    return { apps, transport: "zero_proxy" };
}

export function checkFlowEnabled(app, purpose) {
    const flows = {
        register: true,
        forgot_password: true,
        login: false,
        verify: true,
        ...(app.enabledFlows || {})
    };
    const key = purpose in flows ? purpose : "verify";
    if (flows[key] === false) {
        const label =
            key === "login"
                ? "Login OTP"
                : key === "forgot_password"
                  ? "Forgot Password OTP"
                  : key === "register"
                    ? "Register OTP"
                    : "Verification OTP";
        return `${label} is disabled for this app. Enable it in OTP Studio → Brand & Settings.`;
    }
    return null;
}
