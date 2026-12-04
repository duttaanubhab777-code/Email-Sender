// =====================================================================
// Email Sender — OTP email themes (24 unique industry & style designs)
//
// Pure ES module: no Node or browser APIs, so the SAME file is used by
//   • backend/src/services/emailThemes.js      (sends the real email)
//   • vercel-otp/src/emailThemes.js            (Vercel OTP endpoint)
//   • frontend/src/lib/emailThemes.js          (Template Studio live preview)
// Keep the three copies identical.
//
// Email clients only understand a small CSS subset, so every theme uses
// table layout + inline styles, with a solid colour fallback next to each
// gradient. Each theme has its own distinct layout (not just a recolour).
// =====================================================================

const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace`;
const SERIF = `Georgia,'Times New Roman',Times,serif`;

const e = v =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

// ---- colour helpers (accent colour is user-chosen, so derive the rest) ----
const rgb = h => {
    const n = parseInt(String(h).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hex = (r, g, b) =>
    "#" +
    [r, g, b]
        .map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0"))
        .join("");
export const tint = (h, a) => {
    const [r, g, b] = rgb(h);
    return hex(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a);
};
export const shade = (h, a) => {
    const [r, g, b] = rgb(h);
    return hex(r * (1 - a), g * (1 - a), b * (1 - a));
};

// ---------------------------------------------------------------------
// Theme catalogue (24 themes — clear names, audience tags & search keywords)
// ---------------------------------------------------------------------
export const THEMES = [
    // --- Upgraded Classics (keep original IDs for backwards compatibility) ---
    { id: "modern", label: "Modern SaaS", tag: "SaaS & Startups", desc: "Upgraded hero gradient, verification pill & floating digit tiles", icon: "sparkles", tone: "brand", keywords: "saas startup app web modern default" },
    { id: "minimal", label: "Minimal Clean", tag: "Productivity & Docs", desc: "Crisp Swiss paper layout, hairline rules & calm typography", icon: "layers", tone: "green", keywords: "clean simple minimal portfolio notes productivity" },
    { id: "corporate", label: "Corporate Executive", tag: "Enterprise & B2B", desc: "Executive navy crest, formal audit header & ruled vault box", icon: "shield", tone: "brand", keywords: "business enterprise b2b company office corporate" },
    { id: "dark", label: "Dark Obsidian", tag: "Developer & Night", desc: "Deep obsidian slate, luminous accent bar & glowing digit tiles", icon: "moon", tone: "orange", keywords: "dark mode night slate obsidian developer" },

    // --- Industry-Specific Themes (Market Categories) ---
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

    // --- Creative & Style-Driven Themes (with clear audience tags) ---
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

// ---------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------
const img = (src, alt, s, css = "") =>
    `<img src="${e(src)}" alt="${e(alt)}" width="${s}" height="${s}" style="display:block;width:${s}px;height:${s}px;object-fit:cover;border:0;outline:none;${css}">`;

const joinBadge = (c, s, bd) =>
    `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="${s}" height="${s}" align="center" valign="middle" bgcolor="#1a6dff" style="width:${s}px;height:${s}px;border-radius:${s / 2}px;background:#1a6dff;background-image:linear-gradient(135deg,#1a6dff 0%,#19b4ff 55%,#ff7a1a 100%);border:${bd};overflow:hidden;"><img src="${e(c.join)}" alt="&amp;" width="${s}" height="${s}" style="display:block;width:${s}px;height:${s}px;border:0;border-radius:${s / 2}px;color:#ffffff;font-size:${Math.round(s / 2)}px;font-weight:800;text-align:center;"></td></tr></table>`;

const logos = (c, o = {}) => {
    const { s = 44, r = "12px", bd = "2px solid rgba(255,255,255,0.85)", js = 36, jbd = "2px solid #ffffff", gap = 10, align = "center", bg = "#ffffff" } = o;
    const imgCss = `border-radius:${r};background:${bg};border:${bd};`;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0"${align === "left" ? "" : ' align="center"'} style="margin:0 ${align === "left" ? "0" : "auto"};"><tr>
<td valign="middle">${img(c.logo, c.company, s, imgCss)}</td>
<td valign="middle" style="padding:0 ${gap}px;">${joinBadge(c, js, jbd)}</td>
<td valign="middle">${img(c.senderLogo, "Email Sender", s, imgCss)}</td>
</tr></table>`;
};

const sz = (n, k = 1) => {
    const base = n >= 8 ? { w: 32, h: 44, fs: 22, gap: 4 } : n >= 6 ? { w: 44, h: 54, fs: 28, gap: 6 } : { w: 54, h: 64, fs: 32, gap: 8 };
    return { w: Math.round(base.w * k), h: Math.round(base.h * k), fs: Math.round(base.fs * k), gap: base.gap };
};

const digitCells = (c, o = {}) => {
    const d = sz(c.otp.length, o.k || 1);
    const { bg = "#ffffff", color = "#111111", border = "1px solid #dddddd", radius = "10px", font = MONO, extra = "", colors = null, align = "center" } = o;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0"${align === "left" ? "" : ' align="center"'} style="margin:0 ${align === "left" ? "0" : "auto"};"><tr>${[...c.otp]
        .map((ch, i) => {
            const b = colors ? colors[i % colors.length] : bg;
            return `${i ? `<td style="width:${d.gap}px;font-size:0;line-height:0;">&nbsp;</td>` : ""}<td align="center" valign="middle" bgcolor="${b}" width="${d.w}" height="${d.h}" style="width:${d.w}px;height:${d.h}px;background:${b};border:${border};border-radius:${radius};font-family:${font};font-size:${d.fs}px;line-height:${d.h}px;font-weight:800;color:${color};${extra}">${e(ch)}</td>`;
        })
        .join("")}</tr></table>`;
};

const plainCode = (c, o = {}) => {
    const n = c.otp.length;
    const fs = o.fs || (n >= 8 ? 30 : n >= 6 ? 40 : 46);
    const ls = o.ls || "0.22em";
    return `<div style="font-family:${o.font || MONO};font-size:${fs}px;line-height:1.2;font-weight:${o.weight || 800};letter-spacing:${ls};color:${o.color};text-align:${o.align || "center"};${o.align === "left" ? "" : `padding-left:${ls};`}${o.extra || ""}">${e(c.otp)}</div>`;
};

const warn = (c, o = {}) => {
    const { bg, border, ink, radius = "12px", font = SANS, pad = "12px 14px", fs = 12.5, lead = "Security notice:" } = o;
    return `<div style="background:${bg};border:${border};border-radius:${radius};padding:${pad};font-family:${font};font-size:${fs}px;line-height:1.55;color:${ink};text-align:left;"><strong>${e(lead)}</strong> Never share this code with anyone. Neither <strong>${e(c.company)}</strong> nor <strong>Email Sender</strong> will ever ask you for it.${c.note ? `<span style="display:block;margin-top:6px;">${e(c.note)}</span>` : ""}</div>`;
};

const footer = (c, o = {}) => {
    const { ink, strong = ink, link, align = "center", font = SANS, fs = 12 } = o;
    return `<div style="font-family:${font};font-size:${fs}px;line-height:1.6;color:${ink};text-align:${align};">
<div>Delivered securely by <strong style="color:${strong};">Email Sender</strong> on behalf of <a href="${e(c.website)}" style="color:${link};text-decoration:none;font-weight:700;">${e(c.company)}</a> (${e(c.domain)})</div>
${c.support ? `<div style="margin-top:4px;">Need help? <a href="mailto:${e(c.support)}" style="color:${link};text-decoration:none;">${e(c.support)}</a></div>` : ""}
<div style="margin-top:6px;opacity:0.75;">Automated security email &middot; please do not reply.</div>
</div>`;
};

const validFor = c => `Valid for <strong>${e(c.mins)} minute${c.mins === 1 ? "" : "s"}</strong> &middot; single use`;

const button = (c, o = {}) => {
    if (!c.cta) return "";
    const { bg, ink = "#ffffff", radius = "12px", border = "0", pad = "12px 24px", fs = 14, font = SANS, upper = false, weight = 700, extra = "", bgImage = "", td = "" } = o;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="${o.align || "center"}" style="margin:${o.margin || "0 auto"};"><tr><td align="center" bgcolor="${bg}" style="background:${bg};${bgImage ? `background-image:${bgImage};` : ""}border-radius:${radius};border:${border};${td}"><a href="${e(c.website)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:${pad};font-family:${font};font-size:${fs}px;font-weight:${weight};color:${ink};text-decoration:none;border-radius:${radius};${upper ? "text-transform:uppercase;letter-spacing:0.08em;" : ""}${extra}">${e(c.cta)}</a></td></tr></table>`;
};

