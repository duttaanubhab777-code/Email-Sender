// =====================================================================
// Email Sender — Lightweight OTP Theme Client (Single Source of Truth: vercel-themes)
// The 24 main HTML templates now live on the dedicated vercel-themes server (/api/render-otp).
// Only lightweight metadata + a safe minimal HTML fallback for offline use are kept here.
// =====================================================================

const esc = v =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

export const THEMES = [
    { id: "modern", label: "Modern SaaS", tag: "SaaS & Startups", desc: "Upgraded hero gradient, verification pill & floating digit tiles", icon: "sparkles", tone: "brand", keywords: "saas startup app web modern default" },
    { id: "minimal", label: "Minimal Clean", tag: "Productivity & Docs", desc: "Crisp Swiss paper layout, hairline rules & calm typography", icon: "layers", tone: "green", keywords: "clean simple minimal portfolio notes productivity" },
    { id: "corporate", label: "Corporate Executive", tag: "Enterprise & B2B", desc: "Executive navy crest, formal audit header & ruled vault box", icon: "shield", tone: "brand", keywords: "business enterprise b2b company office corporate" },
    { id: "dark", label: "Dark Obsidian", tag: "Developer & Night", desc: "Deep obsidian slate, luminous accent bar & glowing digit tiles", icon: "moon", tone: "orange", keywords: "dark mode night slate obsidian developer" },
    { id: "tech", label: "Tech & Software", tag: "Software & Cloud", desc: "Blueprint header, API status strip & precision code matrix", icon: "cpu", tone: "brand", keywords: "technology software cloud api devops saas engineering" },
    { id: "chat", label: "Real-Time Chat", tag: "Chat & Messaging", desc: "Live chat bubbles, online status dot & instant DM feel", icon: "send", tone: "green", keywords: "realtime real time chat messaging social dm messenger" },
    { id: "banking", label: "Banking & FinTech", tag: "Finance & Wallets", desc: "Navy-gold security vault, anti-phishing shield & audit bar", icon: "lock", tone: "brand", keywords: "bank banking fintech finance wallet payment upi money" },
    { id: "ecommerce", label: "E-Commerce Store", tag: "Shops & Retail", desc: "Storefront ribbon, order-receipt perforated card & CTA pill", icon: "award", tone: "orange", keywords: "ecommerce e-commerce shop store marketplace retail checkout" },
    { id: "education", label: "Education & Campus", tag: "EdTech & Schools", desc: "Academic crest header, notebook card & student-friendly layout", icon: "fileText", tone: "green", keywords: "education school college university edtech course student lms" },
    { id: "research", label: "Research & Science", tag: "Labs & Journals", desc: "Scientific monograph rules, numbered figure box & serif/mono", icon: "database", tone: "brand", keywords: "research science lab paper journal academic data ai ml" },
    { id: "healthcare", label: "Healthcare & Clinic", tag: "Medical & Wellness", desc: "Calm clinical teal header, patient-trust badge & clear code", icon: "activity", tone: "green", keywords: "health healthcare clinic hospital doctor medical telemed pharma" },
    { id: "gaming", label: "Gaming & Esports", tag: "Games & Streams", desc: "HUD energy frame, rank crest & high-voltage cyber digits", icon: "flame", tone: "orange", keywords: "game gaming esports clan stream discord twitch" },
    { id: "crypto", label: "Crypto & Web3", tag: "Web3 & Exchanges", desc: "Emerald-noir ledger bar, hex verification cells & hash feel", icon: "key", tone: "green", keywords: "crypto web3 blockchain defi nft exchange wallet" },
    { id: "food", label: "Food & Delivery", tag: "Restaurants & Food", desc: "Warm artisan menu card, kitchen-ticket strip & appetizing hues", icon: "sun", tone: "orange", keywords: "food delivery restaurant cafe kitchen grocery menu" },
    { id: "realestate", label: "Real Estate & Luxury", tag: "Property & Hotels", desc: "Champagne-gold luxury frame, warm ivory & concierge typography", icon: "home", tone: "orange", keywords: "real estate property hotel resort luxury concierge travel" },
    { id: "legal", label: "Legal & Gov Portal", tag: "Law & Compliance", desc: "Official parchment seal, dossier reference bar & formal rules", icon: "shieldCheck", tone: "brand", keywords: "legal law firm government gov portal compliance official" },
    { id: "terminal", label: "Terminal Hacker", tag: "CLI & DevTools", desc: "macOS console window, $ verify.sh prompt & phosphor green", icon: "terminal", tone: "green", keywords: "hacker cli console linux bash ssh devtools code" },
    { id: "editorial", label: "Editorial News", tag: "News, Media & Blogs", desc: "Classic serif broadsheet letter, double border & ink rules", icon: "fileText", tone: "brand", keywords: "news newspaper media blog magazine newsletter editorial press" },
    { id: "aurora", label: "Aurora AI", tag: "AI & Creative Apps", desc: "Violet-to-cyan gradient sky, circular digit bubbles & pill CTA", icon: "globe", tone: "brand", keywords: "ai bot creative gradient aurora glass" },
    { id: "sunset", label: "Sunset Social", tag: "Creators & Lifestyle", desc: "Warm coral-violet curved wave header & bold gradient code pill", icon: "sun", tone: "orange", keywords: "creator influencer social lifestyle warm sunset" },
    { id: "neon", label: "Neon Cyber", tag: "Cyber & Nightlife", desc: "Pitch-black card, glowing neon border & laser-lit digit boxes", icon: "bolt", tone: "green", keywords: "neon cyber synthwave cyberpunk glow dark" },
    { id: "ticket", label: "Ticket Pass", tag: "Events & Travel", desc: "Two-column boarding-pass stub with dashed tear perforation", icon: "award", tone: "orange", keywords: "ticket event concert flight travel booking pass" },
    { id: "soft", label: "Soft Pastel", tag: "Community & Calm", desc: "Dreamy pastel header & rotating multi-colour rounded digit tiles", icon: "mail", tone: "green", keywords: "soft pastel community friendly wellness kids" },
    { id: "brutal", label: "Brutal Bold", tag: "Design & Indie", desc: "Neo-brutalist thick black borders, hard offset shadow & yellow", icon: "grid", tone: "orange", keywords: "brutal neo brutalism indie design studio bold pop" }
];

