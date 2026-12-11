import { getPushConfig, subscribePush, unsubscribePush } from "../services/api";

// Keep all browser-side Web Push functionality for the phone's notification tray in one place.

export const pushSupported = () =>
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

export const isIOS = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const isStandalone = () =>
    window.matchMedia?.("(display-mode: standalone)").matches ||
    navigator.standalone === true;

// On iPhone, add the site to the Home Screen and open it as an app to receive push notifications, as required by Apple.
export const needsInstall = () => isIOS() && !isStandalone();

export async function registerSW() {
    if (!("serviceWorker" in navigator)) return null;
    try {
        return await navigator.serviceWorker.register("/sw.js", {
            scope: "/",
            updateViaCache: "none" // Never serve sw.js itself from stale cache — updates arrive immediately
        });
    } catch {
        return null;
    }
}

const toKey = b64 => {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, c => c.charCodeAt(0));
};

const sameKey = (buf, key) => {
    if (!buf) return false;
    const a = new Uint8Array(buf);
    return a.length === key.length && a.every((v, i) => v === key[i]);
};

export async function currentSubscription() {
    if (!pushSupported()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
}

// After the user clicks the button, request permission, subscribe, and save the subscription on the server.
export async function enablePush() {
    // Request permission first; on iPhone, this must happen immediately after the button click.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
        throw new Error(
            permission === "denied"
                ? "Notifications are blocked. Allow them for this site in your browser settings, then try again."
                : "Permission wasn't given."
        );
    }

    const cfg = await getPushConfig();
    if (!cfg?.enabled || !cfg.publicKey) {
        throw new Error("Phone notifications aren't set up on the server yet.");
    }

    await registerSW();
    const reg = await navigator.serviceWorker.ready;
    const key = toKey(cfg.publicKey);

    let sub = await reg.pushManager.getSubscription();
    if (sub && !sameKey(sub.options?.applicationServerKey, key)) {
        await sub.unsubscribe(); // The server's key has changed; create a new subscription.
        sub = null;
    }
    sub ??= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: key
    });

    await subscribePush(sub.toJSON());
    window.dispatchEvent(new Event("es:push-changed"));
}

// Silently on app open: if permission was already granted, re-associate this device with the current user
export async function syncPush() {
    try {
        if (!pushSupported() || Notification.permission !== "granted") return;
        const sub = await currentSubscription();
        if (sub) await subscribePush(sub.toJSON());
    } catch {
        /* Retry on the next attempt. */
    }
}

// When user disables manually: unsubscribe from both browser and server
export async function disablePush() {
    const sub = await currentSubscription();
    if (sub) {
        await unsubscribePush(sub.endpoint).catch(() => {});
        await sub.unsubscribe().catch(() => {});
    }
    window.dispatchEvent(new Event("es:push-changed"));
}

// On logout: detach this device from server only, so another user signing in on the same phone won't get the previous user's notifications
export async function detachDevice() {
    try {
        const sub = await currentSubscription();
        if (sub) await unsubscribePush(sub.endpoint);
    } catch {
        /* do not block logout */
    }
}
