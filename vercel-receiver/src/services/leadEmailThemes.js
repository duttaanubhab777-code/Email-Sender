// =====================================================================
// Email Sender — Lightweight Lead/Contact Theme Client (Single Source of Truth: vercel-themes)
// The 25 full HTML templates are hosted by the dedicated vercel-themes service (/api/render-lead).
// This file contains only lightweight metadata and a safe minimal HTML fallback for network outages.
// =====================================================================

const esc = v =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

export const LEAD_THEMES = [
    { id: "classic", label: "Email Sender Classic", tag: "Default Signature", desc: "Signature deep-navy card with blue-to-orange gradient header", icon: "mail", tone: "brand", isDark: true, keywords: "default classic signature email sender navy orange blue" },
    { id: "modern", label: "Modern SaaS", tag: "SaaS & Startups", desc: "Vibrant hero gradient, rounded metadata card & pill reply CTA", icon: "sparkles", tone: "brand", isDark: false, keywords: "saas startup app web modern gradient" },
    { id: "minimal", label: "Minimal Clean", tag: "Productivity & Docs", desc: "Crisp Swiss paper layout, hairline rules & left accent message", icon: "layers", tone: "green", isDark: false, keywords: "clean simple minimal portfolio notes productivity" },
    { id: "corporate", label: "Corporate Executive", tag: "Enterprise & B2B", desc: "Executive navy crest, gold trim & structured inquiry table", icon: "shield", tone: "brand", isDark: false, keywords: "business enterprise b2b company office corporate" },
    { id: "dark", label: "Dark Obsidian", tag: "Developer & Night", desc: "Deep obsidian slate, luminous accent bar & high-contrast card", icon: "moon", tone: "orange", isDark: true, keywords: "dark mode night slate obsidian developer" },
    { id: "tech", label: "Tech & Software", tag: "Software & Cloud", desc: "IDE tab header, JSON inquiry payload & cyan developer accents", icon: "cpu", tone: "brand", isDark: true, keywords: "technology software cloud api devops engineering json" },
    { id: "chat", label: "Real-Time Chat", tag: "Chat & Messaging", desc: "Live messaging thread bubbles, online dot & delivered ticks", icon: "send", tone: "green", isDark: false, keywords: "realtime real time chat messaging social dm messenger" },
    { id: "banking", label: "Banking & FinTech", tag: "Finance & Wallets", desc: "Navy-gold security header, verified source strip & audit slip", icon: "lock", tone: "brand", isDark: false, keywords: "bank banking fintech finance wallet payment" },
    { id: "ecommerce", label: "E-Commerce Store", tag: "Shops & Retail", desc: "Thermal store receipt layout, dashed dividers & barcode strip", icon: "award", tone: "orange", isDark: false, keywords: "ecommerce shop store marketplace retail receipt" },
    { id: "education", label: "Education & Campus", tag: "EdTech & Schools", desc: "Ruled notebook margin, warm serif heading & chalkboard note", icon: "fileText", tone: "green", isDark: false, keywords: "education school college university edtech campus student" },
    { id: "research", label: "Research & Science", tag: "Labs & Journals", desc: "Academic monograph header, TABLE 1 metadata & serif abstract", icon: "database", tone: "brand", isDark: false, keywords: "research science lab paper journal academic data" },
    { id: "healthcare", label: "Healthcare & Clinic", tag: "Medical & Wellness", desc: "Calm clinical teal accent bar, patient-care badge & clean card", icon: "activity", tone: "green", isDark: false, keywords: "health healthcare clinic hospital doctor medical wellness" },
    { id: "gaming", label: "Gaming & Esports", tag: "Games & Streams", desc: "HUD energy frame, neon-rose trim & armored message panel", icon: "flame", tone: "orange", isDark: true, keywords: "game gaming esports clan stream discord twitch" },
    { id: "crypto", label: "Crypto & Web3", tag: "Web3 & Exchanges", desc: "Emerald-noir ledger bar, mainnet block header & mono metadata", icon: "key", tone: "green", isDark: true, keywords: "crypto web3 blockchain defi nft exchange wallet" },
    { id: "food", label: "Food & Delivery", tag: "Restaurants & Food", desc: "Warm artisan café menu frame, dashed ticket & spice hues", icon: "sun", tone: "orange", isDark: false, keywords: "food delivery restaurant cafe kitchen menu" },
    { id: "realestate", label: "Real Estate & Luxury", tag: "Property & Hotels", desc: "Engraved obsidian & champagne-gold concierge inquiry card", icon: "home", tone: "orange", isDark: true, keywords: "real estate property hotel resort luxury concierge" },
    { id: "legal", label: "Legal & Gov Portal", tag: "Law & Compliance", desc: "Official dossier frame, red-ink stamp & numbered sections", icon: "shieldCheck", tone: "brand", isDark: false, keywords: "legal law firm government gov portal compliance" },
    { id: "terminal", label: "Terminal Hacker", tag: "CLI & DevTools", desc: "macOS console window, $ inbox.sh prompt & phosphor green text", icon: "terminal", tone: "green", isDark: true, keywords: "hacker cli console linux bash ssh devtools code" },
    { id: "editorial", label: "Editorial News", tag: "News, Media & Blogs", desc: "Classic cream broadsheet letter, double border & italic serif", icon: "fileText", tone: "brand", isDark: false, keywords: "news newspaper media blog magazine editorial press" },
    { id: "aurora", label: "Aurora AI", tag: "AI & Creative Apps", desc: "Violet-to-cyan aurora sky header, soft lavender card & pill CTA", icon: "globe", tone: "brand", isDark: true, keywords: "ai bot creative gradient aurora glass" },
    { id: "sunset", label: "Sunset Social", tag: "Creators & Lifestyle", desc: "Warm coral-violet curved wave header & vibrant gradient CTA", icon: "sun", tone: "orange", isDark: false, keywords: "creator influencer social lifestyle warm sunset" },
    { id: "neon", label: "Neon Cyber", tag: "Cyber & Nightlife", desc: "Pitch-black card, glowing electric border & monospace layout", icon: "bolt", tone: "green", isDark: true, keywords: "neon cyber synthwave cyberpunk glow dark" },
    { id: "ticket", label: "Ticket Pass", tag: "Events & Travel", desc: "Boarding-pass style header stub with dashed tear perforation", icon: "award", tone: "orange", isDark: false, keywords: "ticket event concert flight travel booking pass" },
    { id: "soft", label: "Soft Pastel", tag: "Community & Calm", desc: "Dreamy pastel gradient header, rounded pills & friendly tone", icon: "mail", tone: "green", isDark: false, keywords: "soft pastel community friendly wellness calm" },
    { id: "brutal", label: "Brutal Bold", tag: "Design & Indie", desc: "Neo-brutalist thick black borders, hard offset shadow & yellow", icon: "grid", tone: "orange", isDark: false, keywords: "brutal neo brutalism indie design studio bold pop" }
];

