import crypto from "node:crypto";

export const DEFAULT_OTP_LIMITS = Object.freeze({
    enabled: true,
    perAppPerMin: 4,
    perAppPerHour: 50,
    globalPerHour: 100,
    globalPerDay: 400,
    alertPerHour: 30
});

export const parseBoolFlag = (val, defaultValue = false) => {
    if (val === undefined || val === null || val === "") return defaultValue;
    const s = String(val).trim().toLowerCase();
    if (["1", "true", "yes", "on"].includes(s)) return true;
    if (["0", "false", "no", "off"].includes(s)) return false;
    return defaultValue;
};

export const hashRecipient = email =>
    crypto
        .createHash("sha256")
        .update(String(email || "").trim().toLowerCase())
        .digest("hex")
        .slice(0, 16);

export const maskEmail = email => {
    const s = String(email || "").trim().toLowerCase();
    const [local, domain] = s.split("@");
    if (!local || !domain) return "unknown";
    return `${local.slice(0, 2)}***@${domain}`;
};

export const sanitizeLimitSettings = raw => {
    const num = (v, fallback, min, max) => {
        const n = Number(v);
        if (!Number.isFinite(n)) return fallback;
        return Math.min(max, Math.max(min, Math.round(n)));
    };
    return {
        enabled: raw?.enabled === undefined ? DEFAULT_OTP_LIMITS.enabled : Boolean(raw.enabled),
        perAppPerMin: num(raw?.perAppPerMin, DEFAULT_OTP_LIMITS.perAppPerMin, 1, 30),
        perAppPerHour: num(raw?.perAppPerHour, DEFAULT_OTP_LIMITS.perAppPerHour, 5, 500),
        globalPerHour: num(raw?.globalPerHour, DEFAULT_OTP_LIMITS.globalPerHour, 10, 1000),
        globalPerDay: num(raw?.globalPerDay, DEFAULT_OTP_LIMITS.globalPerDay, 20, 5000),
        alertPerHour: num(raw?.alertPerHour, DEFAULT_OTP_LIMITS.alertPerHour, 5, 500)
    };
};

// Pure factory (কোনো DB বা external package ছাড়াই unit-test করা যায়)
export const createOtpRateLimiter = ({
    incrementWindow,
    loadSettings,
    onAlert,
    makeError,
    env = process.env,
    nowFn = () => Date.now()
}) => {
    const buildLimitError = (retryAfter, scope) => {
        const msg = `Too many OTP requests. Please try again in ${retryAfter} seconds.`;
        if (typeof makeError === "function") return makeError(msg, retryAfter, scope);
        const err = new Error(msg);
        err.statusCode = 429;
        err.retryAfter = retryAfter;
        err.scope = scope;
        return err;
    };

    const enforce = async ({ appId = "internal", email }) => {
        if (!parseBoolFlag(env.OTP_CENTRAL_LIMITER_ENABLED, false)) {
            return { enforced: false, bypassed: true };
        }

        const cleanEmail = String(email || "").trim().toLowerCase();
        if (!cleanEmail) return { enforced: false, bypassed: true };

        const settings = sanitizeLimitSettings(await loadSettings());
        if (!settings.enabled) {
            return { enforced: false, bypassed: true };
        }

        const nowMs = nowFn();
        const rHash = hashRecipient(cleanEmail);
        const appKey = String(appId || "internal").trim().slice(0, 64) || "internal";

        const windows = [
            { name: "perAppPerMin", key: `otp:a1m:${appKey}:${rHash}`, limit: settings.perAppPerMin, windowSec: 60 },
            { name: "perAppPerHour", key: `otp:a1h:${appKey}:${rHash}`, limit: settings.perAppPerHour, windowSec: 3600 },
            { name: "globalPerHour", key: `otp:g1h:${rHash}`, limit: settings.globalPerHour, windowSec: 3600 },
            { name: "globalPerDay", key: `otp:g1d:${rHash}`, limit: settings.globalPerDay, windowSec: 86400 }
        ];

        const counts = await Promise.all(
            windows.map(w => incrementWindow(w.key, w.windowSec, nowMs))
        );

        let globalHourCount = 0;
        for (let i = 0; i < windows.length; i++) {
            const w = windows[i];
            const { count, retryAfter } = counts[i];
            if (w.name === "globalPerHour") globalHourCount = count;

            if (count > w.limit) {
                throw buildLimitError(retryAfter, w.name);
            }
        }

        // ঘণ্টায় ~৩০ বারের বেশি OTP গেলে অ্যাডমিনকে সতর্কবার্তা (প্রতি প্রাপকের জন্য ঘণ্টায় একবার)
        if (globalHourCount >= settings.alertPerHour && typeof onAlert === "function") {
            const alertRes = await incrementWindow(`otp:alert1h:${rHash}`, 3600, nowMs);
            if (alertRes.count === 1) {
                Promise.resolve(
                    onAlert({
                        appId: appKey,
                        maskedRecipient: maskEmail(cleanEmail),
                        hourlyCount: globalHourCount,
                        threshold: settings.alertPerHour
                    })
                ).catch(() => {});
            }
        }

        return { enforced: true, globalHourCount };
    };

    return { enforce };
};