const doc = (c, bodyBg, font, inner, padding = "28px 14px", bgImage = "") => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${e(c.subject || c.headline)}</title>
</head>
<body style="margin:0;padding:0;background:${bodyBg};font-family:${font};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${bodyBg};">${e(c.preheader || "")}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${bodyBg}" style="background:${bodyBg};${bgImage ? `background-image:${bgImage};` : ""}">
<tr><td align="center" style="padding:${padding};">
${inner}
</td></tr>
</table>
</body>
</html>`;

const card = (w, css, rows) =>
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:${w}px;${css}">${rows}</table>`;

// =====================================================================
// 1. MODERN SAAS (Upgraded) — hero gradient, verified pill, floating digit tiles
// =====================================================================
const modern = c => {
    const a = c.accent;
    const dk = shade(a, 0.28);
    const grad = `linear-gradient(135deg,${dk} 0%,${a} 48%,#19c3ff 82%,#ff7a1a 100%)`;
    return doc(
        c, "#edf2fb", SANS,
        card(550, "background:#ffffff;border:1px solid #dbe4f3;border-radius:24px;overflow:hidden;box-shadow:0 18px 42px rgba(15,35,90,0.1);", `
<tr><td align="center" bgcolor="${a}" style="background:${a};background-image:${grad};padding:30px 26px 26px;">
<div style="display:inline-block;margin:0 0 14px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.34);font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#ffffff;">Verified Identity Dispatch</div>
${logos(c, { s: 48, r: "14px", bd: "2.5px solid rgba(255,255,255,0.92)", js: 34 })}
<div style="margin-top:14px;font-size:17px;font-weight:800;color:#ffffff;letter-spacing:-0.01em;">${e(c.company)} <span style="opacity:0.82;font-weight:500;">&times; Email Sender</span></div>
<div style="margin-top:4px;font-size:12px;color:rgba(255,255,255,0.9);">Authenticated domain: <strong>${e(c.domain)}</strong></div>
</td></tr>
<tr><td style="padding:28px 28px 10px;text-align:center;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:5px 14px;border-radius:999px;background:${tint(a, 0.91)};border:1px solid ${tint(a, 0.72)};font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:${dk};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.28;font-weight:800;color:#0b1a33;letter-spacing:-0.02em;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.68;color:#526480;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 24px;">
<div style="background:${tint(a, 0.95)};border:1.5px solid ${tint(a, 0.76)};border-radius:18px;padding:22px 14px;text-align:center;">
<div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.15em;color:${dk};margin-bottom:14px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#ffffff", color: dk, border: `1.5px solid ${tint(a, 0.55)}`, radius: "12px", extra: `box-shadow:0 4px 12px rgba(15,35,90,0.08);` })}
<div style="margin-top:14px;font-size:12.5px;color:#526480;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:2px 28px 18px;">${button(c, { bg: a, bgImage: `linear-gradient(135deg,${a},${dk})`, radius: "999px", pad: "13px 28px" })}</td></tr>` : ""}
<tr><td style="padding:4px 28px 22px;">${warn(c, { bg: "#fff8f1", border: "1px solid #fed7aa", ink: "#9a3412", radius: "14px" })}</td></tr>
<tr><td bgcolor="#f8faff" style="background:#f8faff;padding:18px 28px 22px;border-top:1px solid #e4ecf8;">${footer(c, { ink: "#5a6b85", strong: "#0b1a33", link: a })}</td></tr>`)
    );
};

// =====================================================================
// 2. MINIMAL CLEAN (Upgraded) — Swiss paper, hairline rules, left accent strip
// =====================================================================
const minimal = c => {
    const a = c.accent;
    return doc(
        c, "#f4f5f7", SANS,
        card(530, `background:#ffffff;border:1px solid #e5e7eb;border-top:3px solid ${a};border-radius:8px;`, `
<tr><td style="padding:26px 32px 18px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 34, r: "9px", bd: "1px solid #e5e7eb", js: 24, jbd: "1px solid #ffffff", gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-family:${MONO};font-size:11px;color:#9ca3af;">${e(c.domain)}</td>
</tr></table>
</td></tr>
<tr><td style="padding:0 32px;"><div style="height:1px;background:#eef0f3;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:28px 32px 8px;">
${c.badge ? `<div style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:${a};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.28;font-weight:700;color:#111827;letter-spacing:-0.02em;">${e(c.headline)}</h1>
<p style="margin:0;font-size:15px;line-height:1.72;color:#4b5563;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 32px;">
<div style="border-left:4px solid ${a};background:#f9fafb;padding:18px 20px;border-radius:0 8px 8px 0;">
<div style="font-size:10.5px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#6b7280;margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: "#111827", align: "left", font: MONO, weight: 800, ls: "0.2em" })}
<div style="margin-top:8px;font-size:12.5px;color:#6b7280;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 32px 20px;"><a href="${e(c.website)}" style="font-size:14px;font-weight:700;color:${a};text-decoration:none;border-bottom:1.5px solid ${a};padding-bottom:2px;">${e(c.cta)} &rarr;</a></td></tr>` : ""}
<tr><td style="padding:0 32px 24px;"><div style="border-top:1px solid #eef0f3;padding-top:16px;font-size:12.5px;line-height:1.6;color:#6b7280;"><strong style="color:#374151;">Security notice:</strong> Never share this code. Neither ${e(c.company)} nor Email Sender will ever ask for it.${c.note ? ` ${e(c.note)}` : ""}</div></td></tr>
<tr><td bgcolor="#fafafa" style="background:#fafafa;padding:18px 32px 22px;border-top:1px solid #eef0f3;">${footer(c, { ink: "#9ca3af", strong: "#4b5563", link: a, align: "left", fs: 11.5 })}</td></tr>`)
    );
};

// =====================================================================
// 3. CORPORATE EXECUTIVE (Upgraded) — navy crest, gold trim, formal audit box
// =====================================================================
const corporate = c => {
    const a = c.accent;
    const navy = "#091b34";
    const gold = "#d4a64a";
    return doc(
        c, "#e6ecf5", SANS,
        card(568, `background:#ffffff;border:1px solid #c9d5e6;border-top:5px solid ${gold};border-radius:6px;overflow:hidden;box-shadow:0 12px 30px rgba(9,27,52,0.1);`, `
<tr><td bgcolor="${navy}" style="background:${navy};background-image:linear-gradient(135deg,#071426 0%,#0f294d 100%);padding:22px 28px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 40, r: "8px", bd: `1.5px solid ${gold}`, js: 28, jbd: "1.5px solid #ffffff", gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-size:10.5px;line-height:1.55;color:#9eb5d6;letter-spacing:0.12em;text-transform:uppercase;">Enterprise Auth<br><span style="color:#ffffff;letter-spacing:0;text-transform:none;font-size:12.5px;font-weight:700;">${e(c.domain)}</span></td>
</tr></table></td></tr>
<tr><td bgcolor="#f4f7fc" style="background:#f4f7fc;padding:9px 28px;border-bottom:1px solid #dce5f2;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#47566e;">
<span style="color:${a};">&#9679;</span>&nbsp; ${e(c.badge || "Official Verification Notice")} &nbsp;&middot;&nbsp; ${e(c.company)}
</td></tr>
<tr><td style="padding:28px 30px 8px;">
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:${navy};">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.72;color:#47566e;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:20px 30px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1.5px solid #c9d5e6;border-radius:6px;overflow:hidden;">
<tr><td bgcolor="#eef3fa" style="background:#eef3fa;padding:10px 18px;border-bottom:1px solid #c9d5e6;font-size:11px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;color:${navy};">${e(c.codeLabel)}</td></tr>
<tr><td align="center" style="padding:24px 12px 20px;background:#ffffff;">${plainCode(c, { color: navy, fs: 40 })}</td></tr>
<tr><td bgcolor="#f8fafd" align="center" style="background:#f8fafd;padding:10px 18px;border-top:1px solid #dce5f2;font-size:12px;color:#47566e;">${validFor(c)}</td></tr>
</table></td></tr>
${c.cta ? `<tr><td style="padding:0 30px 20px;">${button(c, { bg: navy, radius: "4px", upper: true, fs: 12.5, pad: "13px 28px", align: "left", margin: "0", border: `1px solid ${gold}` })}</td></tr>` : ""}
<tr><td style="padding:0 30px 24px;">${warn(c, { bg: "#f6f8fc", border: `1px solid #cdd7e6;border-left:4px solid ${navy}`, ink: "#3d4e66", radius: "4px" })}</td></tr>
<tr><td bgcolor="${navy}" style="background:${navy};padding:18px 28px;border-top:2px solid ${gold};">${footer(c, { ink: "#9eb5d6", strong: "#ffffff", link: "#f6d78c" })}</td></tr>`)
    );
};

// =====================================================================
// 4. DARK OBSIDIAN (Upgraded) — obsidian glass, luminous accent bar, glowing digits
// =====================================================================
const dark = c => {
    const a = c.accent;
    const glow = tint(a, 0.42);
    return doc(
        c, "#04070e", SANS,
        card(548, "background:#0b1222;border:1px solid #1e2d4d;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.55);", `
<tr><td bgcolor="${a}" style="background:${a};background-image:linear-gradient(90deg,${a},#19c3ff,#ff7a1a);height:5px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td align="center" bgcolor="#0f182d" style="background:#0f182d;padding:28px 26px 22px;border-bottom:1px solid #1b2a47;">
${logos(c, { s: 46, r: "14px", bd: `2px solid ${a}`, bg: "#0b1222", jbd: "2px solid #0b1222" })}
<div style="margin-top:14px;font-size:15px;font-weight:800;color:#f1f6ff;">${e(c.company)} <span style="color:#7f95bc;font-weight:500;">&times; Email Sender</span></div>
<div style="margin-top:4px;font-size:11.5px;color:#7f95bc;font-family:${MONO};">${e(c.domain)}</div>
</td></tr>
<tr><td align="center" style="padding:24px 26px 6px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:4px 13px;border-radius:999px;border:1px solid #293e66;background:#101c34;font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${glow};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.3;font-weight:800;color:#ffffff;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.68;color:#9bb0d1;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 16px 8px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7f95bc;margin-bottom:14px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#060b16", color: glow, border: "1px solid #283c63", radius: "12px", extra: `border-bottom:3px solid ${a};box-shadow:0 6px 18px rgba(0,0,0,0.45);` })}
<div style="margin-top:14px;font-size:12.5px;color:#7f95bc;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:18px 26px 4px;">${button(c, { bg: a, bgImage: `linear-gradient(90deg,${a},#19c3ff)`, radius: "12px" })}</td></tr>` : ""}
<tr><td style="padding:20px 26px 22px;">${warn(c, { bg: "#271809", border: "1px solid #6b3d12", ink: "#fdba74", radius: "12px" })}</td></tr>
<tr><td bgcolor="#080e1b" style="background:#080e1b;padding:16px 26px 22px;border-top:1px solid #1b2a47;">${footer(c, { ink: "#7f95bc", strong: "#eef4ff", link: glow })}</td></tr>`)
    );
};

