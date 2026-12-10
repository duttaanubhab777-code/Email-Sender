// Sync integration configuration and payload helpers. (Render, vercel-otp, vercel-receiver — তিন জায়গাতেই একই নিয়ম)
export const DEFAULT_SYNC_URL = "https://sync-vercel-api.vercel.app";

export const getSyncConfig = (env = process.env) => {
    const apiUrl = String(env.SYNC_API_URL || DEFAULT_SYNC_URL)
        .trim()
        .replace(/\/+$/, "");
    const apiKey = String(env.SYNC_API_KEY || "").trim();
    return {
        apiUrl,
        apiKey,
        configured: Boolean(apiKey)
    };
};

// সিক্রেট কী কখনোই লগ বা রেসপন্সে দেওয়া হয় না — শুধু সেট আছে কিনা ও হোস্ট দেখায়
export const getSyncConfigStatus = (env = process.env) => {
    const { apiUrl, configured } = getSyncConfig(env);
    return {
        configured,
        apiUrl
    };
};

const loggedServices = new Set();

export const logSyncConfigStatus = (
    serviceName = "email-sender",
    { env = process.env, logger = console, once = true } = {}
) => {
    if (once && loggedServices.has(serviceName)) return getSyncConfigStatus(env);
    if (once) loggedServices.add(serviceName);
    const status = getSyncConfigStatus(env);
    if (status.configured) {
        logger.log(`[sync-config] ${serviceName}: SYNC_API_KEY is SET (url=${status.apiUrl})`);
    } else {
        logger.warn(
            `[sync-config] ${serviceName}: SYNC_API_KEY is NOT SET — Sync DMs are disabled (url=${status.apiUrl})`
        );
    }
    return status;
};

export const buildSyncOtpPayload = ({ email, code, ttlSeconds = 600, brand, esAppId, themeId, cardContent, cta }) => ({
    to: { email: String(email || "").trim().toLowerCase() },
    kind: "otp",
    code: String(code),
    ttlSeconds: Math.min(Math.max(Number(ttlSeconds) || 300, 60), 900),
    ...(brand ? { brand } : {}),
    ...(esAppId ? { esAppId: String(esAppId).trim().slice(0, 64) } : {}),
    ...(themeId ? { themeId: String(themeId).trim().toLowerCase().slice(0, 40) } : {}),
    ...(cardContent ? { cardContent } : {}),
    ...(cta ? { cta } : {})
});

export const buildSyncNotificationPayload = ({
    email,
    title,
    text,
    tag = "Update",
    themeId,
    brand,
    esAppId,
    cardContent,
    cta,
    dedicatedChannel
}) => ({
    to: { email: String(email || "").trim().toLowerCase() },
    kind: "notification",
    title: String(title || "Email Sender").trim().slice(0, 80),
    text: String(text || title || "").trim().slice(0, 1200),
    tag: String(tag || "Update").trim().slice(0, 30),
    ...(themeId ? { themeId: String(themeId).trim().toLowerCase().slice(0, 40) } : {}),
    ...(brand ? { brand } : {}),
    ...(esAppId ? { esAppId: String(esAppId).trim().slice(0, 64) } : {}),
    ...(cardContent ? { cardContent } : {}),
    ...(cta ? { cta } : {}),
    ...(dedicatedChannel ? { dedicatedChannel: String(dedicatedChannel).trim().toLowerCase() } : {})
});