export const LEAD_THEME_IDS = LEAD_THEMES.map(t => t.id);
export const isLeadTheme = id => LEAD_THEME_IDS.includes(id);
export const getLeadThemeMeta = id => LEAD_THEMES.find(t => t.id === id) || LEAD_THEMES[0];

const getEnvThemeServiceUrl = () => {
    try {
        if (typeof process !== "undefined" && process.env?.THEME_SERVICE_URL) {
            return String(process.env.THEME_SERVICE_URL).trim().replace(/\/+$/, "");
        }
    } catch {
        /* browser */
    }
    return "";
};

// Minimal safe HTML fallback when THEME_SERVICE_URL is missing or the theme server is temporarily unavailable.
export function renderLeadThemeHtml(_themeId, opts = {}) {
    const senderName = esc(opts.senderName || "Website Visitor");
    const senderEmail = esc(opts.senderEmail || "");
    const subject = esc(opts.subject || "New Contact Submission");
    const message = esc(opts.message || "").replace(/\n/g, "<br>");
    const sourceUrl = esc(opts.sourceUrl || "Not recorded");

    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${subject}</title></head><body style="margin:0;padding:24px 12px;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;"><tr><td style="background:#2563eb;padding:20px 24px;color:#ffffff;font-weight:800;font-size:18px;">New Message — Email Sender</td></tr><tr><td style="padding:24px;color:#0f172a;font-size:14px;line-height:1.6;"><p style="margin:0 0 6px;"><b>From:</b> ${senderName} (${senderEmail})</p><p style="margin:0 0 14px;"><b>Subject:</b> ${subject}</p><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;">${message}</div><p style="margin:14px 0 0;font-size:12px;color:#64748b;">Source: ${sourceUrl}</p></td></tr></table></body></html>`;
}

// Remote renderer — retrieves the fully designed HTML from the dedicated vercel-themes service.
export async function renderLeadThemeHtmlRemote(
    themeId,
    opts = {},
    { baseUrl = getEnvThemeServiceUrl(), fetchImpl = (...args) => fetch(...args), timeoutMs = 4000 } = {}
) {
    const cleanBase = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!cleanBase) return renderLeadThemeHtml(themeId, opts);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetchImpl(`${cleanBase}/api/render-lead`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ theme: themeId, opts }),
            signal: controller.signal
        });
        if (res.ok) {
            const json = await res.json().catch(() => null);
            const html = json?.data?.html;
            if (typeof html === "string" && html.length > 50) return html;
        }
    } catch {
        /* fallback below */
    } finally {
        clearTimeout(timer);
    }
    return renderLeadThemeHtml(themeId, opts);
}