// =====================================================================
// 5. TECH & SOFTWARE — blueprint circuit header, API status pill, mono matrix
// =====================================================================
const tech = c => {
    const a = c.accent;
    const cyan = "#06b6d4";
    return doc(
        c, "#0a101f", SANS,
        card(560, `background:#0f172a;border:1px solid #1e293b;border-radius:16px;overflow:hidden;`, `
<tr><td bgcolor="#0b1325" style="background:#0b1325;background-image:linear-gradient(135deg,#0b1325 0%,#13203d 60%,#0c2a3a 100%);padding:18px 24px;border-bottom:1px solid #1e3a5f;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 38, r: "10px", bd: `1.5px solid ${cyan}`, bg: "#0f172a", js: 26, jbd: "1.5px solid #0f172a", gap: 8, align: "left" })}</td>
<td align="right" valign="middle"><span style="display:inline-block;padding:4px 10px;border-radius:6px;background:rgba(6,182,212,0.14);border:1px solid rgba(6,182,212,0.4);font-family:${MONO};font-size:11px;font-weight:700;color:#67e8f9;">SYS:VERIFIED</span></td>
</tr></table></td></tr>
<tr><td style="padding:24px 26px 6px;">
<div style="font-family:${MONO};font-size:11px;color:#38bdf8;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:8px;">// ${e(c.company)} &middot; ${e(c.domain)}</div>
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:3px 10px;border-radius:4px;background:rgba(56,189,248,0.14);font-family:${MONO};font-size:11px;font-weight:700;color:#7dd3fc;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:#f8fafc;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.68;color:#94a3b8;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 26px;">
<div style="background:#020617;border:1px solid #1e3a5f;border-left:4px solid ${cyan};border-radius:10px;padding:18px 16px;">
<div style="font-family:${MONO};font-size:10.5px;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin-bottom:12px;">AUTH_TOKEN // ${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#0f172a", color: "#38bdf8", border: "1px solid #1e3a5f", radius: "8px", font: MONO })}
<div style="margin-top:12px;font-family:${MONO};font-size:11.5px;color:#64748b;text-align:center;">TTL=${e(c.mins)}m &middot; SCOPE=SINGLE_USE</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 26px 18px;">${button(c, { bg: a, bgImage: `linear-gradient(90deg,${a},${cyan})`, radius: "8px", font: MONO, fs: 13 })}</td></tr>` : ""}
<tr><td style="padding:0 26px 22px;">${warn(c, { bg: "#1e1b0f", border: "1px solid #574518", ink: "#fcd34d", radius: "8px", font: MONO, fs: 11.5 })}</td></tr>
<tr><td bgcolor="#090f1d" style="background:#090f1d;padding:16px 26px;border-top:1px solid #1e293b;">${footer(c, { ink: "#64748b", strong: "#e2e8f0", link: "#38bdf8", font: MONO, fs: 11 })}</td></tr>`)
    );
};

// =====================================================================
// 6. REAL-TIME CHAT — messaging app header, online green dot, chat bubble OTP
// =====================================================================
const chat = c => {
    const a = c.accent;
    const bubbleBg = tint(a, 0.91);
    return doc(
        c, "#eef3f8", SANS,
        card(520, "background:#ffffff;border:1px solid #dce5f0;border-radius:26px;overflow:hidden;box-shadow:0 14px 36px rgba(15,40,80,0.09);", `
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:18px 22px;border-bottom:1px solid #e6edf5;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 40, r: "50%", bd: "2px solid #e2e8f0", js: 26, jbd: "2px solid #ffffff", gap: 6, align: "left" })}</td>
<td align="right" valign="middle">
<div style="font-size:13.5px;font-weight:800;color:#0f172a;">${e(c.company)}</div>
<div style="font-size:11.5px;font-weight:700;color:#10b981;">&#9679; Online &middot; Verified Bot</div>
</td>
</tr></table></td></tr>
<tr><td bgcolor="#f4f7fb" style="background:#f4f7fb;padding:22px 20px;">
<!-- Incoming chat bubble -->
<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:4px 18px 18px 18px;padding:16px 18px;margin-bottom:14px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">
${c.badge ? `<div style="font-size:11px;font-weight:800;color:${a};text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">${e(c.badge)}</div>` : ""}
<div style="font-size:18px;font-weight:800;color:#0f172a;margin-bottom:6px;">${e(c.headline)}</div>
<div style="font-size:14px;line-height:1.6;color:#475569;">${e(c.body)}</div>
</div>
<!-- Outgoing accent OTP bubble -->
<div style="background:${a};background-image:linear-gradient(135deg,${a},${shade(a, 0.2)});border-radius:18px 4px 18px 18px;padding:18px 18px;color:#ffffff;text-align:center;box-shadow:0 8px 20px rgba(26,109,255,0.22);">
<div style="font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:rgba(255,255,255,0.85);margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: "#ffffff", fs: c.otp.length >= 8 ? 28 : 36, ls: "0.24em" })}
<div style="margin-top:8px;font-size:12px;color:rgba(255,255,255,0.88);">${validFor(c)}</div>
</div>
${c.cta ? `<div style="margin-top:16px;">${button(c, { bg: "#0f172a", radius: "999px", pad: "11px 24px", fs: 13.5 })}</div>` : ""}
<div style="margin-top:16px;">${warn(c, { bg: bubbleBg, border: `1px solid ${tint(a, 0.72)}`, ink: "#1e293b", radius: "14px", fs: 12 })}</div>
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:16px 22px;border-top:1px solid #e6edf5;">${footer(c, { ink: "#64748b", strong: "#0f172a", link: a })}</td></tr>`)
    );
};

