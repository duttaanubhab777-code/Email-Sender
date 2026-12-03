import crypto from "crypto";
import { connectDB } from "./db.js";
import { OtpApp, SystemState, User } from "./models.js";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

    if (app.strictDomain) {
        const origin = String(req.headers.origin || req.headers.referer || "").toLowerCase();
        if (origin && !origin.includes(app.domain)) {
            return { error: [403, `Origin not allowed for domain ${app.domain}`] };
        }
    }

    return { app, owner };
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
