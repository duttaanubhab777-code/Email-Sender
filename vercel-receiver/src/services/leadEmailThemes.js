// =====================================================================
// Email Sender — Contact / Lead Email Themes (Classic + 24 unique designs)
//
// Pure ES module: no Node or browser APIs, so the SAME file is used by
//   • backend/src/services/leadEmailThemes.js          (Render email delivery)
//   • vercel-receiver/src/services/leadEmailThemes.js  (Vercel email delivery)
//   • frontend/src/lib/leadEmailThemes.js              (Send & Embed live preview)
// Keep the three copies identical.
//
// Every theme uses Gmail/Outlook-safe table layout + inline styles + solid
// bgcolor fallbacks, and escapes all untrusted fields.
// =====================================================================

const DEFAULT_LOGO =
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";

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

// ---------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------
const replyHrefFor = c =>
    `mailto:${encodeURIComponent(String(c.rawEmail || "")).replace(/%40/g, "@")}?subject=${encodeURIComponent(`Re: ${String(c.rawSubject || "").replace(/[\r\n]+/g, " ")}`)}`;

const firstWord = name => String(name || "sender").trim().split(/\s+/)[0].slice(0, 26) || "sender";

const logoImg = (c, size = 44, css = "") =>
    `<img src="${e(c.logo)}" width="${size}" height="${size}" alt="Email Sender" style="display:block;width:${size}px;height:${size}px;object-fit:contain;border:0;outline:none;${css}">`;