// =====================================================================
// 7. BANKING & FINTECH — deep vault navy, gold seal, anti-phishing shield
// =====================================================================
const banking = c => {
    const a = c.accent;
    const navy = "#071a2f";
    const gold = "#c89b3c";
    return doc(
        c, "#e8edf3", SANS,
        card(560, `background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;box-shadow:0 12px 28px rgba(7,26,47,0.12);`, `
<tr><td bgcolor="${navy}" style="background:${navy};padding:22px 28px;border-bottom:3px solid ${gold};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 40, r: "8px", bd: `1.5px solid ${gold}`, js: 28, jbd: `1.5px solid ${gold}`, gap: 8, align: "left" })}</td>
<td align="right" valign="middle">
<div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${gold};">Encrypted Vault Auth</div>
<div style="font-size:13px;font-weight:700;color:#ffffff;margin-top:2px;">${e(c.company)}</div>
</td>
</tr></table></td></tr>
<tr><td bgcolor="#fef9ec" style="background:#fef9ec;padding:10px 28px;border-bottom:1px solid #f0dfa8;font-size:12px;color:#785512;">
<strong>Anti-Phishing Check:</strong> Always confirm you are on <strong>${e(c.domain)}</strong> before entering this one-time passcode.
</td></tr>
<tr><td style="padding:26px 28px 8px;">
${c.badge ? `<div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${navy};margin-bottom:8px;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;font-weight:800;color:${navy};">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#475569;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 28px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f8fafc;border:1.5px solid ${navy};border-radius:8px;">
<tr><td align="center" style="padding:18px 16px;">
<div style="font-size:10.5px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#64748b;margin-bottom:10px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#ffffff", color: navy, border: "1.5px solid #94a3b8", radius: "6px", font: MONO })}
<div style="margin-top:12px;font-size:12px;color:#475569;">${validFor(c)}</div>
</td></tr></table></td></tr>
${c.cta ? `<tr><td style="padding:0 28px 18px;">${button(c, { bg: navy, ink: "#ffffff", border: `1px solid ${gold}`, radius: "6px", pad: "12px 26px", align: "left", margin: "0" })}</td></tr>` : ""}
<tr><td style="padding:0 28px 22px;">${warn(c, { bg: "#fef2f2", border: "1px solid #fecaca", ink: "#991b1b", radius: "6px", lead: "Fraud Protection:" })}</td></tr>
<tr><td bgcolor="#f1f5f9" style="background:#f1f5f9;padding:16px 28px;border-top:1px solid #cbd5e1;">${footer(c, { ink: "#475569", strong: navy, link: a, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 8. E-COMMERCE STORE — storefront ribbon, receipt perforated code box
// =====================================================================
const ecommerce = c => {
    const a = c.accent;
    const dk = shade(a, 0.22);
    return doc(
        c, "#f8f5f2", SANS,
        card(540, "background:#ffffff;border:1px solid #e7e0d8;border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(30,20,10,0.08);", `
<tr><td align="center" bgcolor="#18181b" style="background:#18181b;padding:10px 20px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#f4f4f5;">
${e(c.company)} Official Store &middot; Secure Account Access
</td></tr>
<tr><td align="center" style="padding:26px 26px 14px;border-bottom:1px dashed #e5ddd3;">
${logos(c, { s: 46, r: "14px", bd: "1.5px solid #e5ddd3", js: 32, jbd: "2px solid #ffffff" })}
${c.badge ? `<div style="display:inline-block;margin:14px 0 0;padding:4px 12px;border-radius:999px;background:${tint(a, 0.9)};font-size:11px;font-weight:800;color:${dk};text-transform:uppercase;letter-spacing:0.06em;">${e(c.badge)}</div>` : ""}
<h1 style="margin:12px 0 8px;font-size:24px;line-height:1.28;font-weight:800;color:#18181b;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.68;color:#52525b;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 26px;">
<div style="background:#faf8f5;border:2px dashed ${a};border-radius:14px;padding:20px 14px;text-align:center;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#71717a;margin-bottom:10px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: "#18181b", fs: c.otp.length >= 8 ? 30 : 38, ls: "0.22em" })}
<div style="margin-top:10px;font-size:12.5px;color:#71717a;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 26px 20px;">${button(c, { bg: a, radius: "999px", pad: "13px 30px" })}</td></tr>` : ""}
<tr><td style="padding:0 26px 22px;">${warn(c, { bg: "#fff7ed", border: "1px solid #fed7aa", ink: "#9a3412", radius: "12px" })}</td></tr>
<tr><td bgcolor="#faf8f5" style="background:#faf8f5;padding:16px 26px 22px;border-top:1px dashed #e5ddd3;">${footer(c, { ink: "#71717a", strong: "#18181b", link: a })}</td></tr>`)
    );
};

// =====================================================================
// 9. EDUCATION & CAMPUS — academic green blackboard header & notebook card
// =====================================================================
const education = c => {
    const a = c.accent;
    const board = "#14532d";
    return doc(
        c, "#f0fdf4", SANS,
        card(550, "background:#ffffff;border:1px solid #bbf7d0;border-radius:18px;overflow:hidden;box-shadow:0 12px 30px rgba(20,83,45,0.1);", `
<tr><td align="center" bgcolor="${board}" style="background:${board};background-image:linear-gradient(135deg,#14532d 0%,#166534 65%,#15803d 100%);padding:26px 24px;border-bottom:4px solid #facc15;">
${logos(c, { s: 46, r: "50%", bd: "2.5px solid #facc15", js: 30, jbd: "2px solid #ffffff" })}
<div style="margin-top:12px;font-family:${SERIF};font-size:18px;font-weight:700;color:#ffffff;">${e(c.company)}</div>
<div style="margin-top:3px;font-size:11.5px;color:#bbf7d0;letter-spacing:0.08em;text-transform:uppercase;">Learning Portal &middot; ${e(c.domain)}</div>
</td></tr>
<tr><td style="padding:26px 28px 8px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:4px 12px;border-radius:6px;background:#fef9c3;border:1px solid #fde047;font-size:11px;font-weight:800;color:#854d0e;text-transform:uppercase;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:#14532d;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#3f5546;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 28px;">
<div style="background:#f7fee7;border:1.5px solid #86efac;border-radius:14px;padding:20px 14px;text-align:center;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#166534;margin-bottom:12px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#ffffff", color: "#14532d", border: "1.5px solid #4ade80", radius: "10px", font: SANS })}
<div style="margin-top:12px;font-size:12.5px;color:#3f5546;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 28px 18px;">${button(c, { bg: board, radius: "10px", pad: "12px 26px" })}</td></tr>` : ""}
<tr><td style="padding:0 28px 22px;">${warn(c, { bg: "#fefce8", border: "1px solid #fde047", ink: "#854d0e", radius: "10px" })}</td></tr>
<tr><td bgcolor="#f7fef9" style="background:#f7fef9;padding:16px 28px;border-top:1px solid #dcfce7;">${footer(c, { ink: "#4b6352", strong: board, link: a })}</td></tr>`)
    );
};

// =====================================================================
// 10. RESEARCH & SCIENCE — academic monograph rules & numbered figure box
// =====================================================================
const research = c => {
    const a = c.accent;
    const ink = "#1e293b";
    return doc(
        c, "#f1f5f9", SERIF,
        card(560, "background:#ffffff;border:1px solid #cbd5e1;border-top:4px solid #0f172a;", `
<tr><td style="padding:20px 28px 16px;border-bottom:2px solid #0f172a;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 36, r: "6px", bd: "1px solid #cbd5e1", js: 24, jbd: "1px solid #cbd5e1", gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-family:${MONO};font-size:10.5px;color:#475569;text-transform:uppercase;letter-spacing:0.08em;">Ref: AUTH-OTP<br>${e(c.domain)}</td>
</tr></table></td></tr>
<tr><td style="padding:26px 28px 8px;">
<div style="font-family:${MONO};font-size:11px;color:${a};text-transform:uppercase;letter-spacing:0.12em;margin-bottom:8px;">${e(c.badge || "Identity Verification Protocol")}</div>
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:25px;line-height:1.28;font-weight:700;color:${ink};">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SERIF};font-size:15px;line-height:1.75;color:#334155;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 28px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:2px solid #0f172a;border-bottom:2px solid #0f172a;background:#f8fafc;">
<tr><td style="padding:10px 14px;border-bottom:1px solid #cbd5e1;font-family:${MONO};font-size:10.5px;color:#475569;"><strong>FIG 1.</strong> ${e(c.codeLabel).toUpperCase()}</td></tr>
<tr><td align="center" style="padding:20px 12px;">${plainCode(c, { color: "#0f172a", font: MONO, fs: c.otp.length >= 8 ? 28 : 38 })}</td></tr>
<tr><td align="center" style="padding:8px 14px;border-top:1px solid #e2e8f0;font-family:${MONO};font-size:11.5px;color:#64748b;">${validFor(c)}</td></tr>
</table></td></tr>
${c.cta ? `<tr><td style="padding:0 28px 18px;">${button(c, { bg: "#0f172a", radius: "3px", font: MONO, fs: 12.5, align: "left", margin: "0" })}</td></tr>` : ""}
<tr><td style="padding:0 28px 20px;">${warn(c, { bg: "#f8fafc", border: "1px solid #cbd5e1", ink: "#334155", radius: "2px", font: SERIF })}</td></tr>
<tr><td style="padding:14px 28px 22px;border-top:1px solid #cbd5e1;">${footer(c, { ink: "#64748b", strong: ink, link: a, font: SERIF, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 11. HEALTHCARE & CLINIC — calm clinical teal, patient-safe clarity
// =====================================================================
const healthcare = c => {
    const a = c.accent;
    const teal = "#0d9488";
    return doc(
        c, "#f0fdfa", SANS,
        card(540, "background:#ffffff;border:1px solid #99f6e4;border-radius:20px;overflow:hidden;box-shadow:0 12px 30px rgba(13,148,136,0.1);", `
<tr><td align="center" bgcolor="${teal}" style="background:${teal};background-image:linear-gradient(135deg,#0f766e 0%,#0d9488 60%,#14b8a6 100%);padding:26px 24px;">
${logos(c, { s: 46, r: "14px", bd: "2px solid rgba(255,255,255,0.9)", js: 32 })}
<div style="margin-top:12px;font-size:16px;font-weight:800;color:#ffffff;">${e(c.company)}</div>
<div style="margin-top:3px;font-size:11.5px;color:#ccfbf1;">Patient &amp; Member Secure Portal &middot; ${e(c.domain)}</div>
</td></tr>
<tr><td style="padding:26px 28px 8px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:4px 12px;border-radius:999px;background:#ccfbf1;font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;">&#10010; ${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:#134e4a;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#475569;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 28px;">
<div style="background:#f0fdfa;border:1.5px solid #5eead4;border-radius:16px;padding:20px 14px;text-align:center;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#0f766e;margin-bottom:12px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#ffffff", color: "#0f766e", border: "1.5px solid #2dd4bf", radius: "10px", font: MONO })}
<div style="margin-top:12px;font-size:12.5px;color:#475569;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 28px 18px;">${button(c, { bg: teal, radius: "10px", pad: "12px 26px" })}</td></tr>` : ""}
<tr><td style="padding:0 28px 22px;">${warn(c, { bg: "#f8fafc", border: "1px solid #cbd5e1", ink: "#334155", radius: "12px", lead: "Privacy Notice:" })}</td></tr>
<tr><td bgcolor="#f0fdfa" style="background:#f0fdfa;padding:16px 28px;border-top:1px solid #ccfbf1;">${footer(c, { ink: "#527370", strong: "#134e4a", link: teal })}</td></tr>`)
    );
};

