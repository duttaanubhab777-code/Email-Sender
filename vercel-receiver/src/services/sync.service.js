import crypto from "crypto";

// Vercel Receiver থেকে আসা সব নোটিফিকেশন Sync DM-এ পাঠানোর হালকা ক্লায়েন্ট
const DEFAULT_SYNC_URL = "https://sync-vercel-api.vercel.app";

const getBaseUrl = () =>
    String(process.env.SYNC_API_URL || DEFAULT_SYNC_URL)
        .trim()
        .replace(/\/+$/, "");

const getApiKey = () => String(process.env.SYNC_API_KEY || "").trim();

export const isSyncConfigured = () => Boolean(getApiKey());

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
