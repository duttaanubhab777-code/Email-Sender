import crypto from "crypto";
import {
    buildSyncNotificationPayload,
    buildSyncOtpPayload,
    getSyncConfig,
    getSyncConfigStatus,
    logSyncConfigStatus
} from "./syncConfig.js";

// Cold-start-এ একবার SYNC_API_KEY স্ট্যাটাস লগ (সিক্রেট ছাড়া)
logSyncConfigStatus("es-vercel-otp");

export const isSyncConfigured = () => getSyncConfig().configured;
export { getSyncConfigStatus, logSyncConfigStatus };

export const checkSyncRecipient = async email => {
    const { apiUrl, apiKey } = getSyncConfig();
    const clean = String(email || "").trim().toLowerCase();
    if (!apiKey || !clean) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetch(`${apiUrl}/api/v1/check-recipient`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: clean }),
            signal: controller.signal
        });
        if (!res.ok) return false;
        const json = await res.json().catch(() => null);
        return Boolean(json?.data?.available);
    } catch {
        return false;
    } finally {
        clearTimeout(timer);
    }
};

export const sendSyncOtp = async ({
    email,
    code,
    ttlSeconds = 600,
    idempotencyKey,
    brand,
    esAppId,
    themeId,
    cardContent,
    cta
}) => {
    const { apiUrl, apiKey } = getSyncConfig();
    if (!apiKey) throw new Error("SYNC_API_KEY is not configured");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(`${apiUrl}/api/v1/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "Idempotency-Key": idempotencyKey || crypto.randomUUID()
            },
            body: JSON.stringify(
                buildSyncOtpPayload({ email, code, ttlSeconds, brand, esAppId, themeId, cardContent, cta })
            ),
            signal: controller.signal
        });
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(`Sync OTP failed (${res.status}): ${text.slice(0, 140)}`);
        }
        return true;
    } finally {
        clearTimeout(timer);
    }
};

export const sendSyncNotification = async ({
    email,
    title,
    text,
    tag = "Update",
    themeId,
    brand,
    esAppId,
    cardContent,
    cta,
    idempotencyKey
}) => {
    const { apiUrl, apiKey } = getSyncConfig();
    const payload = buildSyncNotificationPayload({ email, title, text, tag, themeId, brand, esAppId, cardContent, cta });
    if (!apiKey || !payload.to.email || !payload.text) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(`${apiUrl}/api/v1/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "Idempotency-Key": idempotencyKey || crypto.randomUUID()
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });
        if (!res.ok) {
            const errTxt = await res.text().catch(() => "");
            console.error("[Sync DM] HTTP", res.status, errTxt.slice(0, 160));
        }
        return res.ok;
    } catch (err) {
        console.error("[Sync DM] notification failed:", err?.message || err);
        return false;
    } finally {
        clearTimeout(timer);
    }
};
