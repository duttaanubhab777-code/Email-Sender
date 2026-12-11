/* Email Sender — service worker
   1) PWA: installable as an app + clean offline fallback page + static asset caching for fast loads
   2) Push: logo + what happened + why it arrived in the phone notification bar

   Safe cache rules:
   - API (cross-origin / non-GET) is never cached
   - Pages (index.html) are always network-first, so stale versions never get stuck
   - Only hashed /assets/* and icons/fonts are cached */

const VERSION = "v3";
const STATIC_CACHE = `es-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [
    OFFLINE_URL,
    "/manifest.webmanifest",
    "/icon-192.png",
    "/icon-512.png",
    "/favicon.png",
    "/favicon.svg",
    "/notif-icon.png",
    "/notif-badge.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        (async () => {
            const cache = await caches.open(STATIC_CACHE);
            // A missing file must not prevent service worker installation.
            await Promise.all(PRECACHE.map(u => cache.add(u).catch(() => {})));
            await self.skipWaiting();
        })()
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys.filter(k => k.startsWith("es-static-") && k !== STATIC_CACHE).map(k => caches.delete(k))
            );
            if (self.registration.navigationPreload) {
                await self.registration.navigationPreload.enable().catch(() => {});
            }
            await self.clients.claim();
        })()
    );
});

self.addEventListener("message", event => {
    if (event.data?.type === "es:skip-waiting") self.skipWaiting();
});

// ---------- fetch ----------
const isStaticAsset = url =>
    url.pathname.startsWith("/assets/") ||
    /\.(?:png|svg|jpg|jpeg|webp|ico|woff2?|ttf)$/i.test(url.pathname);

self.addEventListener("fetch", event => {
    const req = event.request;
    if (req.method !== "GET") return;

    const url = new URL(req.url);
    if (url.origin !== self.location.origin) return; // Requests to APIs on other origins are never intercepted.
    if (req.headers.has("range")) return;
    if (url.pathname.startsWith("/api/")) return; // API requests always go directly to the network.

    // Page navigation: network-first; fall back to offline.html when offline
    if (req.mode === "navigate") {
        event.respondWith(
            (async () => {
                try {
                    const preload = await event.preloadResponse;
                    return preload || (await fetch(req));
                } catch {
                    const cache = await caches.open(STATIC_CACHE);
                    return (
                        (await cache.match(OFFLINE_URL)) ||
                        new Response("You're offline.", {
                            status: 503,
                            headers: { "Content-Type": "text/plain; charset=utf-8" }
                        })
                    );
                }
            })()
        );
        return;
    }

    // Static assets: serve from cache immediately, refresh in background (stale-while-revalidate)
    if (isStaticAsset(url)) {
        event.respondWith(
            (async () => {
                const cache = await caches.open(STATIC_CACHE);
                const hit = await cache.match(req);
                const fresh = fetch(req)
                    .then(res => {
                        if (res && res.ok && res.type === "basic") cache.put(req, res.clone());
                        return res;
                    })
                    .catch(() => null);
                if (hit) {
                    event.waitUntil(fresh);
                    return hit;
                }
                return (await fresh) || Response.error();
            })()
        );
    }
});

// ---------- push ----------
const setBadge = async count => {
    try {
        const n = Number(count);
        if (!Number.isFinite(n) || !self.navigator?.setAppBadge) return;
        if (n > 0) await self.navigator.setAppBadge(n);
        else await self.navigator.clearAppBadge();
    } catch {
        /* Ignore if badge API is unsupported */
    }
};

async function handlePush(d) {
    const wins = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
    });

    // Notify open app — updates bell/badge/popup immediately
    wins.forEach(w => w.postMessage({ type: "es:push", payload: d }));

    // Previously suppressed notifications when the app was in the foreground — so clicking "Send test" showed nothing
    // (test is always triggered while the app is open). Now always shown in the notification bar.
    await self.registration.showNotification(d.title || "Email Sender", {
        body: d.body || "",
        icon: "/notif-icon.png", // Large logo (left side of notification)
        badge: "/notif-badge.png", // Small white status bar icon
        tag: d.tag || (d.id ? `es-${d.id}` : undefined),
        timestamp: d.ts || Date.now(),
        // Admin notices persist until dismissed by the user + stronger vibration
        requireInteraction: !!d.alert,
        vibrate: d.alert ? [250, 100, 250, 100, 450] : [120],
        data: { url: d.url || "/notifications", id: d.id || null, alert: !!d.alert }
    });
    await setBadge(d.badge);
}

self.addEventListener("push", event => {
    let d = {};
    try {
        d = event.data ? event.data.json() : {};
    } catch {
        d = { title: "Email Sender", body: event.data ? event.data.text() : "" };
    }
    event.waitUntil(handlePush(d));
});

self.addEventListener("notificationclick", event => {
    event.notification.close();
    const url = new URL(
        event.notification.data?.url || "/notifications",
        self.location.origin
    );

    event.waitUntil(
        (async () => {
            const wins = await self.clients.matchAll({
                type: "window",
                includeUncontrolled: true
            });
            const win = wins.find(w => w.url.startsWith(self.location.origin));
            if (win) {
                await win.focus();
                // Navigate to the target page via React Router without reloading
                win.postMessage({
                    type: "es:navigate",
                    url: url.pathname + url.search
                });
                return;
            }
            await self.clients.openWindow(url.href);
        })()
    );
});