export const THEME_IDS = THEMES.map(t => t.id);
export const isTheme = id => THEME_IDS.includes(id);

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

// Minimal safe HTML fallback (when THEME_SERVICE_URL is missing or server is temporarily down)
export function renderThemeHtml(_themeId, ctx = {}) {
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(ctx.accent || "").trim())
        ? String(ctx.accent).trim()
        : "#1a6dff";
    const company = esc(ctx.company || "Email Sender");
    const headline = esc(ctx.headline || "Verification Code");
    const body = esc(ctx.body || "Use the one-time verification code below.");
    const otp = esc(ctx.otp || "");
    const mins = esc(ctx.mins || 5);
    const codeLabel = esc(ctx.codeLabel || "Verification Code");
    const note = ctx.note ? `<p style="margin:10px 0 0;font-size:12px;color:#64748b;">${esc(ctx.note)}</p>` : "";
    const cta =
        ctx.cta && /^https?:\/\//i.test(String(ctx.website || ""))
            ? `<p style="margin:18px 0 0;"><a href="${esc(ctx.website)}" style="display:inline-block;padding:10px 18px;background:${accent};color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;font-size:14px;">${esc(ctx.cta)}</a></p>`
            : "";

    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${esc(ctx.subject || headline)}</title></head><body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;"><tr><td style="background:${accent};padding:20px 24px;color:#ffffff;font-weight:800;font-size:18px;">${company}</td></tr><tr><td style="padding:24px;color:#0f172a;"><h2 style="margin:0 0 10px;font-size:20px;">${headline}</h2><p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#475569;">${body}</p><div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:16px;text-align:center;"><div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;margin-bottom:6px;">${codeLabel}</div><div style="font-size:30px;font-weight:800;letter-spacing:0.2em;color:#0f172a;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">${otp}</div><div style="font-size:12px;color:#64748b;margin-top:8px;">Expires in ${mins} minutes</div></div>${cta}<p style="margin:18px 0 0;font-size:12px;color:#9a3412;background:#fff7ed;border:1px solid #fed7aa;padding:10px 12px;border-radius:8px;"><b>Security notice:</b> Never share this code with anyone.</p>${note}</td></tr></table></body></html>`;
}

// Primary remote renderer — fetches full-design HTML from the dedicated vercel-themes server
export async function renderThemeHtmlRemote(
    themeId,
    ctx = {},
    { baseUrl = getEnvThemeServiceUrl(), fetchImpl = (...args) => fetch(...args), timeoutMs = 4000, strict = false } = {}
) {
    const cleanBase = String(baseUrl || "").trim().replace(/\/+$/, "");
    if (!cleanBase) return strict ? "" : renderThemeHtml(themeId, ctx);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetchImpl(`${cleanBase}/api/render-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ theme: themeId, ctx }),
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
    // In strict mode, return empty instead of generic fallback — prevents UI from showing the wrong (generic blue) design
    return strict ? "" : renderThemeHtml(themeId, ctx);
}
