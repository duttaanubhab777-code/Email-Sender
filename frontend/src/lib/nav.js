// =====================================================
// The single source of truth for navigation: the sidebar, mobile More sheet, and command palette
// all read from this list, keeping every navigation option consistent.
// tone = menu color (brand blue, orange, green, or danger red)
// keys = press "g" followed by this key (for example, g d = Dashboard)
// =====================================================

export const NAV = [
    {
        id: "dashboard",
        to: "/users/dashboard",
        label: "Dashboard",
        icon: "home",
        tone: "brand",
        group: "Workspace",
        hint: "Activity, quota and latest emails",
        words: "home overview stats activity quota chart emails latest",
        keys: "d"
    },
    {
        id: "notifications",
        to: "/notifications",
        label: "Notifications",
        icon: "bell",
        tone: "danger",
        group: "Workspace",
        hint: "Everything that happened",
        words: "alerts inbox unread messages updates",
        keys: "n",
        notif: true
    },
    {
        id: "keys",
        to: "/apiKeys/all",
        label: "API keys",
        icon: "key",
        tone: "orange",
        group: "Workspace",
        hint: "Create, copy and manage keys",
        words: "token secret create new key access endpoint",
        keys: "k"
    },
    {
        id: "send",
        to: "/mail/send",
        label: "Send & embed",
        icon: "send",
        tone: "brand",
        group: "Workspace",
        hint: "Contact form code and test sending",
        words: "contact form html embed code snippet send email test fetch",
        keys: "s"
    },
    {
        id: "otp-studio",
        to: "/otp-studio",
        label: "OTP Studio",
        icon: "sparkles",
        tone: "green",
        group: "Workspace",
        hint: "Co-branded OTP API, templates & code",
        words: "otp verify code template brand logo sync api key vercel",
        keys: "v"
    },
    {
        id: "account",
        to: "/users/current-user",
        label: "Account",
        icon: "user",
        tone: "brand",
        group: "Workspace",
        hint: "Profile, avatar and password",
        words: "profile avatar photo password username settings me",
        keys: "a"
    },
    {
        id: "a-overview",
        to: "/admin/stats",
        label: "Overview",
        icon: "grid",
        tone: "brand",
        group: "Administration",
        hint: "Platform-wide numbers",
        words: "admin stats totals dashboard platform",
        keys: "o",
        admin: true
    },
    {
        id: "a-email-analytics",
        to: "/admin/email-analytics",
        label: "Email analytics",
        icon: "barChart",
        tone: "green",
        group: "Administration",
        hint: "All-time sends, OTP Studio daily avg & graphs",
        words: "admin email analytics graph chart otp studio average sends daily monthly",
        keys: "e",
        admin: true
    },
    {
        id: "a-users",
        to: "/admin/users",
        label: "Users",
        icon: "users",
        tone: "orange",
        group: "Administration",
        hint: "Block, delete and review users",
        words: "admin people accounts block delete ban members",
        keys: "u",
        admin: true
    },
    {
        id: "a-directory",
        to: "/admin/directory",
        label: "Keys & logins",
        icon: "database",
        tone: "brand",
        group: "Administration",
        hint: "Key ownership, logins and sent emails",
        words: "admin directory api keys login history ip emails sent",
        keys: "l",
        admin: true
    },
    {
        id: "a-broadcast",
        to: "/admin/broadcast",
        label: "Broadcast",
        icon: "megaphone",
        tone: "orange",
        group: "Administration",
        hint: "Send a notice to everyone",
        words: "admin announce notice alert push popup message",
        keys: "b",
        admin: true
    },
    {
        id: "a-create",
        to: "/admin/create-admin",
        label: "Create admin",
        icon: "userPlus",
        tone: "green",
        group: "Administration",
        hint: "Add a new administrator",
        words: "admin new add promote super role",
        keys: "c",
        admin: true
    },
    {
        id: "a-approvals",
        to: "/approvals",
        label: "Approvals",
        icon: "shieldCheck",
        tone: "green",
        group: "Administration",
        hint: "Requests waiting for a decision",
        words: "admin approve reject pending permission request",
        keys: "p",
        admin: true,
        badge: true
    },
    {
        id: "a-kill",
        to: "/kill-switch",
        label: "Kill switch",
        icon: "power",
        tone: "danger",
        group: "Administration",
        hint: "Emergency stop for the whole site",
        words: "admin emergency shutdown wipe reset stop danger",
        keys: "x",
        admin: true,
        kill: true
    }
];

export const TITLES = Object.fromEntries(NAV.map(n => [n.to, n.label]));
TITLES["/admin/stats"] = "Admin overview";

export const isAdminPath = p =>
    p.startsWith("/admin") ||
    p.startsWith("/approvals") ||
    p.startsWith("/kill-switch");

// ---------- Lightweight fuzzy search ----------
// Every token must match at least one field; earlier and more exact matches receive higher scores.
function scoreOne(token, item) {
    const label = item.label.toLowerCase();
    const words = (item.words || "").toLowerCase();
    const hint = (item.hint || "").toLowerCase();
    if (label === token) return 120;
    if (label.startsWith(token)) return 100;
    if (label.split(/[\s&]+/).some(w => w.startsWith(token))) return 85;
    if (label.includes(token)) return 65;
    if (words.split(" ").some(w => w.startsWith(token))) return 50;
    if (words.includes(token)) return 38;
    if (hint.includes(token)) return 30;
    // subsequence: "apk" -> "API keys"
    let i = 0;
    for (const ch of label) if (ch === token[i]) i++;
    if (i === token.length && token.length >= 2) return 18;
    return 0;
}

export function searchItems(items, query) {
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return items;
    return items
        .map(item => {
            let total = 0;
            for (const t of tokens) {
                const s = scoreOne(t, item);
                if (!s) return null;
                total += s;
            }
            return { item, total };
        })
        .filter(Boolean)
        .sort((a, b) => b.total - a.total)
        .map(r => r.item);
}

// ---------- Recently visited pages (this device only) ----------
const RECENT_KEY = "es-recent-pages";

export function getRecent() {
    try {
        const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
        return Array.isArray(v) ? v : [];
    } catch {
        return [];
    }
}

export function pushRecent(pathname) {
    const hit = NAV.find(n => n.to === pathname);
    if (!hit) return;
    try {
        const next = [hit.id, ...getRecent().filter(x => x !== hit.id)].slice(
            0,
            5
        );
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
        /* Ignore storage errors. */
    }
}
