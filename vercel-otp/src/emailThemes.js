// =====================================================================
// Email Sender — OTP email themes (12 unique designs)
//
// Pure ES module: no Node or browser APIs, so the SAME file is used by
//   • backend/src/services/emailThemes.js      (sends the real email)
//   • vercel-otp/src/emailThemes.js            (Vercel OTP endpoint)
//   • frontend/src/lib/emailThemes.js          (Template Studio live preview)
// Keep the three copies identical.
//
// Email clients only understand a small CSS subset, so every theme uses
// table layout + inline styles, with a solid colour fallback next to each
// gradient. Each theme has its own layout (not just a recolour).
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
// Theme catalogue (used by the Template Studio picker and API validation)
// ---------------------------------------------------------------------
export const THEMES = [
    { id: "modern", label: "Modern", desc: "Gradient header", icon: "sparkles", tone: "brand" },
    { id: "minimal", label: "Minimal", desc: "Clean & airy", icon: "layers", tone: "green" },
    { id: "corporate", label: "Corporate", desc: "Executive navy", icon: "shield", tone: "brand" },
    { id: "dark", label: "Dark", desc: "Glowing digits on slate", icon: "moon", tone: "orange" },
    { id: "aurora", label: "Aurora", desc: "Violet-to-cyan, round digits", icon: "globe", tone: "brand" },
    { id: "sunset", label: "Sunset", desc: "Warm curve & code pill", icon: "sun", tone: "orange" },
    { id: "neon", label: "Neon", desc: "Cyber glow outlines", icon: "bolt", tone: "green" },
    { id: "terminal", label: "Terminal", desc: "Hacker console window", icon: "terminal", tone: "green" },
    { id: "ticket", label: "Ticket", desc: "Boarding-pass stub", icon: "award", tone: "orange" },
    { id: "editorial", label: "Editorial", desc: "Serif paper letter", icon: "fileText", tone: "brand" },
    { id: "soft", label: "Soft", desc: "Pastel rounded tiles", icon: "mail", tone: "green" },
    { id: "brutal", label: "Brutal", desc: "Bold black outlines", icon: "grid", tone: "orange" }
];
export const THEME_IDS = THEMES.map(t => t.id);
export const isTheme = id => THEME_IDS.includes(id);

// ---------------------------------------------------------------------
// Shared building blocks
// ---------------------------------------------------------------------
const img = (src, alt, s, css = "") =>
    `<img src="${e(src)}" alt="${e(alt)}" width="${s}" height="${s}" style="display:block;width:${s}px;height:${s}px;object-fit:cover;border:0;outline:none;${css}">`;

// round gradient badge between the two logos (hosted PNG; "&" if blocked)
const joinBadge = (c, s, bd) =>
    `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td width="${s}" height="${s}" align="center" valign="middle" bgcolor="#1a6dff" style="width:${s}px;height:${s}px;border-radius:${s / 2}px;background:#1a6dff;background-image:linear-gradient(135deg,#1a6dff 0%,#19b4ff 55%,#ff7a1a 100%);border:${bd};overflow:hidden;"><img src="${e(c.join)}" alt="&amp;" width="${s}" height="${s}" style="display:block;width:${s}px;height:${s}px;border:0;border-radius:${s / 2}px;color:#ffffff;font-size:${Math.round(s / 2)}px;font-weight:800;text-align:center;"></td></tr></table>`;

