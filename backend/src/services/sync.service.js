import crypto from "crypto";

// Sync Business Messaging API ক্লায়েন্ট (OTP, Notification DM ও Sync অ্যাকাউন্ট চেক)
const DEFAULT_SYNC_URL = "https://sync-vercel-api.vercel.app";

const getBaseUrl = () =>
    String(process.env.SYNC_API_URL || DEFAULT_SYNC_URL)
        .trim()
        .replace(/\/+$/, "");

const getApiKey = () => String(process.env.SYNC_API_KEY || "").trim();

export const isSyncConfigured = () => Boolean(getApiKey());

// ১) এই ইমেইলে Sync অ্যাকাউন্ট আছে কিনা চেক (থাকলে ফ্রন্টএন্ডে Sync + Gmail দুটো অপশন দেখাবে)
export const checkSyncRecipient = async email => {
    const apiKey = getApiKey();
    const clean = String(email || "").trim().toLowerCase();
    if (!apiKey || !clean) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetch(`${getBaseUrl()}/api/v1/check-recipient`, {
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

// ২) Sync DM-এ OTP কার্ড পাঠানো
export const sendSyncOtp = async ({
    email,
    code,
    ttlSeconds = 600,
    idempotencyKey,
    brand
}) => {
    const apiKey = getApiKey();
    if (!apiKey) throw new Error("SYNC_API_KEY is not configured");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(`${getBaseUrl()}/api/v1/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "Idempotency-Key": idempotencyKey || crypto.randomUUID()
            },
            body: JSON.stringify({
                to: { email: String(email || "").trim().toLowerCase() },
                kind: "otp",
                code: String(code),
                ttlSeconds: Math.min(Math.max(Number(ttlSeconds) || 300, 60), 900),
                ...(brand ? { brand } : {})
            }),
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

// ৩) যেকোনো Notification / Alert Sync DM-এ পাঠানো (মূল কাজ কখনো আটকাবে না)
export const sendSyncNotification = async ({
    email,
    title,
    text,
    tag = "Update",
    idempotencyKey
}) => {
    const apiKey = getApiKey();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanText = String(text || title || "").trim().slice(0, 500);
    if (!apiKey || !cleanEmail || !cleanText) return false;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetch(`${getBaseUrl()}/api/v1/messages`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "Idempotency-Key": idempotencyKey || crypto.randomUUID()
            },
            body: JSON.stringify({
                to: { email: cleanEmail },
                kind: "notification",
                title: String(title || "Email Sender").trim().slice(0, 80),
                text: cleanText,
                tag: String(tag || "Update").trim().slice(0, 30)
            }),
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