// =====================================================================
// 12. GAMING & ESPORTS — HUD energy frame, high-voltage digit blocks
// =====================================================================
const gaming = c => {
    const a = c.accent;
    const hot = "#f43f5e";
    return doc(
        c, "#090612", SANS,
        card(550, `background:#120d21;border:2px solid #3b1d6a;border-radius:16px;overflow:hidden;box-shadow:0 0 36px rgba(244,63,94,0.22);`, `
<tr><td bgcolor="#1c1133" style="background:#1c1133;background-image:linear-gradient(120deg,#3b0764 0%,${hot} 55%,#f97316 100%);padding:24px 24px;text-align:center;">
${logos(c, { s: 48, r: "12px", bd: "2px solid #ffffff", bg: "#120d21", js: 32 })}
<div style="margin-top:12px;font-size:16px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;color:#ffffff;">${e(c.company)} // PLAYER AUTH</div>
</td></tr>
<tr><td align="center" style="padding:24px 26px 8px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:4px 12px;border-radius:4px;background:#2e1065;border:1px solid #a855f7;font-family:${MONO};font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#e9d5ff;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:25px;line-height:1.25;font-weight:900;text-transform:uppercase;color:#ffffff;letter-spacing:0.02em;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.65;color:#c4b5fd;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:20px 14px 8px;">
<div style="font-family:${MONO};font-size:11px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#fb7185;margin-bottom:12px;">[ ${e(c.codeLabel)} ]</div>
${digitCells(c, { bg: "#1e1438", color: "#fde047", border: "2px solid #f43f5e", radius: "8px", font: MONO })}
<div style="margin-top:12px;font-family:${MONO};font-size:12px;color:#a78bfa;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:16px 26px 4px;">${button(c, { bg: hot, bgImage: `linear-gradient(90deg,${hot},#f97316)`, radius: "8px", upper: true, weight: 900 })}</td></tr>` : ""}
<tr><td style="padding:18px 26px;">${warn(c, { bg: "#29121e", border: "1px solid #9f1239", ink: "#fda4af", radius: "8px" })}</td></tr>
<tr><td bgcolor="#0b0816" style="background:#0b0816;padding:16px 26px;border-top:1px solid #2e1d52;">${footer(c, { ink: "#8b7bb5", strong: "#ffffff", link: "#fb7185" })}</td></tr>`)
    );
};

// =====================================================================
// 13. CRYPTO & WEB3 — emerald-noir ledger bar & hex verification cells
// =====================================================================
const crypto = c => {
    const em = "#10b981";
    const mint = "#34d399";
    return doc(
        c, "#030a08", MONO,
        card(550, "background:#071411;border:1px solid #134e3e;border-radius:16px;overflow:hidden;", `
<tr><td bgcolor="#0a1f1a" style="background:#0a1f1a;padding:16px 24px;border-bottom:1px solid #134e3e;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 38, r: "10px", bd: `1px solid ${em}`, bg: "#071411", js: 26, jbd: `1px solid ${em}`, gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-family:${MONO};font-size:11px;color:${mint};">CHAIN_AUTH &#9679; LIVE</td>
</tr></table></td></tr>
<tr><td style="padding:24px 26px 6px;">
${c.badge ? `<div style="font-family:${MONO};font-size:11px;color:${mint};letter-spacing:0.12em;text-transform:uppercase;margin-bottom:8px;"># ${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-family:${SANS};font-size:23px;line-height:1.3;font-weight:800;color:#ecfdf5;">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SANS};font-size:14.5px;line-height:1.68;color:#86b8a8;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:20px 14px 6px;">
<div style="font-family:${MONO};font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#6ee7b7;margin-bottom:12px;">0x :: ${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#041f18", color: mint, border: `1px solid ${em}`, radius: "8px", font: MONO })}
<div style="margin-top:12px;font-family:${MONO};font-size:11.5px;color:#6ca392;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:16px 26px 4px;">${button(c, { bg: em, ink: "#022c22", radius: "8px", font: MONO, weight: 800 })}</td></tr>` : ""}
<tr><td style="padding:18px 26px;">${warn(c, { bg: "#1a1708", border: "1px solid #854d0e", ink: "#fde047", radius: "8px", font: MONO, fs: 11.5, lead: "WALLET GUARD:" })}</td></tr>
<tr><td style="padding:14px 26px 20px;border-top:1px solid #134e3e;">${footer(c, { ink: "#6ca392", strong: "#ecfdf5", link: mint, font: MONO, fs: 11 })}</td></tr>`)
    );
};

// =====================================================================
// 14. FOOD & DELIVERY — warm artisan menu card & kitchen stamp
// =====================================================================
const food = c => {
    const a = c.accent;
    const spice = "#ea580c";
    return doc(
        c, "#fff7ed", SANS,
        card(530, "background:#ffffff;border:1px solid #fed7aa;border-radius:26px;overflow:hidden;box-shadow:0 14px 34px rgba(234,88,12,0.14);", `
<tr><td align="center" bgcolor="${spice}" style="background:${spice};background-image:linear-gradient(135deg,#ea580c 0%,#f97316 55%,#f59e0b 100%);padding:28px 24px;">
${logos(c, { s: 48, r: "50%", bd: "3px solid #ffffff", js: 32 })}
<div style="margin-top:12px;font-size:17px;font-weight:800;color:#ffffff;">${e(c.company)}</div>
<div style="margin-top:3px;font-size:12px;color:#ffedd5;">Fast &amp; Fresh Verification &middot; ${e(c.domain)}</div>
</td></tr>
<tr><td align="center" style="padding:26px 26px 8px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:5px 14px;border-radius:999px;background:#ffedd5;font-size:11.5px;font-weight:800;color:#c2410c;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.28;font-weight:800;color:#431407;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.68;color:#7c2d12;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 24px;">
<div style="background:#fffbeb;border:2px dashed #fb923c;border-radius:18px;padding:20px 14px;text-align:center;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#c2410c;margin-bottom:10px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#ffffff", color: "#c2410c", border: "1.5px solid #fdba74", radius: "14px", font: SANS })}
<div style="margin-top:12px;font-size:12.5px;color:#9a3412;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 26px 18px;">${button(c, { bg: spice, radius: "999px", pad: "13px 30px" })}</td></tr>` : ""}
<tr><td style="padding:0 26px 22px;">${warn(c, { bg: "#fef2f2", border: "1px solid #fecaca", ink: "#991b1b", radius: "14px" })}</td></tr>
<tr><td bgcolor="#fffaf5" style="background:#fffaf5;padding:16px 26px 22px;border-top:1px solid #fed7aa;">${footer(c, { ink: "#9a3412", strong: "#431407", link: a })}</td></tr>`)
    );
};