// [Company logo] (handshake) [Email Sender logo]
const logos = (c, o = {}) => {
    const { s = 44, r = "12px", bd = "2px solid rgba(255,255,255,0.85)", js = 36, jbd = "2px solid #ffffff", gap = 10, align = "center", bg = "#ffffff" } = o;
    const imgCss = `border-radius:${r};background:${bg};border:${bd};`;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0"${align === "left" ? "" : ' align="center"'} style="margin:0 ${align === "left" ? "0" : "auto"};"><tr>
<td valign="middle">${img(c.logo, c.company, s, imgCss)}</td>
<td valign="middle" style="padding:0 ${gap}px;">${joinBadge(c, js, jbd)}</td>
<td valign="middle">${img(c.senderLogo, "Email Sender", s, imgCss)}</td>
</tr></table>`;
};

// digit sizes shrink for 8-digit codes so they never overflow a phone screen
const sz = (n, k = 1) => {
    const base = n >= 8 ? { w: 32, h: 44, fs: 22, gap: 4 } : n >= 6 ? { w: 44, h: 54, fs: 28, gap: 6 } : { w: 54, h: 64, fs: 32, gap: 8 };
    return { w: Math.round(base.w * k), h: Math.round(base.h * k), fs: Math.round(base.fs * k), gap: base.gap };
};

// one table cell per digit
const digitCells = (c, o = {}) => {
    const d = sz(c.otp.length, o.k || 1);
    const { bg = "#ffffff", color = "#111111", border = "1px solid #dddddd", radius = "10px", font = MONO, extra = "", colors = null } = o;
    return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:0 auto;"><tr>${[...c.otp]
        .map((ch, i) => {
            const b = colors ? colors[i % colors.length] : bg;
            return `${i ? `<td style="width:${d.gap}px;font-size:0;line-height:0;">&nbsp;</td>` : ""}<td align="center" valign="middle" bgcolor="${b}" width="${d.w}" height="${d.h}" style="width:${d.w}px;height:${d.h}px;background:${b};border:${border};border-radius:${radius};font-family:${font};font-size:${d.fs}px;line-height:${d.h}px;font-weight:800;color:${color};${extra}">${e(ch)}</td>`;
        })
        .join("")}</tr></table>`;
};

// big plain code (letter-spaced text)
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

// outer document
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
// 1. MODERN — gradient header, dashed code box, filled button
// =====================================================================
const modern = c => {
    const a = c.accent;
    const grad = `linear-gradient(135deg,${a} 0%,#19c3ff 55%,#ff7a1a 100%)`;
    return doc(
        c, "#f1f5fb", SANS,
        card(540, "background:#ffffff;border:1px solid #e2e8f4;border-radius:22px;overflow:hidden;box-shadow:0 12px 32px rgba(10,30,80,0.08);", `
<tr><td align="center" bgcolor="${a}" style="background:${a};background-image:${grad};padding:28px 26px;">
${logos(c, { s: 46 })}
<div style="margin-top:14px;font-size:16px;font-weight:800;color:#ffffff;">${e(c.company)} <span style="opacity:0.8;font-weight:600;">&amp; Email Sender</span></div>
<div style="margin-top:4px;font-size:12px;color:rgba(255,255,255,0.88);">Verified domain: <strong>${e(c.domain)}</strong></div>
</td></tr>
<tr><td style="padding:28px 26px 8px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:5px 12px;border-radius:999px;background:${tint(a, 0.92)};border:1px solid ${tint(a, 0.75)};font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:${a};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;font-weight:800;color:#0b1a33;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.65;color:#5a6b85;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:18px 26px;">
<div style="background:#f5f9ff;border:1.5px dashed ${a};border-radius:16px;padding:22px 16px;text-align:center;">
<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:#5a6b85;margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: a, fs: 36 })}
<div style="margin-top:10px;font-size:12.5px;color:#5a6b85;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:2px 26px 18px;">${button(c, { bg: a, bgImage: `linear-gradient(135deg,${a},${shade(a, 0.25)})` })}</td></tr>` : ""}
<tr><td style="padding:4px 26px 22px;">${warn(c, { bg: "#fff7ed", border: "1px solid #fed7aa", ink: "#9a3412" })}</td></tr>
<tr><td style="padding:16px 26px 22px;border-top:1px solid #e2e8f4;">${footer(c, { ink: "#5a6b85", strong: "#0b1a33", link: a })}</td></tr>`)
    );
};

// =====================================================================
// 2. MINIMAL — white paper, left aligned, hairlines, text link
// =====================================================================
const minimal = c => {
    const a = c.accent;
    return doc(
        c, "#f6f7f9", SANS,
        card(520, "background:#ffffff;border:1px solid #e5e7eb;border-radius:6px;", `
<tr><td style="padding:26px 32px 18px;">
${logos(c, { s: 32, r: "8px", bd: "1px solid #e5e7eb", js: 24, jbd: "1px solid #ffffff", gap: 8, align: "left" })}
</td></tr>
<tr><td style="padding:0 32px;"><div style="height:1px;background:#eceef1;font-size:0;line-height:0;">&nbsp;</div></td></tr>
<tr><td style="padding:26px 32px 6px;">
${c.badge ? `<div style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${a};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.3;font-weight:700;color:#111827;letter-spacing:-0.01em;">${e(c.headline)}</h1>
<p style="margin:0;font-size:15px;line-height:1.7;color:#4b5563;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:22px 32px;">
<div style="border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;padding:20px 0;">
<div style="font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#9ca3af;margin-bottom:8px;">${e(c.codeLabel)}</div>
${plainCode(c, { color: "#111827", align: "left", font: SANS, weight: 700, ls: "0.18em" })}
<div style="margin-top:8px;font-size:13px;color:#6b7280;">${validFor(c)}</div>
</div></td></tr>
${c.cta ? `<tr><td style="padding:0 32px 20px;"><a href="${e(c.website)}" style="font-size:14px;font-weight:600;color:${a};text-decoration:none;border-bottom:1px solid ${a};padding-bottom:1px;">${e(c.cta)} &rarr;</a></td></tr>` : ""}
<tr><td style="padding:0 32px 24px;"><div style="border-left:3px solid ${a};padding:2px 0 2px 12px;font-size:12.5px;line-height:1.6;color:#6b7280;"><strong style="color:#374151;">Security notice:</strong> Never share this code. Neither ${e(c.company)} nor Email Sender will ever ask for it.${c.note ? ` ${e(c.note)}` : ""}</div></td></tr>
<tr><td style="padding:18px 32px 24px;border-top:1px solid #eceef1;">${footer(c, { ink: "#9ca3af", strong: "#6b7280", link: a, align: "left", fs: 11.5 })}</td></tr>`)
    );
};

