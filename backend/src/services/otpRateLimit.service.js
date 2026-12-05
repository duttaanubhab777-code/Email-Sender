import { OtpLimitSettings, OtpRateCounter } from "../models/otpRateLimit.model.js";
import { ApiError } from "../utils/ApiError.js";
import { notifyAdmins } from "./notification.service.js";
import {
    DEFAULT_OTP_LIMITS,
    createOtpRateLimiter,
    sanitizeLimitSettings
} from "./otpRateLimitCore.js";

export { DEFAULT_OTP_LIMITS, createOtpRateLimiter, sanitizeLimitSettings };

const mongoIncrementWindow = async (baseKey, windowSec, nowMs = Date.now()) => {
    const bucket = Math.floor(nowMs / (windowSec * 1000));
    const fullKey = `${baseKey}:${bucket}`;
    const expiresAt = new Date((bucket + 2) * windowSec * 1000);
    let doc;
    try {
        doc = await OtpRateCounter.findOneAndUpdate(
            { key: fullKey },
            { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
            { upsert: true, new: true }
        ).lean();
    } catch (e) {
        if (e?.code !== 11000) throw e;
        doc = await OtpRateCounter.findOneAndUpdate(
            { key: fullKey },
            { $inc: { count: 1 } },
            { new: true }
        ).lean();
    }
    const retryAfter = Math.max(
        1,
        Math.ceil(((bucket + 1) * windowSec * 1000 - nowMs) / 1000)
    );
    return { count: doc?.count || 1, retryAfter };
};

let cachedSettings = null;
let cachedAt = 0;
const SETTINGS_TTL_MS = 30_000;

export const getOtpLimitSettings = async ({ fresh = false } = {}) => {
    if (!fresh && cachedSettings && Date.now() - cachedAt < SETTINGS_TTL_MS) {
        return cachedSettings;
    }
    const doc = await OtpLimitSettings.findOne({ key: "otp_limits" }).lean();
    const resolved = sanitizeLimitSettings(doc || DEFAULT_OTP_LIMITS);
    cachedSettings = resolved;
    cachedAt = Date.now();
    return resolved;
};

export const updateOtpLimitSettings = async (patch = {}, adminId = null) => {
    const current = await getOtpLimitSettings({ fresh: true });
    const next = sanitizeLimitSettings({ ...current, ...patch });
    await OtpLimitSettings.findOneAndUpdate(
        { key: "otp_limits" },
        {
            $set: {
                ...next,
                updatedBy: adminId || null
            }
        },
        { upsert: true, new: true }
    );
    cachedSettings = next;
    cachedAt = Date.now();
    return next;
};

const defaultLimiter = createOtpRateLimiter({
    incrementWindow: mongoIncrementWindow,
    loadSettings: () => getOtpLimitSettings(),
    makeError: (msg, retryAfter, scope) => {
        const err = new ApiError(429, msg, [{ retryAfter, scope }]);
        err.retryAfter = retryAfter;
        err.scope = scope;
        return err;
    },
    onAlert: async ({ appId, maskedRecipient, hourlyCount, threshold }) => {
        console.warn("[OTP Rate Alert]", { appId, maskedRecipient, hourlyCount, threshold });
        await notifyAdmins({
            type: "admin_alert",
            title: "High OTP traffic alert",
            body: `Recipient ${maskedRecipient} received ${hourlyCount} OTP requests in the last hour (threshold: ${threshold}, app: ${appId}).`,
            alert: true
        });
    }
});

export const enforceOtpRateLimit = ({ appId = "internal", email }) =>
    defaultLimiter.enforce({ appId, email });