// =====================================================================
// 15. REAL ESTATE & LUXURY — champagne gold frame, obsidian & ivory concierge
// =====================================================================
const realestate = c => {
    const gold = "#b89146";
    const charcoal = "#1c1917";
    return doc(
        c, "#f5f0e6", SERIF,
        card(550, `background:#ffffff;border:1px solid #e2d6be;box-shadow:0 14px 36px rgba(28,25,23,0.1);`, `
<tr><td align="center" bgcolor="${charcoal}" style="background:${charcoal};padding:28px 26px;border-bottom:3px solid ${gold};">
${logos(c, { s: 44, r: "50%", bd: `1.5px solid ${gold}`, js: 28, jbd: `1.5px solid ${gold}` })}
<div style="margin-top:14px;font-family:${SERIF};font-size:14px;letter-spacing:0.24em;text-transform:uppercase;color:${gold};">${e(c.company)}</div>
<div style="margin-top:4px;font-family:${SANS};font-size:11px;color:#a8a29e;">${e(c.domain)}</div>
</td></tr>
<tr><td align="center" style="padding:30px 30px 8px;">
${c.badge ? `<div style="font-family:${SANS};font-size:10.5px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:${gold};margin-bottom:10px;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:400;color:${charcoal};">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SANS};font-size:14.5px;line-height:1.72;color:#57534e;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 30px;">
<div style="background:#faf8f3;border:1px solid ${gold};padding:22px 16px;text-align:center;">
<div style="font-family:${SANS};font-size:10.5px;letter-spacing:0.22em;text-transform:uppercase;color:#78716c;margin-bottom:10px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: charcoal, font: SERIF, weight: 400, fs: c.otp.length >= 8 ? 30 : 42, ls: "0.28em" })}
<div style="margin-top:10px;font-family:${SANS};font-size:12px;color:#78716c;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 30px 20px;">${button(c, { bg: charcoal, ink: "#f5e6c4", border: `1px solid ${gold}`, radius: "2px", upper: true, fs: 12, pad: "13px 28px" })}</td></tr>` : ""}
<tr><td style="padding:0 30px 22px;">${warn(c, { bg: "#faf8f3", border: "1px solid #e7decb", ink: "#57534e", radius: "2px", font: SANS })}</td></tr>
<tr><td bgcolor="${charcoal}" style="background:${charcoal};padding:18px 28px;">${footer(c, { ink: "#a8a29e", strong: "#f5e6c4", link: gold, font: SANS })}</td></tr>`)
    );
};