// =====================================================================
// 3. CORPORATE — navy bar, square corners, ruled code panel
// =====================================================================
const corporate = c => {
    const a = c.accent;
    const navy = "#0b1f3a";
    return doc(
        c, "#e9eef6", SANS,
        card(560, `background:#ffffff;border:1px solid #cdd7e6;border-top:4px solid ${a};border-radius:4px;overflow:hidden;`, `
<tr><td bgcolor="${navy}" style="background:${navy};padding:18px 26px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td align="left" valign="middle">${logos(c, { s: 38, r: "6px", bd: "1px solid rgba(255,255,255,0.35)", js: 28, jbd: "1px solid #ffffff", gap: 8, align: "left" })}</td>
<td align="right" valign="middle" style="font-size:11px;line-height:1.5;color:#9fb3d1;letter-spacing:0.1em;text-transform:uppercase;">Secure verification<br><span style="color:#ffffff;letter-spacing:0;text-transform:none;font-weight:600;">${e(c.domain)}</span></td>
</tr></table></td></tr>
<tr><td style="padding:30px 30px 8px;">
${c.badge ? `<div style="margin:0 0 10px;font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:${a};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:${navy};">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.7;color:#47566e;">${e(c.body)}</p>
</td></tr>
<tr><td style="padding:20px 30px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #cdd7e6;border-radius:4px;overflow:hidden;">
<tr><td bgcolor="#f1f5fb" style="background:#f1f5fb;padding:9px 16px;border-bottom:1px solid #cdd7e6;font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#47566e;">${e(c.codeLabel)}</td></tr>
<tr><td align="center" style="padding:24px 12px 20px;">${plainCode(c, { color: navy, fs: 40 })}</td></tr>
<tr><td bgcolor="#f1f5fb" align="center" style="background:#f1f5fb;padding:9px 16px;border-top:1px solid #cdd7e6;font-size:12px;color:#47566e;">${validFor(c)}</td></tr>
</table></td></tr>
${c.cta ? `<tr><td style="padding:0 30px 20px;">${button(c, { bg: a, radius: "3px", upper: true, fs: 12.5, pad: "13px 28px", align: "left", margin: "0" })}</td></tr>` : ""}
<tr><td style="padding:0 30px 24px;">${warn(c, { bg: "#f6f8fb", border: `1px solid #cdd7e6;border-left:4px solid ${a}`, ink: "#47566e", radius: "3px" })}</td></tr>
<tr><td bgcolor="${navy}" style="background:${navy};padding:18px 26px;">${footer(c, { ink: "#9fb3d1", strong: "#ffffff", link: "#ffffff" })}</td></tr>`)
    );
};

// =====================================================================
// 4. DARK — slate, glowing digit cells, accent top line
// =====================================================================
const dark = c => {
    const a = c.accent;
    const glow = tint(a, 0.35);
    return doc(
        c, "#05080f", SANS,
        card(540, "background:#0c1424;border:1px solid #1d2b45;border-radius:20px;overflow:hidden;", `
<tr><td bgcolor="${a}" style="background:${a};background-image:linear-gradient(90deg,${a},#19c3ff,#ff7a1a);height:4px;font-size:0;line-height:0;">&nbsp;</td></tr>
<tr><td align="center" style="padding:28px 26px 8px;">
${logos(c, { s: 44, bd: "2px solid #26385c", bg: "#0c1424", jbd: "2px solid #0c1424" })}
<div style="margin-top:12px;font-size:14px;font-weight:700;color:#eef4ff;">${e(c.company)} <span style="color:#7f93b8;font-weight:500;">&amp; Email Sender</span></div>
<div style="margin-top:3px;font-size:11.5px;color:#7f93b8;">${e(c.domain)}</div>
</td></tr>
<tr><td align="center" style="padding:18px 26px 6px;">
${c.badge ? `<div style="display:inline-block;margin:0 0 12px;padding:4px 12px;border-radius:999px;border:1px solid #26385c;background:#0a1120;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:${glow};">${e(c.badge)}</div>` : ""}
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800;color:#ffffff;">${e(c.headline)}</h1>
<p style="margin:0;font-size:14.5px;line-height:1.65;color:#94a9c9;">${e(c.body)}</p>
</td></tr>
<tr><td align="center" style="padding:22px 18px 6px;">
<div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#7f93b8;margin-bottom:12px;">${e(c.codeLabel)}</div>
${digitCells(c, { bg: "#060b16", color: glow, border: "1px solid #26385c", radius: "12px", extra: `border-bottom:3px solid ${a};` })}
<div style="margin-top:12px;font-size:12.5px;color:#7f93b8;">${validFor(c)}</div>
</td></tr>
${c.cta ? `<tr><td style="padding:18px 26px 4px;">${button(c, { bg: a, bgImage: `linear-gradient(90deg,${a},#19c3ff)` })}</td></tr>` : ""}
<tr><td style="padding:20px 26px 22px;">${warn(c, { bg: "#2c1a0a", border: "1px solid #6b3a10", ink: "#fdba74" })}</td></tr>
<tr><td style="padding:16px 26px 22px;border-top:1px solid #1d2b45;">${footer(c, { ink: "#7f93b8", strong: "#eef4ff", link: glow })}</td></tr>`)
    );
};

// =====================================================================
// 5. AURORA — violet→cyan, round digit bubbles, pill button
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
// 6. SUNSET — warm gradient with a curved edge, one big code pill
// =====================================================================
const sunset = c => {
    const a = c.accent;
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
// 7. NEON — black, glowing accent outline, monospace labels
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
// 8. TERMINAL — a console window with a $ prompt and output block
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
// 9. TICKET — boarding-pass: accent stub, dashed tear line, code body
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
// 10. EDITORIAL — serif letter on cream paper, double border, rules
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
// 11. SOFT — pastel blob header, rounded tiles in rotating colours
// =====================================================================
const soft = c => {
    const a = c.accent;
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
// 12. BRUTAL — thick black outlines, hard shadows, loud accent block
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

const RENDERERS = { modern, minimal, corporate, dark, aurora, sunset, neon, terminal, ticket, editorial, soft, brutal };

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