const doc = (c, bodyBg, font, inner, padding = "24px 12px", bgImage = "") => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${e(c.rawSubject || "New Website Inquiry")}</title>
</head>
<body style="margin:0;padding:0;background:${bodyBg};font-family:${font};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${bodyBg};">${e(c.preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${bodyBg}" style="background:${bodyBg};${bgImage ? `background-image:${bgImage};` : ""}">
<tr><td align="center" style="padding:${padding};">
${inner}
</td></tr>
</table>
</body>
</html>`;

const card = (w, css, rows) =>
    `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:${w}px;${css}">${rows}</table>`;

const metaRows = (c, o = {}) => {
    const {
        bg = "#f8fafc",
        border = "#e2e8f0",
        radius = "12px",
        labelColor = "#64748b",
        valueColor = "#0f172a",
        linkColor = "#1a6dff",
        ipColor = "#059669",
        subjectColor = valueColor,
        font = SANS,
        mono = MONO
    } = o;
    const row = (label, valHtml, last = false) => `<tr>
<td valign="top" style="padding:10px 10px 10px 14px;${last ? "" : `border-bottom:1px solid ${border};`}width:29%;font-family:${font};font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${labelColor};">${label}</td>
<td valign="top" style="padding:10px 14px 10px 6px;${last ? "" : `border-bottom:1px solid ${border};`}font-family:${font};font-size:13.5px;line-height:1.5;color:${valueColor};word-break:break-word;overflow-wrap:anywhere;">${valHtml}</td>
</tr>`;

    const sourceHtml = c.source
        ? `<a href="${c.source}" target="_blank" rel="noopener noreferrer" style="color:${linkColor};text-decoration:none;word-break:break-all;">${c.source}</a>`
        : `<span style="color:${labelColor};">Not recorded</span>`;

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${bg}" style="background:${bg};border:1px solid ${border};border-radius:${radius};overflow:hidden;">
${row("Sender", `<strong style="color:${valueColor};">${c.name}</strong>`)}
${row("Email", `<a href="mailto:${c.email}" style="color:${linkColor};text-decoration:none;">${c.email}</a>`)}
${row("Subject", `<strong style="color:${subjectColor};">${c.subject}</strong>`)}
${row("Source", sourceHtml)}
${row("IP", `<span style="font-family:${mono};font-weight:700;color:${ipColor};">${c.ip}</span>`, true)}
</table>`;
};

const replyBtn = (c, o = {}) => {
    const {
        bg = "#1a6dff",
        bgImage = "",
        ink = "#ffffff",
        radius = "12px",
        border = "0",
        pad = "12px 26px",
        fs = 14,
        font = SANS,
        upper = false,
        weight = 700,
        align = "center",
        margin = "0 auto",
        td = ""
    } = o;
    const label = `Reply to ${firstWord(c.rawName)}`;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="${align}" style="margin:${margin};"><tr>
<td align="center" bgcolor="${bg}" style="background:${bg};${bgImage ? `background-image:${bgImage};` : ""}border-radius:${radius};border:${border};${td}">
<a href="${e(c.replyHref)}" style="display:inline-block;padding:${pad};font-family:${font};font-size:${fs}px;font-weight:${weight};color:${ink};text-decoration:none;border-radius:${radius};${upper ? "text-transform:uppercase;letter-spacing:0.08em;" : ""}">${e(label)}</a>
</td></tr></table>`;
};

const brandFooter = (c, o = {}) => {
    const { ink = "#64748b", strong = "#0f172a", accent = "#ff7a1a", align = "center", font = SANS, fs = 12 } = o;
    return `<div style="font-family:${font};font-size:${fs}px;line-height:1.6;color:${ink};text-align:${align};">
<div>Powered by <strong style="color:${strong};">Email <span style="color:${accent};">Sender</span></strong></div>
<div style="margin-top:3px;opacity:0.85;">Pressing Reply sends your answer straight to ${c.email}.</div>
</div>`;
};

// =====================================================================
// 0. CLASSIC — Signature Email Sender dark navy + blue-to-orange gradient
// =====================================================================
const classic = c => {
    const grad = "linear-gradient(100deg, #1d6dff 0%, #19b4ff 40%, #ff7a1a 100%)";
    return doc(
        c, "#060d1c", SANS,
        card(560, "background:#0c1830;border:1px solid #1d3a6b;border-radius:20px;overflow:hidden;", `
<tr><td align="center" bgcolor="#1d6dff" style="background:${grad};background-color:#1d6dff;padding:30px 22px 26px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>
<td align="center" bgcolor="#ffffff" style="width:76px;height:76px;background:#ffffff;border-radius:38px;box-shadow:0 8px 22px rgba(0,0,0,0.25);">${logoImg(c, 56, "margin:0 auto;")}</td>
</tr></table>
<h1 style="margin:16px 0 0;font-size:24px;line-height:1.25;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">New Website Inquiry</h1>
<p style="margin:6px 0 0;font-size:14px;line-height:1.5;color:rgba(255,255,255,0.9);">You've got a fresh message waiting for you.</p>
</td></tr>
<tr><td style="padding:24px 22px 8px;">
${metaRows(c, { bg: "#0f2040", border: "#1d3a6b", radius: "14px", labelColor: "#93a9cf", valueColor: "#ffffff", linkColor: "#7ab8ff", ipColor: "#00ed64", subjectColor: "#ffb347" })}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:18px;"><tr>
<td width="4" bgcolor="#1d6dff" style="width:4px;background:#1d6dff;background-image:linear-gradient(180deg,#1d6dff,#ff7a1a);border-radius:4px 0 0 4px;font-size:0;line-height:0;">&nbsp;</td>
<td bgcolor="#0f2040" style="background:#0f2040;border:1px solid #1d3a6b;border-left:none;border-radius:0 14px 14px 0;padding:18px 20px;">
<p style="margin:0 0 8px;font-size:11px;font-weight:800;letter-spacing:1.6px;text-transform:uppercase;color:#ffb347;">Message</p>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#eaf2ff;white-space:pre-wrap;word-break:break-word;">${c.message}</p>
</td></tr></table>
<div style="height:20px;line-height:20px;font-size:0;">&nbsp;</div>
${replyBtn(c, { bg: "#1d6dff", bgImage: grad, radius: "12px", pad: "13px 28px" })}
</td></tr>
<tr><td style="padding:18px 22px 0;"><div style="height:3px;border-radius:3px;background:#1d6dff;background-image:${grad};font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:18px 22px 22px;">${brandFooter(c, { ink: "#93a9cf", strong: "#ffffff", accent: "#ff7a1a" })}</td></tr>`)
    );
};

// =====================================================================
// 1. MODERN SAAS — vibrant hero gradient, rounded cards & pill CTA
// =====================================================================
const modern = c => {
    const grad = "linear-gradient(135deg,#124bb5 0%,#1a6dff 48%,#19c3ff 82%,#ff7a1a 100%)";
    return doc(
        c, "#edf2fb", SANS,
        card(550, "background:#ffffff;border:1px solid #dbe4f3;border-radius:24px;overflow:hidden;box-shadow:0 18px 42px rgba(15,35,90,0.1);", `
<tr><td align="center" bgcolor="#1a6dff" style="background:#1a6dff;background-image:${grad};padding:28px 24px 24px;">
<div style="display:inline-block;margin:0 0 12px;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.34);font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#ffffff;">New Contact Lead</div>
<div style="width:54px;height:54px;margin:0 auto;border-radius:16px;background:#ffffff;padding:7px;box-sizing:border-box;">${logoImg(c, 40, "margin:0 auto;")}</div>
<h1 style="margin:12px 0 4px;font-size:23px;line-height:1.25;font-weight:800;color:#ffffff;letter-spacing:-0.02em;">${c.subject}</h1>
<div style="font-size:12.5px;color:rgba(255,255,255,0.9);">From <strong>${c.name}</strong> &middot; ${c.email}</div>
</td></tr>
<tr><td style="padding:22px 22px 10px;">
${metaRows(c, { bg: "#f8faff", border: "#e2eaf8", radius: "16px", labelColor: "#5a6b85", valueColor: "#0b1a33", linkColor: "#1a6dff", ipColor: "#059669", subjectColor: "#124bb5" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#f3f7ff;border:1.5px solid #cfe0ff;border-radius:16px;padding:18px 20px;">
<div style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.14em;color:#124bb5;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#1e293b;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div>
</td></tr>
<tr><td style="padding:2px 22px 22px;">${replyBtn(c, { bg: "#1a6dff", bgImage: "linear-gradient(135deg,#1a6dff,#124bb5)", radius: "999px", pad: "13px 28px" })}</td></tr>
<tr><td bgcolor="#f8faff" style="background:#f8faff;padding:16px 22px 20px;border-top:1px solid #e4ecf8;">${brandFooter(c, { ink: "#5a6b85", strong: "#0b1a33", accent: "#1a6dff" })}</td></tr>`)
    );
};

// =====================================================================
// 2. MINIMAL CLEAN — Swiss paper, hairline rules & left accent strip
// =====================================================================
const minimal = c => doc(
    c, "#f4f5f7", SANS,
    card(536, "background:#ffffff;border:1px solid #e5e7eb;border-top:3px solid #1a6dff;border-radius:8px;", `
<tr><td style="padding:22px 26px 14px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 34, "border-radius:8px;")}</td>
<td align="right" valign="middle" style="font-family:${MONO};font-size:11px;color:#9ca3af;">NEW INQUIRY</td>
</tr></table></td></tr>
<tr><td style="padding:0 26px;"><div style="height:1px;background:#eef0f3;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:22px 26px 10px;">
<div style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#1a6dff;">From ${c.name}</div>
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#111827;letter-spacing:-0.02em;">${c.subject}</h1>
${metaRows(c, { bg: "#fafafa", border: "#eceef2", radius: "8px", labelColor: "#6b7280", valueColor: "#111827", linkColor: "#1a6dff", ipColor: "#047857" })}
</td></tr>
<tr><td style="padding:14px 26px 18px;">
<div style="border-left:4px solid #1a6dff;background:#f9fafb;padding:16px 18px;border-radius:0 8px 8px 0;">
<div style="font-size:10.5px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#6b7280;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.72;color:#374151;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:0 26px 22px;"><a href="${e(c.replyHref)}" style="font-size:14px;font-weight:700;color:#1a6dff;text-decoration:none;border-bottom:1.5px solid #1a6dff;padding-bottom:2px;">Reply to ${e(firstWord(c.rawName))} &rarr;</a></td></tr>
<tr><td bgcolor="#fafafa" style="background:#fafafa;padding:16px 26px 20px;border-top:1px solid #eef0f3;">${brandFooter(c, { ink: "#9ca3af", strong: "#374151", accent: "#1a6dff", align: "left", fs: 11.5 })}</td></tr>`)
);

// =====================================================================
// 3. CORPORATE EXECUTIVE — navy crest, gold trim, formal audit box
// =====================================================================
const corporate = c => {
    const navy = "#091b34";
    const gold = "#d4a64a";
    return doc(
        c, "#e6ecf5", SANS,
        card(564, `background:#ffffff;border:1px solid #c9d5e6;border-top:5px solid ${gold};border-radius:6px;overflow:hidden;box-shadow:0 12px 30px rgba(9,27,52,0.1);`, `
<tr><td bgcolor="${navy}" style="background:${navy};background-image:linear-gradient(135deg,#071426 0%,#0f294d 100%);padding:20px 24px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 38, `border-radius:8px;background:#ffffff;padding:3px;border:1.5px solid ${gold};`)}</td>
<td align="right" valign="middle" style="font-size:10.5px;line-height:1.5;color:#9eb5d6;letter-spacing:0.12em;text-transform:uppercase;">Executive Dispatch<br><span style="color:#ffffff;letter-spacing:0;text-transform:none;font-size:12.5px;font-weight:700;">Contact Inquiry</span></td>
</tr></table></td></tr>
<tr><td bgcolor="#f4f7fc" style="background:#f4f7fc;padding:9px 24px;border-bottom:1px solid #dce5f2;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#47566e;">
<span style="color:#1a6dff;">&#9679;</span>&nbsp; Official Inbound Lead &nbsp;&middot;&nbsp; ${c.name}
</td></tr>
<tr><td style="padding:22px 24px 10px;">
<h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;font-weight:800;color:${navy};">${c.subject}</h1>
${metaRows(c, { bg: "#f8fafd", border: "#c9d5e6", radius: "6px", labelColor: "#47566e", valueColor: navy, linkColor: "#1d4ed8", ipColor: "#047857" })}
</td></tr>
<tr><td style="padding:12px 24px 18px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1.5px solid #c9d5e6;border-radius:6px;overflow:hidden;">
<tr><td bgcolor="#eef3fa" style="background:#eef3fa;padding:9px 16px;border-bottom:1px solid #c9d5e6;font-size:11px;font-weight:800;letter-spacing:0.15em;text-transform:uppercase;color:${navy};">Message Body</td></tr>
<tr><td style="padding:16px;background:#ffffff;font-size:14.5px;line-height:1.72;color:#334155;white-space:pre-wrap;word-break:break-word;">${c.message}</td></tr>
</table></td></tr>
<tr><td style="padding:0 24px 22px;">${replyBtn(c, { bg: navy, radius: "4px", upper: true, fs: 12.5, pad: "12px 24px", align: "left", margin: "0", border: `1px solid ${gold}` })}</td></tr>
<tr><td bgcolor="${navy}" style="background:${navy};padding:16px 24px;border-top:2px solid ${gold};">${brandFooter(c, { ink: "#9eb5d6", strong: "#ffffff", accent: "#f6d78c", align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 4. DARK OBSIDIAN — obsidian slate, luminous accent bar, crisp dark UI
// =====================================================================
const dark = c => doc(
    c, "#04070e", SANS,
    card(548, "background:#0b1222;border:1px solid #1e2d4d;border-radius:22px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.55);", `
<tr><td bgcolor="#1a6dff" style="background:#1a6dff;background-image:linear-gradient(90deg,#1a6dff,#19c3ff,#ff7a1a);height:5px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td align="center" bgcolor="#0f182d" style="background:#0f182d;padding:24px 22px 20px;border-bottom:1px solid #1b2a47;">
<div style="width:52px;height:52px;margin:0 auto;border-radius:14px;background:#0b1222;border:2px solid #1a6dff;padding:6px;box-sizing:border-box;">${logoImg(c, 36, "margin:0 auto;")}</div>
<h1 style="margin:12px 0 4px;font-size:21px;line-height:1.3;font-weight:800;color:#ffffff;">${c.subject}</h1>
<div style="font-size:12px;color:#7f95bc;font-family:${MONO};">${c.name} &lt;${c.email}&gt;</div>
</td></tr>
<tr><td style="padding:20px 22px 10px;">
${metaRows(c, { bg: "#060b16", border: "#223457", radius: "14px", labelColor: "#7f95bc", valueColor: "#f1f6ff", linkColor: "#70b5ff", ipColor: "#34d399", subjectColor: "#93c5fd" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#060b16;border:1px solid #223457;border-bottom:3px solid #1a6dff;border-radius:14px;padding:18px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#7f95bc;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#dbeafe;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 22px;">${replyBtn(c, { bg: "#1a6dff", bgImage: "linear-gradient(90deg,#1a6dff,#19c3ff)", radius: "12px" })}</td></tr>
<tr><td bgcolor="#080e1b" style="background:#080e1b;padding:16px 22px 20px;border-top:1px solid #1b2a47;">${brandFooter(c, { ink: "#7f95bc", strong: "#eef4ff", accent: "#70b5ff" })}</td></tr>`)
);

// =====================================================================
// 5. TECH & SOFTWARE — IDE tab bar + JSON payload + cyan message console
// =====================================================================
const tech = c => {
    const cyan = "#38bdf8";
    return doc(
        c, "#070b14", SANS,
        card(564, "background:#0f172a;border:1px solid #1e293b;border-radius:14px;overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,0.45);", `
<tr><td bgcolor="#0b1120" style="background:#0b1120;padding:0;border-bottom:1px solid #1e293b;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td bgcolor="#0f172a" style="background:#0f172a;padding:11px 16px;border-right:1px solid #1e293b;border-top:2px solid ${cyan};font-family:${MONO};font-size:11.5px;font-weight:700;color:${cyan};white-space:nowrap;">lead.payload.json</td>
<td align="right" style="padding:11px 16px;font-family:${MONO};font-size:10.5px;color:#10b981;font-weight:700;">&#9679; 202 RECEIVED</td>
</tr></table></td></tr>
<tr><td style="padding:20px 22px 8px;">
<h1 style="margin:0 0 6px;font-size:21px;line-height:1.3;font-weight:800;color:#f8fafc;">${c.subject}</h1>
<div style="font-family:${MONO};font-size:12px;color:#94a3b8;">sender: ${c.name} (${c.email})</div>
</td></tr>
<tr><td style="padding:12px 22px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#020617;border:1px solid #1e3a5f;border-radius:10px;overflow:hidden;">
<tr><td style="padding:12px 16px;border-bottom:1px solid #1e293b;font-family:${MONO};font-size:12px;line-height:1.75;color:#94a3b8;word-break:break-word;">
<span style="color:#64748b;">1</span>&nbsp;&nbsp;{<br>
<span style="color:#64748b;">2</span>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#7dd3fc;">"name"</span>: <span style="color:#86efac;">"${c.name}"</span>,<br>
<span style="color:#64748b;">3</span>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#7dd3fc;">"email"</span>: <span style="color:#86efac;">"${c.email}"</span>,<br>
<span style="color:#64748b;">4</span>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#7dd3fc;">"source"</span>: <span style="color:#fbbf24;">"${c.source || "Not recorded"}"</span>,<br>
<span style="color:#64748b;">5</span>&nbsp;&nbsp;&nbsp;&nbsp;<span style="color:#7dd3fc;">"ip"</span>: <span style="color:#f472b6;">"${c.ip}"</span><br>
<span style="color:#64748b;">6</span>&nbsp;&nbsp;}
</td></tr>
<tr><td style="padding:16px;background:#081022;">
<div style="font-family:${MONO};font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">// MESSAGE CONTENT</div>
<div style="font-family:${SANS};font-size:14px;line-height:1.7;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr>
</table></td></tr>
<tr><td style="padding:4px 22px 20px;">${replyBtn(c, { bg: "#1a6dff", bgImage: "linear-gradient(90deg,#1a6dff,#0284c7)", radius: "8px", font: MONO, fs: 12.5, align: "left", margin: "0" })}</td></tr>
<tr><td bgcolor="#090e1a" style="background:#090e1a;padding:14px 22px;border-top:1px solid #1e293b;">${brandFooter(c, { ink: "#64748b", strong: "#e2e8f0", accent: cyan, font: MONO, fs: 11, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 6. REAL-TIME CHAT — live messaging bubbles with ✓✓ ticks
// =====================================================================
const chat = c => doc(
    c, "#e8eef5", SANS,
    card(520, "background:#ffffff;border:1px solid #d7e2ee;border-radius:26px;overflow:hidden;box-shadow:0 16px 38px rgba(15,40,80,0.1);", `
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:16px 20px;border-bottom:1px solid #e6edf5;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 36, "border-radius:50%;border:2px solid #e2e8f0;")}</td>
<td align="right" valign="middle">
<div style="font-size:14px;font-weight:800;color:#0f172a;">${c.name}</div>
<div style="font-size:11.5px;font-weight:700;color:#10b981;">&#9679; New Contact Message</div>
</td></tr></table></td></tr>
<tr><td bgcolor="#f2f6fb" style="background:#f2f6fb;padding:18px 16px;">
<div style="text-align:center;margin-bottom:12px;"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:#e2e8f0;font-size:10.5px;font-weight:700;color:#475569;">TODAY &middot; WEBSITE INQUIRY</span></div>
<table role="presentation" width="90%" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto 12px 0;"><tr>
<td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:4px 18px 18px 18px;padding:14px 16px;box-shadow:0 2px 8px rgba(15,23,42,0.04);">
<div style="font-size:10.5px;font-weight:800;color:#1a6dff;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">${c.subject}</div>
<div style="font-size:14px;line-height:1.65;color:#1e293b;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr></table>
<table role="presentation" width="88%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 6px auto;"><tr>
<td bgcolor="#1a6dff" style="background:#1a6dff;background-image:linear-gradient(135deg,#1a6dff,#1253cc);border-radius:18px 4px 18px 18px;padding:13px 16px;color:#ffffff;font-size:12.5px;line-height:1.6;">
<div><strong>Email:</strong> <a href="mailto:${c.email}" style="color:#ffffff;text-decoration:underline;">${c.email}</a></div>
<div><strong>IP:</strong> ${c.ip}</div>
${c.source ? `<div style="word-break:break-all;"><strong>Page:</strong> ${c.source}</div>` : ""}
</td></tr></table>
<div style="text-align:right;font-size:11px;font-weight:700;color:#1a6dff;margin-bottom:14px;">&#10003;&#10003; Delivered securely</div>
${replyBtn(c, { bg: "#0f172a", radius: "999px", pad: "11px 24px", fs: 13.5 })}
</td></tr>
<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:14px 20px;border-top:1px solid #e6edf5;">${brandFooter(c, { ink: "#64748b", strong: "#0f172a", accent: "#1a6dff" })}</td></tr>`)
);

// =====================================================================
// 7. BANKING & FINTECH — vault passbook slip & audit strip
// =====================================================================
const banking = c => {
    const navy = "#06192e";
    const gold = "#c89b3c";
    return doc(
        c, "#e4ebf2", SANS,
        card(564, "background:#ffffff;border:1px solid #c6d3e1;border-radius:8px;overflow:hidden;box-shadow:0 12px 30px rgba(6,25,46,0.12);", `
<tr><td bgcolor="${navy}" style="background:${navy};padding:18px 24px;border-bottom:3px solid ${gold};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 38, `border-radius:8px;background:#ffffff;padding:3px;border:1.5px solid ${gold};`)}</td>
<td align="right" valign="middle">
<div style="font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${gold};">Verified Inbox Notice</div>
<div style="font-size:13.5px;font-weight:700;color:#ffffff;margin-top:2px;">Client Inquiry Record</div>
</td></tr></table></td></tr>
<tr><td bgcolor="#fef9ec" style="background:#fef9ec;padding:10px 24px;border-bottom:1px solid #edd99e;font-size:12px;color:#744f0d;">
<strong>Sender Verification:</strong> Originated from IP <strong>${c.ip}</strong>${c.source ? ` via ${c.source}` : ""}.
</td></tr>
<tr><td style="padding:20px 24px 10px;">
<h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;font-weight:800;color:${navy};">${c.subject}</h1>
${metaRows(c, { bg: "#f4f7fb", border: "#cbd5e1", radius: "6px", labelColor: "#64748b", valueColor: navy, linkColor: "#1d4ed8", ipColor: "#047857" })}
</td></tr>
<tr><td style="padding:12px 24px 18px;">
<div style="border:1.5px solid ${navy};border-radius:6px;padding:16px;background:#ffffff;">
<div style="font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">Client Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#1e293b;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:0 24px 20px;">${replyBtn(c, { bg: navy, ink: "#ffffff", border: `1px solid ${gold}`, radius: "5px", pad: "11px 24px", align: "left", margin: "0" })}</td></tr>
<tr><td bgcolor="#f1f5f9" style="background:#f1f5f9;padding:14px 24px;border-top:1px solid #cbd5e1;">${brandFooter(c, { ink: "#475569", strong: navy, accent: gold, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 8. E-COMMERCE STORE — thermal receipt layout & barcode strip
// =====================================================================
const ecommerce = c => doc(
    c, "#f5f2ed", SANS,
    card(524, "background:#ffffff;border:1px solid #e5ddd3;border-top:6px solid #18181b;border-bottom:6px solid #18181b;box-shadow:0 12px 32px rgba(24,24,27,0.09);", `
<tr><td align="center" style="padding:20px 24px 14px;border-bottom:2px dashed #d6cec2;">
${logoImg(c, 42, "margin:0 auto;border-radius:10px;border:1px solid #e5ddd3;")}
<div style="margin-top:8px;font-size:10.5px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:#71717a;">CUSTOMER INQUIRY RECEIPT</div>
<h1 style="margin:8px 0 4px;font-size:21px;line-height:1.28;font-weight:800;color:#18181b;">${c.subject}</h1>
</td></tr>
<tr><td style="padding:16px 24px;border-bottom:2px dashed #d6cec2;">
${metaRows(c, { bg: "#faf8f5", border: "#e5ddd3", radius: "8px", labelColor: "#71717a", valueColor: "#18181b", linkColor: "#ea580c", ipColor: "#047857" })}
<div style="margin-top:14px;background:#18181b;border-radius:12px;padding:16px 18px;color:#ffffff;">
<div style="font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#a1a1aa;margin-bottom:8px;">MESSAGE</div>
<div style="font-size:14px;line-height:1.7;color:#fafafa;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div>
<div style="margin-top:10px;height:6px;background:repeating-linear-gradient(90deg,#18181b 0 3px,transparent 3px 6px,#18181b 6px 8px,transparent 8px 12px);opacity:0.25;"></div>
</td></tr>
<tr><td style="padding:18px 24px;">${replyBtn(c, { bg: "#ea580c", radius: "999px", pad: "12px 28px" })}</td></tr>
<tr><td bgcolor="#faf8f5" style="background:#faf8f5;padding:14px 24px 18px;border-top:1px solid #e5ddd3;">${brandFooter(c, { ink: "#71717a", strong: "#18181b", accent: "#ea580c" })}</td></tr>`)
);

// =====================================================================
// 9. EDUCATION & CAMPUS — ruled notebook paper + green chalkboard note
// =====================================================================
const education = c => {
    const chalk = "#14532d";
    return doc(
        c, "#f3f4ef", SANS,
        card(552, "background:#fffef8;border:1px solid #d9d6c7;border-top:8px solid #d97706;border-radius:10px;overflow:hidden;box-shadow:0 12px 30px rgba(40,35,20,0.09);", `
<tr><td>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td width="14" bgcolor="#fffef8" style="width:14px;border-right:2px solid #fca5a5;">&nbsp;</td>
<td style="padding:22px 22px;">
${logoImg(c, 38, "border-radius:50%;border:2px solid #d97706;")}
<div style="margin-top:8px;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#b45309;">Campus Desk &middot; New Message</div>
<h1 style="margin:8px 0 14px;font-family:${SERIF};font-size:23px;line-height:1.28;font-weight:700;color:#1c1917;">${c.subject}</h1>
${metaRows(c, { bg: "#faf8ee", border: "#e7e5d8", radius: "8px", labelColor: "#78716c", valueColor: "#1c1917", linkColor: "#b45309", ipColor: chalk })}
<div style="margin-top:16px;background:${chalk};border:4px solid #92400e;border-radius:8px;padding:18px;color:#fef9c3;">
<div style="font-family:${MONO};font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#bbf7d0;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.72;color:#fefce8;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div>
<div style="margin-top:18px;">${replyBtn(c, { bg: chalk, radius: "8px", pad: "11px 24px", align: "left", margin: "0" })}</div>
<div style="margin-top:18px;padding-top:14px;border-top:1px solid #e7e5d8;">${brandFooter(c, { ink: "#78716c", strong: "#1c1917", accent: "#d97706", align: "left" })}</div>
</td></tr></table></td></tr>`)
    );
};

// =====================================================================
// 10. RESEARCH & SCIENCE — academic journal abstract & TABLE 1
// =====================================================================
const research = c => {
    const ink = "#0f172a";
    return doc(
        c, "#edf0f4", SERIF,
        card(564, "background:#ffffff;border:1px solid #cbd5e1;", `
<tr><td style="padding:20px 26px 14px;border-bottom:3px double #0f172a;text-align:center;">
<div style="font-family:${MONO};font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#475569;">CORRESPONDENCE BRIEF &middot; EMAIL SENDER</div>
<h1 style="margin:10px 0 4px;font-family:${SERIF};font-size:23px;line-height:1.25;font-weight:700;color:${ink};">${c.subject}</h1>
<div style="font-family:${SERIF};font-size:12.5px;font-style:italic;color:#64748b;">Submitted by ${c.name} (${c.email})</div>
</td></tr>
<tr><td style="padding:18px 26px 8px;">
<div style="font-family:${MONO};font-size:11px;font-weight:700;color:${ink};margin-bottom:6px;">TABLE 1. SUBMISSION METADATA</div>
${metaRows(c, { bg: "#f8fafc", border: "#cbd5e1", radius: "2px", labelColor: "#475569", valueColor: ink, linkColor: "#1d4ed8", ipColor: "#047857", font: MONO })}
</td></tr>
<tr><td style="padding:14px 26px 18px;">
<div style="font-family:${SANS};font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#475569;margin-bottom:6px;">Abstract / Message</div>
<div style="font-family:${SERIF};font-size:15px;line-height:1.78;color:#334155;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr>
<tr><td style="padding:0 26px 20px;">${replyBtn(c, { bg: ink, radius: "2px", font: MONO, fs: 12, align: "left", margin: "0" })}</td></tr>
<tr><td style="padding:14px 26px 20px;border-top:1px solid #cbd5e1;">${brandFooter(c, { ink: "#64748b", strong: ink, accent: "#1a6dff", font: SERIF, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 11. HEALTHCARE & CLINIC — clinical teal accent bar & calm layout
// =====================================================================
const healthcare = c => {
    const teal = "#0d9488";
    return doc(
        c, "#edf7f6", SANS,
        card(550, `background:#ffffff;border:1px solid #cde9e5;border-left:6px solid ${teal};border-radius:14px;overflow:hidden;box-shadow:0 10px 28px rgba(13,148,136,0.09);`, `
<tr><td style="padding:20px 24px 14px;border-bottom:1px solid #e2f2f0;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 38, "border-radius:10px;border:1.5px solid #99f6e4;")}</td>
<td align="right" valign="middle"><span style="display:inline-block;padding:5px 12px;border-radius:999px;background:#ccfbf1;font-size:11px;font-weight:800;color:#0f766e;">&#10010; Care Desk</span></td>
</tr></table></td></tr>
<tr><td style="padding:20px 24px 10px;">
<h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:800;color:#134e4a;">${c.subject}</h1>
${metaRows(c, { bg: "#f7fcfb", border: "#cde9e5", radius: "10px", labelColor: "#527370", valueColor: "#134e4a", linkColor: teal, ipColor: "#0f766e" })}
</td></tr>
<tr><td style="padding:10px 24px 18px;">
<div style="background:#f0fdfa;border:1.5px solid #5eead4;border-radius:12px;padding:18px;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#0f766e;margin-bottom:8px;">Patient / Visitor Message</div>
<div style="font-size:14.5px;line-height:1.72;color:#1e293b;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:0 24px 20px;">${replyBtn(c, { bg: teal, radius: "10px", pad: "12px 26px", align: "left", margin: "0" })}</td></tr>
<tr><td bgcolor="#f7fcfb" style="background:#f7fcfb;padding:14px 24px;border-top:1px solid #e2f2f0;">${brandFooter(c, { ink: "#527370", strong: "#134e4a", accent: teal, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 12. GAMING & ESPORTS — HUD quest-drop card & high-voltage trim
// =====================================================================
const gaming = c => {
    const hot = "#f43f5e";
    return doc(
        c, "#07040f", SANS,
        card(556, "background:#110b22;border:2px solid #4c1d95;border-radius:14px;overflow:hidden;box-shadow:0 0 40px rgba(244,63,94,0.22);", `
<tr><td bgcolor="#1e1038" style="background:#1e1038;padding:10px 18px;border-bottom:2px solid ${hot};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td style="font-family:${MONO};font-size:11px;font-weight:800;color:#fde047;letter-spacing:0.14em;">HUD // INCOMING_MSG</td>
<td align="right" style="font-family:${MONO};font-size:11px;font-weight:800;color:#fb7185;">LIVE DISPATCH</td>
</tr></table></td></tr>
<tr><td align="center" style="padding:20px 22px 12px;background:linear-gradient(180deg,#1d1138 0%,#110b22 100%);">
${logoImg(c, 42, `margin:0 auto;border-radius:10px;border:2px solid ${hot};background:#110b22;padding:4px;`)}
<h1 style="margin:12px 0 4px;font-size:22px;line-height:1.25;font-weight:900;text-transform:uppercase;color:#ffffff;letter-spacing:0.03em;">${c.subject}</h1>
</td></tr>
<tr><td style="padding:8px 22px 10px;">
${metaRows(c, { bg: "#1a1033", border: "#4c1d95", radius: "8px", labelColor: "#a78bfa", valueColor: "#ffffff", linkColor: "#fde047", ipColor: "#34d399", subjectColor: "#fb7185" })}
</td></tr>
<tr><td style="padding:8px 22px 18px;">
<div style="background:#1f123d;border:2px solid ${hot};border-radius:8px;padding:16px 18px;box-shadow:0 4px 0 #881337;">
<div style="font-family:${MONO};font-size:10.5px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#fde047;margin-bottom:8px;">&#9656; MESSAGE &#9666;</div>
<div style="font-size:14.5px;line-height:1.7;color:#ede9fe;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 20px;">${replyBtn(c, { bg: hot, bgImage: `linear-gradient(90deg,${hot},#f97316)`, radius: "6px", upper: true, weight: 900 })}</td></tr>
<tr><td bgcolor="#0a0616" style="background:#0a0616;padding:14px 22px;border-top:1px solid #2e1d52;">${brandFooter(c, { ink: "#8b7bb5", strong: "#ffffff", accent: "#fde047" })}</td></tr>`)
    );
};

// =====================================================================
// 13. CRYPTO & WEB3 — emerald-noir ledger confirmation
// =====================================================================
const crypto = c => {
    const em = "#10b981";
    const mint = "#34d399";
    return doc(
        c, "#020806", MONO,
        card(558, "background:#06120f;border:1px solid #134e3e;border-radius:12px;overflow:hidden;", `
<tr><td bgcolor="#091d18" style="background:#091d18;padding:12px 20px;border-bottom:1px solid #134e3e;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td style="font-family:${MONO};font-size:11px;font-weight:700;color:${mint};">TX // INBOUND_LEAD</td>
<td align="right" style="font-family:${MONO};font-size:11px;color:#6ca392;">CONFIRMED &#9679;</td>
</tr></table></td></tr>
<tr><td style="padding:20px 22px 10px;">
<h1 style="margin:0 0 12px;font-family:${SANS};font-size:21px;line-height:1.3;font-weight:800;color:#ecfdf5;">${c.subject}</h1>
${metaRows(c, { bg: "#031712", border: "#134e3e", radius: "8px", labelColor: "#6ca392", valueColor: "#ecfdf5", linkColor: mint, ipColor: "#6ee7b7", font: MONO })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#031712;border:1px solid #134e3e;border-radius:8px;padding:16px;">
<div style="font-family:${MONO};font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#6ee7b7;margin-bottom:8px;">PAYLOAD DATA</div>
<div style="font-family:${SANS};font-size:14px;line-height:1.7;color:#d1fae5;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:0 22px 20px;">${replyBtn(c, { bg: em, ink: "#022c22", radius: "6px", font: MONO, weight: 800, align: "left", margin: "0" })}</td></tr>
<tr><td style="padding:14px 22px 18px;border-top:1px solid #134e3e;">${brandFooter(c, { ink: "#6ca392", strong: "#ecfdf5", accent: mint, font: MONO, fs: 11, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 14. FOOD & DELIVERY — warm artisan café menu card & kitchen ticket
// =====================================================================
const food = c => {
    const spice = "#c2410c";
    return doc(
        c, "#fdf4eb", SANS,
        card(536, "background:#fffdf9;border:2px solid #ea580c;border-radius:22px;overflow:hidden;box-shadow:0 14px 32px rgba(194,65,12,0.14);", `
<tr><td style="padding:10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1.5px dashed #fb923c;border-radius:16px;">
<tr><td align="center" style="padding:20px 18px 12px;">
<div style="display:inline-block;padding:4px 14px;border-radius:999px;background:#ffedd5;border:1px solid #fdba74;font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${spice};">FRESHLY DELIVERED INQUIRY</div>
<h1 style="margin:12px 0 4px;font-family:${SERIF};font-size:23px;line-height:1.25;font-weight:700;color:#431407;">${c.subject}</h1>
</td></tr>
<tr><td style="padding:8px 18px;">
${metaRows(c, { bg: "#fff7ed", border: "#fed7aa", radius: "10px", labelColor: "#9a3412", valueColor: "#431407", linkColor: spice, ipColor: "#15803d" })}
</td></tr>
<tr><td style="padding:10px 18px 14px;">
<div style="background:#fff7ed;border-top:2px solid #ea580c;border-bottom:2px solid #ea580c;padding:16px;">
<div style="font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:${spice};margin-bottom:6px;">ORDER TICKET // MESSAGE</div>
<div style="font-size:14.5px;line-height:1.7;color:#431407;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:8px 18px 14px;">${replyBtn(c, { bg: "#ea580c", radius: "999px", pad: "12px 28px" })}</td></tr>
<tr><td style="padding:8px 18px 18px;">${brandFooter(c, { ink: "#9a3412", strong: "#431407", accent: spice })}</td></tr>
</table></td></tr>`)
    );
};

// =====================================================================
// 15. REAL ESTATE & LUXURY — obsidian & champagne-gold concierge card
// =====================================================================
const realestate = c => {
    const gold = "#c5a059";
    const charcoal = "#171513";
    return doc(
        c, "#110f0d", SERIF,
        card(548, `background:${charcoal};border:1px solid ${gold};padding:12px;`, `
<tr><td style="border:1px solid rgba(197,160,89,0.45);padding:24px 22px 20px;">
<div style="text-align:center;">
<div style="font-family:${SANS};font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:${gold};margin-bottom:10px;">PRIVATE CONCIERGE INQUIRY</div>
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:24px;line-height:1.25;font-weight:400;color:#ffffff;">${c.subject}</h1>
<div style="width:48px;height:1px;background:${gold};margin:0 auto 18px;"></div>
</div>
${metaRows(c, { bg: "#201d19", border: "rgba(197,160,89,0.35)", radius: "2px", labelColor: gold, valueColor: "#f5ebd6", linkColor: gold, ipColor: "#d6cec0", font: SANS })}
<div style="margin:16px 0 20px;border-top:1px solid ${gold};border-bottom:1px solid ${gold};padding:16px 14px;background:rgba(197,160,89,0.06);">
<div style="font-family:${SANS};font-size:10px;letter-spacing:0.24em;text-transform:uppercase;color:${gold};margin-bottom:8px;">Message</div>
<div style="font-family:${SANS};font-size:14px;line-height:1.75;color:#e7dfd1;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div>
${replyBtn(c, { bg: gold, ink: charcoal, radius: "2px", upper: true, fs: 11.5, weight: 800, pad: "12px 26px" })}
<div style="margin-top:18px;padding-top:14px;border-top:1px solid rgba(197,160,89,0.25);">${brandFooter(c, { ink: "#9c9488", strong: "#f5ebd6", accent: gold, font: SANS })}</div>
</td></tr>`)
    );
};

// =====================================================================
// 16. LEGAL & GOV PORTAL — official dossier & CONFIDENTIAL stamp
// =====================================================================
const legal = c => {
    const slate = "#1e293b";
    return doc(
        c, "#dfe5ec", SERIF,
        card(564, "background:#ffffff;border:2px solid #1e293b;", `
<tr><td bgcolor="#1e293b" style="background:#1e293b;padding:12px 22px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td style="font-family:${SANS};font-size:10.5px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#f8fafc;">OFFICIAL CORRESPONDENCE RECORD</td>
<td align="right" style="font-family:${MONO};font-size:10.5px;color:#cbd5e1;">INBOUND</td>
</tr></table></td></tr>
<tr><td style="padding:18px 24px 12px;border-bottom:1px solid #cbd5e1;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logoImg(c, 36, "border-radius:4px;border:1px solid #94a3b8;")}</td>
<td align="right" valign="middle"><span style="display:inline-block;padding:4px 9px;border:1.5px solid #b91c1c;font-family:${MONO};font-size:10px;font-weight:800;letter-spacing:0.14em;color:#b91c1c;">LOGGED</span></td>
</tr></table></td></tr>
<tr><td style="padding:18px 24px 10px;">
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:21px;line-height:1.3;font-weight:700;color:${slate};">${c.subject}</h1>
<div style="font-family:${SANS};font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${slate};margin-bottom:6px;">I. Sender Particulars</div>
${metaRows(c, { bg: "#f8fafc", border: "#94a3b8", radius: "2px", labelColor: "#475569", valueColor: slate, linkColor: "#1d4ed8", ipColor: "#0f766e", font: SANS })}
</td></tr>
<tr><td style="padding:10px 24px 18px;">
<div style="font-family:${SANS};font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${slate};margin-bottom:6px;">II. Written Statement</div>
<div style="border:2px solid #1e293b;background:#f8fafc;padding:16px;font-family:${SANS};font-size:14px;line-height:1.72;color:#1e293b;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr>
<tr><td style="padding:0 24px 20px;">${replyBtn(c, { bg: slate, radius: "2px", font: SANS, upper: true, fs: 11.5, align: "left", margin: "0" })}</td></tr>
<tr><td bgcolor="#f8fafc" style="background:#f8fafc;padding:14px 24px;border-top:2px solid #1e293b;">${brandFooter(c, { ink: "#475569", strong: slate, accent: "#1a6dff", font: SANS, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 17. TERMINAL HACKER — macOS console window & phosphor green output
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
<td align="center" style="font-family:${MONO};font-size:12px;color:#8b949e;">inbox.sh &mdash; email-sender</td>
<td width="60">&nbsp;</td>
</tr></table></td></tr>
<tr><td style="padding:20px 20px 10px;font-family:${MONO};">
<div style="font-size:12.5px;color:${green};"><span style="color:#8b949e;">$</span> ./receive-lead --from "${c.name}"</div>
<div style="margin-top:10px;font-size:18px;line-height:1.35;font-weight:700;color:#f0f6fc;"># ${c.subject}</div>
<div style="margin-top:14px;">${metaRows(c, { bg: "#161b22", border: "#30363d", radius: "8px", labelColor: "#8b949e", valueColor: "#f0f6fc", linkColor: lime, ipColor: lime, font: MONO })}</div>
</td></tr>
<tr><td style="padding:10px 20px 16px;font-family:${MONO};">
<div style="font-size:11.5px;color:#8b949e;margin-bottom:6px;">&gt; stdout / message</div>
<div style="background:#0b2d16;border:1px solid #238636;border-radius:8px;padding:15px;font-size:13.5px;line-height:1.7;color:#d2fedb;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr>
<tr><td style="padding:2px 20px 16px;">${replyBtn(c, { bg: "#0d1117", ink: lime, border: "1px solid #238636", radius: "6px", font: MONO, fs: 12.5, pad: "10px 18px", align: "left", margin: "0" })}</td></tr>
<tr><td style="padding:12px 20px 18px;border-top:1px solid #21262d;">${brandFooter(c, { ink: "#6e7681", strong: "#c9d1d9", accent: lime, font: MONO, fs: 11, align: "left" })}</td></tr>`)
    );
};

// =====================================================================
// 18. EDITORIAL NEWS — cream broadsheet letter & double borders
// =====================================================================
const editorial = c => {
    const ink = "#2a2118";
    const mute = "#7a6c58";
    return doc(
        c, "#efe8da", SERIF,
        card(544, "background:#fffdf8;border:1px solid #d8ccb4;", `
<tr><td style="padding:10px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:3px double #cbbd9f;">
<tr><td align="center" style="padding:24px 22px 10px;">
<div style="font-family:${SERIF};font-size:11px;letter-spacing:0.26em;text-transform:uppercase;color:${mute};">EMAIL SENDER &middot; DISPATCH</div>
<div style="margin:10px 0 4px;font-size:15px;color:#1a6dff;letter-spacing:0.5em;">&#10086;</div>
<h1 style="margin:6px 0 4px;font-family:${SERIF};font-size:26px;line-height:1.25;font-weight:400;font-style:italic;color:${ink};">${c.subject}</h1>
<div style="font-family:${SERIF};font-size:13px;font-style:italic;color:${mute};">From ${c.name}</div>
</td></tr>
<tr><td style="padding:12px 24px 8px;">
${metaRows(c, { bg: "#faf5e9", border: "#dfd3ba", radius: "2px", labelColor: mute, valueColor: ink, linkColor: "#9a3412", ipColor: "#4a3f32", font: SERIF })}
</td></tr>
<tr><td style="padding:12px 24px 16px;">
<div style="border-top:3px double #cbbd9f;border-bottom:3px double #cbbd9f;padding:16px 4px;font-family:${SERIF};font-size:15.5px;line-height:1.8;color:#4a3f32;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</td></tr>
<tr><td align="center" style="padding:4px 24px 16px;"><a href="${e(c.replyHref)}" style="font-family:${SERIF};font-size:15px;font-style:italic;color:#1a6dff;text-decoration:none;border-bottom:1px solid #1a6dff;padding-bottom:2px;">Reply to ${e(firstWord(c.rawName))} &rarr;</a></td></tr>
<tr><td style="padding:8px 24px 20px;">${brandFooter(c, { ink: mute, strong: ink, accent: "#9a3412", font: SERIF, fs: 12 })}</td></tr>
</table></td></tr>`),
        "24px 12px"
    );
};

// =====================================================================
// 19. AURORA AI — violet→cyan gradient sky & soft lavender card
// =====================================================================
const aurora = c => {
    const g = "linear-gradient(135deg,#1243a8 0%,#7c3aed 48%,#22d3ee 100%)";
    return doc(
        c, "#1e1b4b", SANS,
        card(544, "background:#ffffff;border-radius:28px;overflow:hidden;", `
<tr><td align="center" bgcolor="#7c3aed" style="background:#7c3aed;background-image:${g};padding:28px 22px 26px;">
<div style="width:54px;height:54px;margin:0 auto;border-radius:50%;background:#ffffff;padding:7px;box-sizing:border-box;">${logoImg(c, 40, "margin:0 auto;")}</div>
<div style="margin-top:12px;font-size:11.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.88);">New Inquiry</div>
<h1 style="margin:6px 0 0;font-size:23px;line-height:1.25;font-weight:800;color:#ffffff;">${c.subject}</h1>
</td></tr>
<tr><td style="padding:20px 22px 10px;">
${metaRows(c, { bg: "#faf5ff", border: "#e9d5ff", radius: "16px", labelColor: "#6d28d9", valueColor: "#1e1b4b", linkColor: "#7c3aed", ipColor: "#0e7490" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#f5f3ff;border:1.5px solid #c4b5fd;border-radius:18px;padding:18px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#7c3aed;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#312e81;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 20px;">${replyBtn(c, { bg: "#7c3aed", bgImage: g, radius: "999px", pad: "13px 28px" })}</td></tr>
<tr><td style="padding:14px 22px 22px;border-top:1px solid #f0e9ff;">${brandFooter(c, { ink: "#6b7280", strong: "#4c1d95", accent: "#7c3aed" })}</td></tr>`),
        "24px 12px",
        "linear-gradient(160deg,#1e1b4b 0%,#312e81 50%,#0e7490 100%)"
    );
};

// =====================================================================
// 20. SUNSET SOCIAL — warm coral-violet curved wave header
// =====================================================================
const sunset = c => {
    const g = "linear-gradient(90deg,#ff7a1a 0%,#ff3d71 55%,#8b5cf6 100%)";
    return doc(
        c, "#fff3e8", SANS,
        card(540, "background:#ffffff;border-radius:28px;overflow:hidden;box-shadow:0 14px 34px rgba(255,90,60,0.18);", `
<tr><td align="center" bgcolor="#ff3d71" style="background:#ff3d71;background-image:${g};padding:26px 22px 10px;">
<div style="width:52px;height:52px;margin:0 auto;border-radius:16px;background:#ffffff;padding:6px;box-sizing:border-box;">${logoImg(c, 40, "margin:0 auto;")}</div>
<div style="margin-top:10px;font-size:13px;font-weight:800;color:#ffffff;">New Message from ${c.name}</div>
</td></tr>
<tr><td bgcolor="#ff3d71" style="background:#ff3d71;background-image:${g};padding:0;font-size:0;line-height:0;"><div style="height:22px;background:#ffffff;border-radius:22px 22px 0 0;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:2px 22px 10px;">
<h1 style="margin:0 0 12px;text-align:center;font-size:22px;line-height:1.3;font-weight:800;color:#2b1b17;">${c.subject}</h1>
${metaRows(c, { bg: "#fff6ef", border: "#ffd9bf", radius: "16px", labelColor: "#a8756a", valueColor: "#2b1b17", linkColor: "#e8590c", ipColor: "#0f766e" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#fffaf6;border:1.5px solid #ffd9bf;border-radius:18px;padding:18px;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#e8590c;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#4a352f;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 20px;">${replyBtn(c, { bg: "#ff3d71", bgImage: g, radius: "999px", pad: "12px 28px" })}</td></tr>
<tr><td style="padding:14px 22px 22px;border-top:1px solid #ffe8d6;">${brandFooter(c, { ink: "#a8756a", strong: "#2b1b17", accent: "#e8590c" })}</td></tr>`)
    );
};

// =====================================================================
// 21. NEON CYBER — pitch-black card, glowing border & monospace labels
// =====================================================================
const neon = c => {
    const a = "#00f0ff";
    return doc(
        c, "#000000", MONO,
        card(544, `background:#07070d;border:1px solid ${a};border-radius:14px;box-shadow:0 0 26px rgba(0,240,255,0.28);`, `
<tr><td style="padding:22px 22px 8px;">
<div style="font-family:${MONO};font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:${a};margin-bottom:8px;">// email_sender.lead</div>
<h1 style="margin:0 0 12px;font-family:${SANS};font-size:22px;line-height:1.3;font-weight:800;color:#ffffff;">${c.subject}</h1>
${metaRows(c, { bg: "#0d0d18", border: "#1f2b3d", radius: "8px", labelColor: "#8b8ba7", valueColor: "#ffffff", linkColor: a, ipColor: "#4ade80", font: MONO })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#0d0d18;border:1px solid ${a};border-radius:10px;padding:16px;">
<div style="font-family:${MONO};font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:${a};margin-bottom:8px;">&gt; MESSAGE STREAM</div>
<div style="font-family:${SANS};font-size:14.5px;line-height:1.7;color:#e2e8f0;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 20px;">${replyBtn(c, { bg: "#07070d", ink: a, border: `1px solid ${a}`, radius: "8px", font: MONO, upper: true, fs: 12.5, pad: "12px 24px" })}</td></tr>
<tr><td style="padding:14px 22px 20px;border-top:1px solid #1c1c2e;">${brandFooter(c, { ink: "#6b6b85", strong: "#d4d4ec", accent: a, font: MONO, fs: 11 })}</td></tr>`)
    );
};

// =====================================================================
// 22. TICKET PASS — boarding-pass stub with dashed tear perforation
// =====================================================================
const ticket = c => doc(
    c, "#e8f0fe", SANS,
    card(560, "background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 10px 28px rgba(0,0,0,0.12);", `
<tr><td bgcolor="#1a6dff" style="background:#1a6dff;background-image:linear-gradient(120deg,#1a6dff,#1046ab);padding:18px 22px;border-bottom:2px dashed #ffffff;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td valign="middle">
<div style="font-size:10px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:rgba(255,255,255,0.85);">INQUIRY PASS</div>
<h1 style="margin:4px 0 0;font-size:20px;line-height:1.25;font-weight:800;color:#ffffff;">${c.subject}</h1>
</td>
<td align="right" valign="middle">${logoImg(c, 40, "border-radius:10px;background:#ffffff;padding:3px;")}</td>
</tr></table></td></tr>
<tr><td style="padding:18px 22px 10px;">
${metaRows(c, { bg: "#f4f8ff", border: "#d6e4ff", radius: "12px", labelColor: "#64748b", valueColor: "#111827", linkColor: "#1a6dff", ipColor: "#047857" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;border-bottom:2px dashed #d3d8e0;">
<div style="border:2px solid #1a6dff;border-radius:12px;padding:16px;background:#f8fbff;">
<div style="font-size:10.5px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;color:#1a6dff;margin-bottom:6px;">Message</div>
<div style="font-size:14.5px;line-height:1.7;color:#1f2937;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:16px 22px 10px;">${replyBtn(c, { bg: "#1a6dff", radius: "8px", pad: "11px 24px", fs: 13.5 })}</td></tr>
<tr><td style="padding:8px 22px 18px;">${brandFooter(c, { ink: "#6b7280", strong: "#111827", accent: "#1a6dff" })}</td></tr>`)
);

// =====================================================================
// 23. SOFT PASTEL — dreamy pastel gradient header & friendly pills
// =====================================================================
const soft = c => {
    const ink = "#1e1b4b";
    return doc(
        c, "#eef2ff", SANS,
        card(532, "background:#ffffff;border-radius:30px;overflow:hidden;box-shadow:0 18px 40px rgba(99,102,241,0.14);", `
<tr><td align="center" bgcolor="#e0e7ff" style="background:#e0e7ff;background-image:linear-gradient(135deg,#e0e7ff 0%,#fce7f3 55%,#ffedd5 100%);padding:26px 22px 22px;">
<div style="width:56px;height:56px;margin:0 auto;border-radius:50%;background:#ffffff;padding:7px;box-sizing:border-box;">${logoImg(c, 42, "margin:0 auto;")}</div>
<div style="display:inline-block;margin:12px 0 6px;padding:4px 12px;border-radius:999px;background:#fef3c7;font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#92400e;">New Friendly Note</div>
<h1 style="margin:4px 0 0;font-size:22px;line-height:1.3;font-weight:800;color:${ink};">${c.subject}</h1>
</td></tr>
<tr><td style="padding:18px 22px 10px;">
${metaRows(c, { bg: "#f8f9ff", border: "#e0e7ff", radius: "18px", labelColor: "#6366f1", valueColor: ink, linkColor: "#4f46e5", ipColor: "#059669" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:#fdf2f8;border:1px solid #fbcfe8;border-radius:20px;padding:18px;">
<div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#be185d;margin-bottom:8px;">Message</div>
<div style="font-size:14.5px;line-height:1.72;color:#3b3759;white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:2px 22px 18px;">${replyBtn(c, { bg: ink, radius: "999px", pad: "13px 28px" })}</td></tr>
<tr><td style="padding:10px 22px 22px;">${brandFooter(c, { ink: "#8a8fa3", strong: ink, accent: "#6366f1" })}</td></tr>`)
    );
};

// =====================================================================
// 24. BRUTAL BOLD — thick black borders, hard offset shadow & yellow
// =====================================================================
const brutal = c => {
    const k = "#111111";
    const yellow = "#ffe66d";
    return doc(
        c, yellow, SANS,
        card(544, `background:#ffffff;border:3px solid ${k};box-shadow:8px 8px 0 ${k};`, `
<tr><td bgcolor="#1a6dff" style="background:#1a6dff;padding:20px 22px;border-bottom:3px solid ${k};">
<div style="display:inline-block;padding:4px 10px;background:${k};font-size:11px;font-weight:900;letter-spacing:0.1em;text-transform:uppercase;color:${yellow};margin-bottom:8px;">NEW CONTACT LEAD</div>
<h1 style="margin:0;font-size:25px;line-height:1.18;font-weight:900;text-transform:uppercase;color:#ffffff;text-shadow:2px 2px 0 ${k};">${c.subject}</h1>
</td></tr>
<tr><td style="padding:20px 22px 10px;">
${metaRows(c, { bg: "#ffffff", border: k, radius: "0", labelColor: k, valueColor: k, linkColor: "#1a6dff", ipColor: "#047857" })}
</td></tr>
<tr><td style="padding:10px 22px 18px;">
<div style="background:${yellow};border:3px solid ${k};box-shadow:5px 5px 0 ${k};padding:16px;">
<div style="font-size:11px;font-weight:900;letter-spacing:0.14em;text-transform:uppercase;color:${k};margin-bottom:8px;">MESSAGE</div>
<div style="font-size:14.5px;line-height:1.68;font-weight:600;color:${k};white-space:pre-wrap;word-break:break-word;">${c.message}</div>
</div></td></tr>
<tr><td style="padding:4px 22px 20px;">${replyBtn(c, { bg: k, ink: "#ffffff", radius: "0", upper: true, weight: 900, fs: 13, pad: "13px 24px", align: "left", margin: "0", td: "box-shadow:4px 4px 0 #1a6dff;" })}</td></tr>
<tr><td bgcolor="${k}" style="background:${k};padding:16px 22px 18px;">${brandFooter(c, { ink: "#cccccc", strong: "#ffffff", accent: yellow, align: "left" })}</td></tr>`),
        "26px 14px"
    );
};

const RENDERERS = {
    classic,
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
    terminal,
    editorial,
    aurora,
    sunset,
    neon,
    ticket,
    soft,
    brutal
};

/**
 * Render a Contact / Lead email in one of the 25 Gmail template themes.
 * All text inputs are plain (unescaped); escaping is handled here.
 */
export function renderLeadThemeHtml(themeId, opts = {}) {
    const fn = RENDERERS[themeId] || RENDERERS.classic;
    const rawName = String(opts.senderName ?? "John Doe");
    const rawEmail = String(opts.senderEmail ?? "john@example.com");
    const rawSubject = String(opts.subject ?? "New Website Inquiry");
    const rawMessage = String(opts.message ?? "");
    const rawIp = String(opts.ipAddress || "N/A");
    const rawSource = String(opts.sourceUrl || "");

    const ctx = {
        rawName,
        rawEmail,
        rawSubject,
        name: e(rawName),
        email: e(rawEmail),
        subject: e(rawSubject),
        message: e(rawMessage),
        ip: e(rawIp),
        source: e(rawSource),
        logo: String(opts.logoUrl || DEFAULT_LOGO).trim() || DEFAULT_LOGO,
        preheader: `${rawName}: ${rawMessage.replace(/\s+/g, " ").slice(0, 90)}`,
        replyHref: ""
    };
    ctx.replyHref = replyHrefFor(ctx);
    return fn(ctx);
}
