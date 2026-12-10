import { getSyncConfig } from "./syncConfig.js";

// Blocklist for phishing and reserved brand names; enforced in automatic mode as well to match Sync exactly.
const RESERVED_APP_NAMES = new Set([
    "sync",
    "syncapp",
    "syncofficial",
    "emailsender",
    "email",
    "admin",
    "administrator",
    "superadmin",
    "support",
    "helpdesk",
    "official",
    "security",
    "verify",
    "verification",
    "system",
    "moderator",
    "google",
    "whatsapp",
    "telegram",
    "meta",
    "facebook",
    "instagram",
    "apple",
    "microsoft",
    "amazon",
    "bank",
    "rbi",
    "sbi",
    "hdfc",
    "icici",
    "axis",
    "paytm",
    "phonepe",
    "gpay",
    "upi",
    "gov",
    "government"
]);

export const isReservedAppName = raw => {
    const key = String(raw || "")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
    if (!key) return true;
    return RESERVED_APP_NAMES.has(key);
};

const getProvisioningKey = (env = process.env) =>
    String(env.SYNC_PROVISIONING_KEY || "").trim();

export const isProvisioningConfigured = (env = process.env) =>
    getProvisioningKey(env).length >= 16;

const callAppLinksApi = async ({ method = "POST", query = "", body = null, env = process.env, fetchImpl = (...a) => fetch(...a) }) => {
    const provKey = getProvisioningKey(env);
    if (!provKey) {
        return { ok: false, status: 503, message: "SYNC_PROVISIONING_KEY is not configured on Email Sender" };
    }
    const { apiUrl } = getSyncConfig(env);
    const url = `${apiUrl}/api/v1/app-links${query ? `?${query}` : ""}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
        const res = await fetchImpl(url, {
            method,
            headers: {
                Authorization: `Bearer ${provKey}`,
                ...(body ? { "Content-Type": "application/json" } : {})
            },
            ...(body ? { body: JSON.stringify(body) } : {}),
            signal: controller.signal
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
            return {
                ok: false,
                status: res.status,
                message: json?.message || `Sync provisioning error (${res.status})`
            };
        }
        return { ok: true, status: res.status, data: json?.data || null };
    } catch (err) {
        return {
            ok: false,
            status: 502,
            message: err?.message || "Could not reach Sync provisioning API"
        };
    } finally {
        clearTimeout(timer);
    }
};

export const getSyncAppLinkStatus = (esAppId, opts = {}) =>
    callAppLinksApi({
        method: "GET",
        query: `esAppId=${encodeURIComponent(String(esAppId || ""))}`,
        ...opts
    });

export const syncAppLinkUpsert = ({ app, ownerEmail = "" }, opts = {}) =>
    callAppLinksApi({
        method: "POST",
        body: {
            action: "upsert",
            esAppId: String(app._id),
            esOwnerId: String(app.user),
            esOwnerEmail: ownerEmail,
            name: app.companyName,
            domain: app.domain,
            logoUrl: app.logoUrl || "",
            websiteUrl: app.websiteUrl || "",
            syncDeliveryEnabled: Boolean(app.syncIdentity?.syncDeliveryEnabled)
        },
        ...opts
    });

export const requestSyncAppVerification = ({ app, ownerEmail = "" }, opts = {}) =>
    callAppLinksApi({
        method: "POST",
        body: {
            action: "request_verification",
            esAppId: String(app._id),
            esOwnerId: String(app.user),
            esOwnerEmail: ownerEmail,
            name: app.companyName,
            domain: app.domain,
            logoUrl: app.logoUrl || "",
            websiteUrl: app.websiteUrl || "",
            syncDeliveryEnabled: true
        },
        ...opts
    });

export const triggerSyncDomainVerify = ({ esAppId, method = "well_known" }, opts = {}) =>
    callAppLinksApi({
        method: "POST",
        body: {
            action: "verify_domain",
            esAppId: String(esAppId),
            method
        },
        ...opts
    });

export const revokeSyncAppOnDelete = (esAppId, opts = {}) =>
    callAppLinksApi({
        method: "POST",
        body: {
            action: "revoke_on_delete",
            esAppId: String(esAppId)
        },
        ...opts
    });