// =====================================================================
// 16. LEGAL & GOV PORTAL — official seal bar, dossier rules, high trust
// =====================================================================
const legal = c => {
    const a = c.accent;
    const slate = "#1e293b";
    return doc(
        c, "#e2e8f0", SERIF,
        card(560, "background:#ffffff;border:2px solid #1e293b;border-radius:4px;overflow:hidden;", `
<tr><td bgcolor="#1e293b" style="background:#1e293b;padding:12px 24px;text-align:center;font-family:${SANS};font-size:10.5px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#f8fafc;">
Official Verification Notice &middot; ${e(c.company)}
</td></tr>
<tr><td style="padding:22px 28px 16px;border-bottom:1px solid #cbd5e1;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 38, r: "6px", bd: "1px solid #94a3b8", js: 26, jbd: "1px solid #94a3b8", gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-family:${SANS};font-size:11.5px;color:#475569;"><strong>Domain:</strong> ${e(c.domain)}</td>
</tr></table></td></tr>
<tr><td style="padding:24px 28px 8px;">
${c.badge ? `<div style="font-family:${SANS};font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${a};margin-bottom:8px;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-family:${SERIF};font-size:24px;line-height:1.3;font-weight:700;color:${slate};">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SANS};font-size:14.5px;line-height:1.7;color:#334155;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 28px;">
<div style="border:2px solid #1e293b;background:#f8fafc;padding:20px 16px;text-align:center;">
<div style="font-family:${SANS};font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#475569;margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: slate, font: MONO, fs: c.otp.length >= 8 ? 28 : 38 })}
<div style="margin-top:10px;font-family:${SANS};font-size:12px;color:#475569;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 28px 18px;">${button(c, { bg: slate, radius: "3px", font: SANS, upper: true, fs: 12, align: "left", margin: "0" })}</td></tr>` : ""}
<tr><td style="padding:0 28px 22px;">${warn(c, { bg: "#f1f5f9", border: "1px solid #94a3b8", ink: "#1e293b", radius: "3px", font: SANS, lead: "Confidentiality Notice:" })}</td></tr>
<tr><td bgcolor="#f8fafc" style="background:#f8fafc;padding:16px 28px;border-top:1px solid #cbd5e1;">${footer(c, { ink: "#475569", strong: slate, link: a, font: SANS, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 17. AURORA AI — violet→cyan, round digit bubbles, pill button
// =====================================================================
const aurora = c => {
    const a = c.accent;
    const g = `linear-gradient(135deg,${shade(a, 0.35)} 0%,#7c3aed 45%,#22d3ee 100%)`;
    return doc(
        c, "#1e1b4b", SANS,
        card(540, "background:#ffffff;border-radius:30px;overflow:hidden;", `
<tr><td align="center" bgcolor="#7c3aed" style="background:#7c3aed;background-image:${g};padding:34px 26px 38px;">
${logos(c, { s: 54, r: "50%", bd: "3px solid rgba(255,255,255,0.9)", js: 34, jbd: "2px solid #ffffff", gap: 8 })}
<div style="margin-top:16px;font-size:13px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.85);">${e(c.company)} &times; Email Sender</div>
<h1 style="margin:10px 0 0;font-size:26px;line-height:1.25;font-weight:800;color:#ffffff;">${e(c.headline)}</h1>
</td></tr>
<tr><td style="padding:26px 28px 6px;text-align:center;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:5px 14px;border-radius:999px;background:#f1ebff;font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#6d28d9;">${e(c.badge)}</div>` : ""}
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#4b5563;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 14px 4px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#7c3aed;margin-bottom:12px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#f5f3ff", color: "#4c1d95", border: "2px solid #c4b5fd", radius: "50%", font: SANS, k: 1 })}
<div style="margin-top:12px;font-size:12.5px;color:#6b7280;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:18px 28px 4px;">${button(c, { bg: "#7c3aed", bgImage: g, radius: "999px", pad: "13px 30px" })}</td></tr>` : ""}
<tr><td style="padding:22px 28px 20px;">${warn(c, { bg: "#faf5ff", border: "1px solid #e9d5ff", ink: "#6b21a8", radius: "18px" })}</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #f0e9ff;">${footer(c, { ink: "#6b7280", strong: "#4c1d95", link: "#7c3aed" })}</td></tr>`),
        "28px 14px",
        "linear-gradient(160deg,#1e1b4b 0%,#312e81 50%,#0e7490 100%)"
    );
};

// =====================================================================
// 18. SUNSET SOCIAL — warm gradient with a curved edge, one big code pill
// =====================================================================
const sunset = c => {
    const g = "linear-gradient(90deg,#ff7a1a 0%,#ff3d71 55%,#8b5cf6 100%)";
    return doc(
        c, "#fff3e8", SANS,
        card(540, "background:#ffffff;border-radius:30px;overflow:hidden;box-shadow:0 14px 34px rgba(255,90,60,0.18);", `
<tr><td align="center" bgcolor="#ff3d71" style="background:#ff3d71;background-image:${g};padding:32px 26px 10px;">
${logos(c, { s: 48, r: "16px", bd: "2px solid rgba(255,255,255,0.9)", js: 32 })}
<div style="margin-top:14px;font-size:14px;font-weight:800;color:#ffffff;">${e(c.company)} <span style="font-weight:500;opacity:0.85;">via Email Sender</span></div>
<div style="margin-top:3px;font-size:11.5px;color:rgba(255,255,255,0.85);">${e(c.domain)}</div>
</td></tr>
<tr><td bgcolor="#ff3d71" style="background:#ff3d71;background-image:${g};padding:0;font-size:0;line-height:0;"><div style="height:26px;background:#ffffff;border-radius:26px 26px 0 0;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td align="center" style="padding:2px 28px 6px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 10px;padding:5px 14px;border-radius:999px;background:#fff0e6;font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#e8590c;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.3;font-weight:800;color:#2b1b17;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#6b5a55;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 20px 6px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#a8756a;margin-bottom:10px;">${e(c.codeLabel)}</div>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;"><tr><td align="center" bgcolor="#ff3d71" style="background:#ff3d71;background-image:${g};border-radius:999px;padding:14px 30px;">${plainCode(c, { color: "#ffffff", fs: 34, ls: "0.2em", font: SANS })}</td></tr></table>
<div style="margin-top:12px;font-size:12.5px;color:#a8756a;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:16px 28px 2px;">${button(c, { bg: "#ffffff", ink: "#e8590c", border: "2px solid #ff7a1a", radius: "999px", pad: "11px 26px" })}</td></tr>` : ""}
<tr><td style="padding:22px 28px 20px;">${warn(c, { bg: "#fff6ef", border: "1px solid #ffd9bf", ink: "#9a3d12", radius: "18px" })}</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #ffe8d6;">${footer(c, { ink: "#a8756a", strong: "#2b1b17", link: "#e8590c" })}</td></tr>`)
    );
};

// =====================================================================
// 19. NEON CYBER — black, glowing accent outline, monospace labels
// =====================================================================
const neon = c => {
    const a = c.accent;
    const glow = tint(a, 0.45);
    return doc(
        c, "#000000", MONO,
        card(540, `background:#07070d;border:1px solid ${a};border-radius:14px;box-shadow:0 0 28px ${a};`, `
<tr><td style="padding:24px 26px 6px;">
<div style="font-family:${MONO};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${glow};margin-bottom:14px;">// email_sender.verify</div>
${logos(c, { s: 40, r: "10px", bd: `1px solid ${a}`, bg: "#07070d", js: 28, jbd: `1px solid ${a}`, gap: 8, align: "left" })}
<div style="margin-top:12px;font-family:${MONO};font-size:12px;color:#8b8ba7;">${e(c.company)} @ ${e(c.domain)}</div>
</td></tr>
<tr><td style="padding:16px 26px 4px;">
${c.badge ? `<div style="margin:0 0 8px;font-family:${MONO};font-size:11.5px;letter-spacing:0.1em;text-transform:uppercase;color:${a};">[ ${e(c.badge)} ]</div>` : ""}
<h1 style="margin:0 0 10px;font-family:${SANS};font-size:23px;line-height:1.3;font-weight:800;color:#ffffff;">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SANS};font-size:14.5px;line-height:1.7;color:#a3a3bd;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 14px 4px;">
<div style="font-family:${MONO};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${glow};margin-bottom:12px;">&gt; ${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#0d0d18", color: glow, border: `1px solid ${a}`, radius: "8px", extra: `text-shadow:0 0 10px ${a};` })}
<div style="margin-top:12px;font-family:${MONO};font-size:12px;color:#8b8ba7;">expires_in: ${e(c.mins)}m &middot; single_use: true</div>
</td></tr>
${c.cta ? `<tr><td style="padding:18px 26px 2px;">${button(c, { bg: "#07070d", ink: glow, border: `1px solid ${a}`, radius: "8px", font: MONO, upper: true, fs: 12.5, pad: "12px 24px" })}</td></tr>` : ""}
<tr><td style="padding:20px 26px;">${warn(c, { bg: "#14100a", border: "1px solid #6b4a10", ink: "#fbbf24", radius: "8px", font: MONO, fs: 11.5, lead: "[!] SECURITY:" })}</td></tr>
<tr><td style="padding:14px 26px 22px;border-top:1px solid #1c1c2e;">${footer(c, { ink: "#6b6b85", strong: "#d4d4ec", link: glow, font: MONO, fs: 11 })}</td></tr>`),
        "28px 14px"
    );
};

// =====================================================================
// 20. TERMINAL HACKER — console window with $ prompt & phosphor output
// =====================================================================
const terminal = c => {
    const green = "#3fb950";
    const lime = "#56d364";
    const dot = col => `<td style="padding-right:7px;"><div style="width:11px;height:11px;border-radius:50%;background:${col};font-size:0;line-height:0;">&nbsp;</div></td>`;
    return doc(
        c, "#010409", MONO,
        card(560, "background:#0d1117;border:1px solid #30363d;border-radius:10px;overflow:hidden;", `
<tr><td bgcolor="#161b22" style="background:#161b22;padding:11px 14px;border-bottom:1px solid #30363d;">
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%"><tr>
<td width="60"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>${dot("#ff5f56")}${dot("#ffbd2e")}${dot("#27c93f")}</tr></table></td>
<td align="center" style="font-family:${MONO};font-size:12px;color:#8b949e;">verify.sh &mdash; ${e(c.company)}</td>
<td width="60">&nbsp;</td>
</tr></table></td></tr>
<tr><td style="padding:22px 22px 6px;font-family:${MONO};">
${logos(c, { s: 34, r: "8px", bd: "1px solid #30363d", bg: "#0d1117", js: 24, jbd: "1px solid #30363d", gap: 8, align: "left" })}
<div style="margin-top:16px;font-size:13px;color:${green};"><span style="color:#8b949e;">$</span> ./verify --domain ${e(c.domain)}</div>
${c.badge ? `<div style="margin-top:6px;font-size:12px;color:#8b949e;">## ${e(c.badge)}</div>` : ""}
</td></tr>
<tr><td style="padding:10px 22px 4px;font-family:${MONO};">
<div style="font-size:18px;line-height:1.4;font-weight:700;color:#f0f6fc;"># ${e(c.headline)}</div>
<div style="margin-top:8px;font-size:13.5px;line-height:1.75;color:#c9d1d9;">${e(c.body)}</div>
</td></tr>
<tr><td style="padding:16px 22px 4px;font-family:${MONO};">
<div style="font-size:12px;color:#8b949e;margin-bottom:8px;">&gt; ${e(c.codeLabel)}</div>
<div style="background:#0b2d16;border:1px solid #238636;border-radius:8px;padding:16px 14px;text-align:center;">${plainCode(c, { color: lime, fs: c.otp.length >= 8 ? 28 : 36 })}</div>
<div style="margin-top:8px;font-size:12px;color:#8b949e;">&gt; expires in ${e(c.mins)} min (single use)</div>
</td></tr>
${c.cta ? `<tr><td style="padding:16px 22px 2px;">${button(c, { bg: "#0d1117", ink: lime, border: "1px solid #238636", radius: "6px", font: MONO, fs: 12.5, pad: "10px 18px", align: "left", margin: "0" })}</td></tr>` : ""}
<tr><td style="padding:18px 22px 6px;">${warn(c, { bg: "#1c1708", border: "1px solid #6e5a1a", ink: "#e3b341", radius: "6px", font: MONO, fs: 11.5, lead: "WARNING:" })}</td></tr>
<tr><td style="padding:14px 22px 20px;"># ${footer(c, { ink: "#6e7681", strong: "#c9d1d9", link: lime, font: MONO, fs: 11, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 21. TICKET PASS — boarding-pass stub, dashed tear line, code body
// =====================================================================
const ticket = c => {
    const a = c.accent;
    const dk = shade(a, 0.3);
    return doc(
        c, tint(a, 0.9), SANS,
        card(580, "background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 10px 28px rgba(0,0,0,0.12);", `
<tr><td>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td width="124" valign="middle" align="center" bgcolor="${a}" style="width:124px;background:${a};background-image:linear-gradient(180deg,${a},${dk});padding:24px 10px;">
${img(c.logo, c.company, 52, "border-radius:14px;background:#ffffff;border:2px solid rgba(255,255,255,0.9);margin:0 auto;")}
<div style="margin:10px 0;">${joinBadge(c, 26, "2px solid #ffffff")}</div>
${img(c.senderLogo, "Email Sender", 52, "border-radius:14px;background:#ffffff;border:2px solid rgba(255,255,255,0.9);margin:0 auto;")}
<div style="margin-top:14px;font-size:10px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.9);">Access<br>Pass</div>
</td>
<td valign="top" style="border-left:2px dashed #d3d8e0;padding:24px 22px 20px;">
${c.badge ? `<div style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${a};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 8px;font-size:21px;line-height:1.3;font-weight:800;color:#111827;">${e(c.headline)}</h1>
<p style="margin:0 0 16px;font-size:13.5px;line-height:1.65;color:#4b5563;">${e(c.body)}</p>
<div style="border:2px solid ${a};border-radius:12px;padding:12px 10px;text-align:center;background:${tint(a, 0.94)};">
<div style="font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#6b7280;margin-bottom:6px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: dk, fs: c.otp.length >= 8 ? 26 : 34, ls: "0.16em" })}
</div>
<div style="margin-top:9px;font-size:12px;color:#6b7280;">${validFor(c)}</div>
${c.cta ? `<div style="margin-top:14px;">${button(c, { bg: a, radius: "8px", pad: "10px 20px", fs: 13, align: "left", margin: "0" })}</div>` : ""}
</td>
</tr></table></td></tr>
<tr><td style="border-top:2px dashed #d3d8e0;padding:16px 22px 8px;">${warn(c, { bg: "#fff7ed", border: "1px solid #fed7aa", ink: "#9a3412", radius: "10px" })}</td></tr>
<tr><td style="padding:10px 22px 20px;">${footer(c, { ink: "#6b7280", strong: "#111827", link: a })}</td></tr>`),
        "28px 12px"
    );
};

// =====================================================================
// 22. EDITORIAL NEWS — serif letter on cream paper, double border, rules
// =====================================================================
const editorial = c => {
    const a = c.accent;
    const ink = "#2a2118";
    const mute = "#7a6c58";
    return doc(
        c, "#efe8da", SERIF,
        card(540, "background:#fffdf8;border:1px solid #d8ccb4;", `
<tr><td style="padding:12px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:3px double #cbbd9f;">
<tr><td align="center" style="padding:30px 26px 8px;">
<div style="font-family:${SERIF};font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:${mute};">${e(c.company)} &nbsp;&times;&nbsp; Email Sender</div>
<div style="height:14px;line-height:14px;font-size:0;">&nbsp;</div>
${logos(c, { s: 42, r: "50%", bd: "1px solid #cbbd9f", js: 26, jbd: "1px solid #cbbd9f", gap: 10 })}
<div style="margin-top:16px;font-size:16px;color:${a};letter-spacing:0.5em;">&#10086;</div>
</td></tr>
<tr><td align="center" style="padding:6px 30px 4px;">
${c.badge ? `<div style="font-family:${SERIF};font-size:11.5px;font-style:italic;letter-spacing:0.08em;color:${mute};margin-bottom:6px;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:28px;line-height:1.25;font-weight:400;font-style:italic;color:${ink};">${e(c.headline)}</h1>
<p style="margin:0;font-family:${SERIF};font-size:15.5px;line-height:1.8;color:#4a3f32;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 30px 6px;">
<div style="border-top:3px double #cbbd9f;border-bottom:3px double #cbbd9f;padding:18px 0 16px;text-align:center;">
<div style="font-family:${SERIF};font-size:11px;letter-spacing:0.26em;text-transform:uppercase;color:${mute};margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: ink, font: SERIF, weight: 400, fs: c.otp.length >= 8 ? 32 : 44, ls: "0.3em" })}
<div style="margin-top:8px;font-family:${SERIF};font-size:13px;font-style:italic;color:${mute};">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td align="center" style="padding:18px 30px 2px;"><a href="${e(c.website)}" style="font-family:${SERIF};font-size:15px;font-style:italic;color:${a};text-decoration:none;border-bottom:1px solid ${a};padding-bottom:2px;">${e(c.cta)} &rarr;</a></td></tr>` : ""}
<tr><td style="padding:22px 30px 6px;">${warn(c, { bg: "#f8f1e0", border: "1px solid #e3d6b8", ink: "#6b5a3a", radius: "2px", font: SERIF, fs: 13 })}</td></tr>
<tr><td style="padding:14px 30px 26px;">${footer(c, { ink: mute, strong: ink, link: a, font: SERIF, fs: 12 })}</td></tr>
</table></td></tr>`),
        "28px 12px"
    );
};

// =====================================================================
// 23. SOFT PASTEL — pastel blob header, rounded tiles in rotating colours
// =====================================================================
const soft = c => {
    const ink = "#1e1b4b";
    const tiles = ["#e0e7ff", "#fce7f3", "#dcfce7", "#fef3c7", "#e0f2fe", "#ede9fe", "#ffe4e6", "#ccfbf1"];
    return doc(
        c, "#eef2ff", SANS,
        card(520, "background:#ffffff;border-radius:34px;overflow:hidden;box-shadow:0 18px 40px rgba(99,102,241,0.14);", `
<tr><td align="center" bgcolor="#e0e7ff" style="background:#e0e7ff;background-image:linear-gradient(135deg,#e0e7ff 0%,#fce7f3 55%,#ffedd5 100%);padding:34px 24px 26px;">
${logos(c, { s: 58, r: "50%", bd: "3px solid #ffffff", js: 34, jbd: "3px solid #ffffff", gap: 6 })}
<div style="margin-top:14px;font-size:15px;font-weight:800;color:${ink};">${e(c.company)} <span style="font-weight:500;color:#6366f1;">&amp; Email Sender</span></div>
<div style="margin-top:3px;font-size:12px;color:#6b7280;">${e(c.domain)}</div>
</td></tr>
<tr><td align="center" style="padding:26px 28px 6px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:6px 14px;border-radius:999px;background:#fef3c7;font-size:11.5px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:#92400e;">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.3;font-weight:800;color:${ink};">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#5b6176;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 12px 4px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#6366f1;margin-bottom:12px;">${e(c.codeLabel)}</div>
${digitCells(c, { colors: tiles, color: ink, border: "0", radius: "16px", font: SANS, k: 1 })}
<div style="margin-top:12px;font-size:12.5px;color:#6b7280;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:18px 28px 2px;">${button(c, { bg: ink, radius: "999px", pad: "13px 30px" })}</td></tr>` : ""}
<tr><td style="padding:22px 28px 18px;">${warn(c, { bg: "#fffbeb", border: "1px solid #fde68a", ink: "#92400e", radius: "20px" })}</td></tr>
<tr><td style="padding:14px 28px 26px;">${footer(c, { ink: "#8a8fa3", strong: ink, link: "#6366f1" })}</td></tr>`),
        "28px 14px"
    );
};

// =====================================================================
// 24. BRUTAL BOLD — thick black outlines, hard shadows, loud accent block
// =====================================================================
const brutal = c => {
    const a = c.accent;
    const k = "#111111";
    const yellow = "#ffe66d";
    return doc(
        c, yellow, SANS,
        card(540, `background:#ffffff;border:3px solid ${k};box-shadow:8px 8px 0 ${k};`, `
<tr><td bgcolor="${a}" style="background:${a};padding:22px 24px;border-bottom:3px solid ${k};">
${logos(c, { s: 46, r: "0", bd: `3px solid ${k}`, js: 32, jbd: `3px solid ${k}`, gap: 8, align: "left" })}
<div style="margin-top:12px;font-size:13px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;text-shadow:2px 2px 0 ${k};">${e(c.company)} + Email Sender</div>
</td></tr>
<tr><td style="padding:24px 24px 6px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:5px 10px;background:${k};font-size:11.5px;font-weight:900;letter-spacing:0.08em;text-transform:uppercase;color:${yellow};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:28px;line-height:1.15;font-weight:900;text-transform:uppercase;color:${k};letter-spacing:-0.01em;">${e(c.headline)}</h1>
<p style="margin:0;font-size:15px;line-height:1.65;font-weight:500;color:#222222;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 24px 8px;">
<div style="background:${yellow};border:3px solid ${k};box-shadow:5px 5px 0 ${k};padding:16px 12px;text-align:center;">
<div style="font-size:11.5px;font-weight:900;letter-spacing:0.14em;text-transform:uppercase;color:${k};margin-bottom:6px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: k, fs: c.otp.length >= 8 ? 32 : 44, weight: 900, ls: "0.16em" })}
</div>
<div style="margin-top:14px;font-size:13px;font-weight:700;color:${k};">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:14px 24px 4px;">${button(c, { bg: k, ink: "#ffffff", radius: "0", upper: true, weight: 900, fs: 13, pad: "13px 24px", align: "left", margin: "0", td: `box-shadow:4px 4px 0 ${a};` })}</td></tr>` : ""}
<tr><td style="padding:22px 24px 18px;">${warn(c, { bg: "#ff90e8", border: `3px solid ${k}`, ink: k, radius: "0", fs: 12.5 })}</td></tr>
<tr><td bgcolor="${k}" style="background:${k};padding:16px 24px 20px;">${footer(c, { ink: "#cccccc", strong: "#ffffff", link: yellow, align: "left" })}</td></tr>`),
        "30px 18px"
    );
};

const RENDERERS = {
    modern,
    minimal,
    corporate,
    dark,
    tech,
    chat,
    banking,
    ecommerce,
    education,
    research,
    healthcare,
    gaming,
    crypto,
    food,
    realestate,
    legal,
    aurora,
    sunset,
    neon,
    terminal,
    ticket,
    editorial,
    soft,
    brutal
};

/**
 * Render the OTP email HTML for one theme.
 * ctx = { company, domain, website, logo, senderLogo, join, accent, headline, body,
 *         cta, codeLabel, badge, note, otp, mins, support, subject, preheader }
 * Every text value is plain (unescaped); escaping happens here.
 */
export function renderThemeHtml(themeId, ctx) {
    const fn = RENDERERS[themeId] || RENDERERS.modern;
    const accent = /^#[0-9a-fA-F]{6}$/.test(String(ctx.accent || "").trim()) ? String(ctx.accent).trim() : "#1a6dff";
    const mins = Number(ctx.mins) || 5;
    return fn({
        ...ctx,
        accent,
        mins,
        otp: String(ctx.otp ?? ""),
        codeLabel: ctx.codeLabel || "One-time verification code",
        badge: ctx.badge || "",
        note: ctx.note || "",
        cta: ctx.cta || "",
        support: ctx.support || ""
    });
}
