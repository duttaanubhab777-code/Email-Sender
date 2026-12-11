import crypto from "node:crypto";
import mongoose from "mongoose";

// Exact same collections as Render backend (otpratecounters and otplimitsettings)
const otpRateCounterSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true }
});
otpRateCounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const otpLimitSettingsSchema = new mongoose.Schema(
    {
        key: { type: String, default: "otp_limits", unique: true },
        enabled: { type: Boolean, default: true },
        perAppPerMin: { type: Number, default: 4 },
        perAppPerHour: { type: Number, default: 50 },
        globalPerHour: { type: Number, default: 100 },
        globalPerDay: { type: Number, default: 400 },
        alertPerHour: { type: Number, default: 30 }
    },
    { timestamps: true, strict: false }
);

const OtpRateCounter =
    mongoose.models.OtpRateCounter ||
    mongoose.model("OtpRateCounter", otpRateCounterSchema, "otpratecounters");
const OtpLimitSettings =
    mongoose.models.OtpLimitSettings ||
    mongoose.model("OtpLimitSettings", otpLimitSettingsSchema, "otplimitsettings");

const DEFAULTS = {
    enabled: true,
    perAppPerMin: 4,
    perAppPerHour: 50,
    globalPerHour: 100,
    globalPerDay: 400,
    alertPerHour: 30
};

export const isCentralOtpLimiterEnabled = (env = process.env) => {
    const s = String(env.OTP_CENTRAL_LIMITER_ENABLED || "false").trim().toLowerCase();
    return ["1", "true", "yes", "on"].includes(s);
};

const hashRecipient = email =>
    crypto
        .createHash("sha256")
        .update(String(email || "").trim().toLowerCase())
        .digest("hex")
        .slice(0, 16);

const maskEmail = email => {
    const [local, domain] = String(email || "").trim().toLowerCase().split("@");
    return local && domain ? `${local.slice(0, 2)}***@${domain}` : "unknown";
};

const sanitize = raw => {
    const num = (v, fb, min, max) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fb;
    };
    return {
        enabled: raw?.enabled === undefined ? DEFAULTS.enabled : Boolean(raw.enabled),
        perAppPerMin: num(raw?.perAppPerMin, DEFAULTS.perAppPerMin, 1, 30),
        perAppPerHour: num(raw?.perAppPerHour, DEFAULTS.perAppPerHour, 5, 500),
        globalPerHour: num(raw?.globalPerHour, DEFAULTS.globalPerHour, 10, 1000),
        globalPerDay: num(raw?.globalPerDay, DEFAULTS.globalPerDay, 20, 5000),
        alertPerHour: num(raw?.alertPerHour, DEFAULTS.alertPerHour, 5, 500)
    };
};

let cached = null;
let cachedAt = 0;

const loadSettings = async () => {
    if (cached && Date.now() - cachedAt < 30_000) return cached;
    const doc = await OtpLimitSettings.findOne({ key: "otp_limits" }).lean();
    cached = sanitize(doc || DEFAULTS);
    cachedAt = Date.now();
    return cached;
};

const hitWindow = async (baseKey, windowSec, nowMs = Date.now()) => {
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

export const enforceOtpRateLimit = async ({ appId = "internal", email }) => {
    if (!isCentralOtpLimiterEnabled()) return { allowed: true, bypassed: true };
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail) return { allowed: true, bypassed: true };

    const settings = await loadSettings();
    if (!settings.enabled) return { allowed: true, bypassed: true };

    const nowMs = Date.now();
    const rHash = hashRecipient(cleanEmail);
    const appKey = String(appId || "internal").trim().slice(0, 64) || "internal";

    const windows = [
        { name: "perAppPerMin", key: `otp:a1m:${appKey}:${rHash}`, limit: settings.perAppPerMin, sec: 60 },
        { name: "perAppPerHour", key: `otp:a1h:${appKey}:${rHash}`, limit: settings.perAppPerHour, sec: 3600 },
        { name: "globalPerHour", key: `otp:g1h:${rHash}`, limit: settings.globalPerHour, sec: 3600 },
        { name: "globalPerDay", key: `otp:g1d:${rHash}`, limit: settings.globalPerDay, sec: 86400 }
    ];

    const res = await Promise.all(windows.map(w => hitWindow(w.key, w.sec, nowMs)));

    let globalHourCount = 0;
    for (let i = 0; i < windows.length; i++) {
        const w = windows[i];
        const { count, retryAfter } = res[i];
        if (w.name === "globalPerHour") globalHourCount = count;
        if (count > w.limit) {
            return {
                allowed: false,
                retryAfter,
                scope: w.name,
                message: `Too many OTP requests. Please try again in ${retryAfter} seconds.`
            };
        }
    }

    if (globalHourCount >= settings.alertPerHour) {
        const alertHit = await hitWindow(`otp:alert1h:${rHash}`, 3600, nowMs);
        if (alertHit.count === 1) {
            console.warn("[vercel-otp Rate Alert]", {
                appId: appKey,
                maskedRecipient: maskEmail(cleanEmail),
                hourlyCount: globalHourCount,
                threshold: settings.alertPerHour
            });
        }
    }

    return { allowed: true, globalHourCount };
};
