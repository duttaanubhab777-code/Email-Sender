import { PushSubscription } from "../models/pushSubscription.model.js";
import { Notification } from "../models/notification.model.js";

// ---------- web-push is initialized lazily: the server still runs without the package or VAPID keys; only phone push is disabled ----------
let wp = null;
let initPromise = null;
let warned = false;

const warnOnce = msg => {
    if (warned) return;
    warned = true;
    console.warn(`[push] ${msg}`);
};

const init = () =>
    (initPromise ??= (async () => {
        const pub = process.env.VAPID_PUBLIC_KEY?.trim();
        const priv = process.env.VAPID_PRIVATE_KEY?.trim();
        if (!pub || !priv) {
            warnOnce("VAPID keys not set — phone push is disabled (in-app notifications still work). Run: npm run vapid");
            return false;
        }
        try {
            const mod = await import("web-push");
            wp = mod.default ?? mod;
            wp.setVapidDetails(
                process.env.VAPID_SUBJECT?.trim() || "mailto:admin@example.com",
                pub,
                priv
            );
            return true;
        } catch (error) {
            warnOnce(`web-push could not start (${error.message}). Run: npm install`);
            return false;
        }
    })());

export const getPushPublicKey = () => process.env.VAPID_PUBLIC_KEY?.trim() || null;
export const isPushConfigured = () =>
    Boolean(process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim());

// ---------- Security: send requests only to recognized browser push services ----------
// (Otherwise, an attacker could use a custom URL to make the server send requests to arbitrary destinations.)
const PUSH_HOSTS = [
    /^fcm\.googleapis\.com$/i, // Chrome, Edge, Opera, Brave, Samsung (Android)
    /(^|\.)push\.services\.mozilla\.com$/i, // Firefox
    /(^|\.)push\.apple\.com$/i, // Safari / iPhone / iPad
    /(^|\.)notify\.windows\.com$/i // Windows / old Edge
];

export const isAllowedPushEndpoint = endpoint => {
    try {
        const u = new URL(endpoint);
        return u.protocol === "https:" && PUSH_HOSTS.some(rx => rx.test(u.hostname));
    } catch {
        return false;
    }
};

// ---------- Icon and explanation shown for each notification type ----------
const KIND = {
    email_received: ["📩", "Your contact form just received a new message."],
    email_activity: ["📥", "A user received a new email through their form."],
    approval_request: ["🛡️", "An admin needs your approval to continue."],
    approval_approved: ["✅", "Your permission request was approved."],
    approval_denied: ["⛔", "Your permission request was denied."],
    user_joined: ["👤", "A new account was just created."],
    welcome: ["👋", "Your account is ready."],
    password_changed: ["🔒", "The password on your account was changed."],
    api_key_created: ["🔑", "A new API key was created on your account."],
    api_key_deleted: ["🗑️", "An API key was deleted from your account."],
    user_blocked: ["🚫", "An admin blocked a user."],
    user_unblocked: ["🔓", "An admin unblocked a user."],
    user_deleted: ["🗑️", "An admin deleted a user account."],
    admin_added: ["👑", "A new admin was added."],
    role_changed: ["🛡️", "Your role on Email Sender changed."],
    test: ["🔔", "Phone notifications are working on this device."]
};

const clip = (v, n) => {
    const s = String(v ?? "").trim();
    return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

// Content displayed in the phone notification: title (what happened), reason, and details.
const buildPayload = (n, badge) => {
    if (n.alert) {
        return {
            id: String(n._id),
            type: n.type,
            alert: true,
            title: clip(`🚨 ${n.title}`, 90),
            body: clip(`Important notice from ${n.senderName || "an admin"}\n${n.body}`, 220),
            url: "/notifications",
            badge,
            ts: Date.now()
        };
    }
    const [emoji, reason] = KIND[n.type] || ["🔔", ""];
    return {
        id: String(n._id),
        type: n.type,
        alert: false,
        title: clip(`${emoji} ${n.title}`, 90),
        body: clip([reason, n.body].filter(Boolean).join("\n"), 220),
        url: n.link || "/notifications",
        badge,
        ts: Date.now()
    };
};

// Sends to one device and returns { ok, status, gone, message }, including the reason for any failure.
const sendOne = async (sub, payload, alert) => {
    try {
        await wp.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
            JSON.stringify(payload),
            { TTL: alert ? 172800 : 21600, urgency: alert ? "high" : "normal" }
        );
        return { ok: true, status: 201, gone: false, message: "" };
    } catch (error) {
        const status = error?.statusCode || 0;
        // The device is no longer available (app removed or permission revoked), so remove its subscription.
        const gone = status === 404 || status === 410;
        if (gone) {
            await PushSubscription.deleteOne({ _id: sub._id }).catch(() => {});
        } else {
            console.error("[push] send failed:", status || "", error?.body || error?.message);
        }
        return {
            ok: false,
            status,
            gone,
            message: String(error?.body || error?.message || "Unknown error").slice(0, 200)
        };
    }
};

// Returns the full list of results (successful and failed).
const inBatches = async (items, size, fn) => {
    const out = [];
    for (let i = 0; i < items.length; i += size) {
        out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
    }
    return out;
};

// Sends each created notification to the recipient’s devices and returns the number of successful deliveries.
export const pushNotifications = async docs => {
    try {
        if (!docs?.length || !(await init())) return 0;

        const userIds = [...new Set(docs.map(d => String(d.recipient)))];
        const [subs, counts] = await Promise.all([
            PushSubscription.find({ user: { $in: userIds } }).lean(),
            Notification.aggregate([
                { $match: { recipient: { $in: docs.map(d => d.recipient) }, readAt: null } },
                { $group: { _id: "$recipient", n: { $sum: 1 } } }
            ])
        ]);
        if (!subs.length) return 0;

        const unread = new Map(counts.map(c => [String(c._id), c.n]));
        const byUser = new Map();
        for (const d of docs) {
            const k = String(d.recipient);
            if (!byUser.has(k)) byUser.set(k, []);
            byUser.get(k).push(d);
        }

        const jobs = [];
        for (const sub of subs) {
            const mine = byUser.get(String(sub.user)) || [];
            const badge = unread.get(String(sub.user)) || 0;
            for (const n of mine) jobs.push({ sub, payload: buildPayload(n, badge), alert: n.alert });
        }
        const results = await inBatches(jobs, 25, j => sendOne(j.sub, j.payload, j.alert));
        return results.filter(r => r.ok).length;
    } catch (error) {
        console.error("[push] failed:", error.message);
        return 0;
    }
};

// Used by the "Send test" button. Sends to this user's devices without creating a database notification.
// force: true displays the notification in the system tray even when the app is in the foreground; tests always use this behavior.
export const pushTest = async userId => {
    if (!(await init())) return { sent: 0, devices: 0, configured: false, failures: [] };
    const subs = await PushSubscription.find({ user: userId }).lean();
    const payload = {
        id: `test-${Date.now()}`,
        type: "test",
        alert: false,
        force: true,
        title: "🔔 Notifications are on",
        body: `${KIND.test[1]}\nYou'll now see new emails, approvals and admin notices here.`,
        url: "/notifications",
        ts: Date.now()
    };
    const results = await inBatches(subs, 10, s => sendOne(s, payload, false));
    return {
        sent: results.filter(r => r.ok).length,
        devices: subs.length,
        configured: true,
        failures: results.filter(r => !r.ok).map(r => ({ status: r.status, gone: r.gone, message: r.message }))
    };
};
