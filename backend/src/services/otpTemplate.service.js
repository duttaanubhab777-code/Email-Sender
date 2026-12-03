// Co-Branded OTP Email Template Renderer + 1-Click Auto-Generator
// Locked defaults: Co-Branded Collaboration Header ([Company Logo] 🤝 [Email Sender]),
// High-Contrast OTP Box, Mandatory Security Warning, and Verified Collaboration Footer.
// Each flow (sign-up / login / password reset / security verify) gets its OWN copy.

// Images in emails must NOT come from the Render app (it sleeps, and then the picture breaks).
// Defaults: Cloudinary (the same CDN emailTheme.js already uses) and GitHub raw. Both are always on.
const EMAIL_SENDER_LOGO =
    process.env.EMAIL_SENDER_LOGO_URL ||
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";

// Handshake badge shown between the two logos. Email clients (Gmail, Outlook) strip inline SVG,
// so this is a hosted PNG (frontend/public/handshake-badge.png). Best: upload it to Cloudinary and set
// EMAIL_HANDSHAKE_ICON_URL to that link. If the image is blocked/unreachable, a gradient "&" badge shows instead.
const HANDSHAKE_ICON =
    process.env.EMAIL_HANDSHAKE_ICON_URL ||
    "https://raw.githubusercontent.com/duttaanubhab777-code/Email-Sender/main/frontend/public/handshake-badge.png";

const esc = v =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

const safeHex = (color, fallback = "#1a6dff") =>
    /^#[0-9a-fA-F]{6}$/.test(String(color || "").trim())
        ? String(color).trim()
        : fallback;

const interpolate = (str, vars) =>
    String(str || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) =>
        k in vars ? String(vars[k]) : ""
    );

/* ------------------------------------------------------------------ */
/* Flow keys: the API purposes (register, forgot_password, login, verify,
   anything custom) map onto four copy slots.                          */
/* ------------------------------------------------------------------ */
export const COPY_KEYS = ["register", "login", "reset", "verify"];

export const copyKeyFor = purpose => {
    const p = String(purpose || "").toLowerCase();
    if (p === "register") return "register";
    if (p === "login") return "login";
    if (p === "forgot_password" || p === "reset" || p === "forgot-password") return "reset";
    if (p === "verify") return "verify";
    return ""; // custom / test purposes use the base template
};

// Small per-flow details that make each email feel different (locked defaults)
export const FLOW_META = {
    register: {
        badge: "🎉 New account",
        codeLabel: "Email verification code",
        note: "Didn't create an account? You can safely ignore this email."
    },
    login: {
        badge: "🔐 Sign-in",
        codeLabel: "Sign-in code",
        note: "Wasn't you? Someone may know your password. Change it as soon as you can."
    },
    reset: {
        badge: "🔑 Password reset",
        codeLabel: "Password reset code",
        note: "Didn't ask for a reset? Ignore this email and your password stays the same."
    },
    verify: {
        badge: "🛡️ Security check",
        codeLabel: "Security verification code",
        note: "Didn't start this action? Secure your account and contact support."
    }
};

// Options for the "From" display name (the sender name people see in their inbox)
export const FROM_NAME_OPTIONS = [
    "{{companyName}} via Email Sender",
    "{{companyName}}",
    "{{companyName}} Security",
    "{{companyName}} Team",
    "{{companyName}} Verify",
    "{{companyName}} Accounts",
    "{{companyName}} (No-Reply)",
    "Email Sender"
];
export const DEFAULT_FROM_NAME = FROM_NAME_OPTIONS[0];

export const cleanFromName = v =>
    String(v ?? "")
        .replace(/[\r\n"<>\\]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60);

// The sender name for a real email, e.g. "Acme Security"
export function resolveFromName(app) {
    const raw = cleanFromName(app?.template?.fromName) || DEFAULT_FROM_NAME;
    const name = interpolate(raw, { companyName: app?.companyName || "" })
        .replace(/\s+/g, " ")
        .trim();
    return name.slice(0, 78) || `${app?.companyName || "Email Sender"} via Email Sender`;
}

/* ------------------------------------------------------------------ */
/* Auto-generator: 3 hand-written variants per flow, so pressing the   */
/* button again gives fresh wording.                                   */
/* ------------------------------------------------------------------ */
const PRESETS = {
    register: [
        {
            subject: "{{otp}} is your {{companyName}} sign-up code",
            headline: "Welcome to {{companyName}} 🎉",
            bodyText:
                "Thanks for joining {{companyName}}{{tag}}. Enter the code below to verify your email and activate your new account.",
            ctaLabel: "Visit {{companyName}}"
        },
        {
            subject: "Confirm your email, {{otp}} is your {{companyName}} code",
            headline: "One quick step to get started",
            bodyText:
                "You're almost in! Confirm that this email address is yours with the code below and your {{companyName}} account is ready.",
            ctaLabel: "Open {{companyName}}"
        },
        {
            subject: "Verify your {{companyName}} account ({{otp}})",
            headline: "Verify your email address",
            bodyText:
                "Welcome aboard! To finish creating your {{companyName}} account, type the code below on the sign-up page. It only takes a few seconds.",
            ctaLabel: ""
        }
    ],
    login: [
        {
            subject: "{{otp}}: your {{companyName}} sign-in code",
            headline: "Confirm your sign-in",
            bodyText:
                "Someone is signing in to your {{companyName}} account. If that's you, enter the code below to continue.",
            ctaLabel: ""
        },
        {
            subject: "Your {{companyName}} login code is {{otp}}",
            headline: "Welcome back 👋",
            bodyText:
                "Use the code below to finish signing in to {{companyName}}. For your safety, it works only once and expires soon.",
            ctaLabel: "Open {{companyName}}"
        },
        {
            subject: "{{otp}} is your two-step code for {{companyName}}",
            headline: "Two-step verification",
            bodyText:
                "We need to double-check it's really you. Enter this one-time code to complete your {{companyName}} sign-in.",
            ctaLabel: ""
        }
    ],
    reset: [
        {
            subject: "{{otp}}: reset your {{companyName}} password",
            headline: "Reset your password",
            bodyText:
                "We got a request to reset the password of your {{companyName}} account. Enter the code below to choose a new password.",
            ctaLabel: ""
        },
        {
            subject: "Password reset code for {{companyName}}: {{otp}}",
            headline: "Forgot your password? No problem",
            bodyText:
                "Use the security code below to set a new {{companyName}} password. If you didn't ask for this, simply ignore this email.",
            ctaLabel: ""
        },
        {
            subject: "{{otp}} is your {{companyName}} recovery code",
            headline: "Let's get you back in",
            bodyText:
                "Enter this recovery code to regain access to your {{companyName}} account. Your current password keeps working until you change it.",
            ctaLabel: ""
        }
    ],
    verify: [
        {
            subject: "{{otp}} is your {{companyName}} security code",
            headline: "Confirm this action",
            bodyText:
                "To protect your {{companyName}} account, please confirm this action with the one-time code below.",
            ctaLabel: ""
        },
        {
            subject: "Security check: your {{companyName}} code is {{otp}}",
            headline: "Quick security check 🛡️",
            bodyText:
                "A sensitive change was requested on your {{companyName}} account. Enter the code below only if you started it.",
            ctaLabel: ""
        },
        {
            subject: "{{otp}}: approve your {{companyName}} request",
            headline: "Approve this request",
            bodyText:
                "For your protection, {{companyName}} needs a quick confirmation before going on. Enter the code below to approve it.",
            ctaLabel: ""
        }
    ]
};

const ACCENTS = {
    register: "#1a6dff",
    login: "#0ea5e9",
    reset: "#f97316",
    verify: "#6366f1"
};
const THEME_HINT = { register: "modern", login: "minimal", reset: "corporate", verify: "dark" };

export function autoGenerateTemplate({
    companyName = "Your App",
    description = "",
    purpose = "register",
    theme = "modern",
    variant = 0
}) {
    const key = copyKeyFor(purpose) || "verify";
    const list = PRESETS[key];
    const n = Number.isFinite(Number(variant)) ? Math.abs(Math.trunc(Number(variant))) : 0;
    const pick = list[n % list.length];

    const cleanDesc = String(description || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 90)
        .replace(/[.!?\s]+$/, "");
    const tag = cleanDesc ? ` (${cleanDesc})` : "";

    // only {{tag}} is filled here; {{otp}}, {{companyName}} ... stay as placeholders for send time
    const fill = t => String(t).replace(/\{\{tag\}\}/g, tag);

    return {
        subject: fill(pick.subject),
        headline: fill(pick.headline),
        bodyText: fill(pick.bodyText).slice(0, 500),
        ctaLabel: fill(pick.ctaLabel),
        accentColor: ACCENTS[key],
        theme: theme || THEME_HINT[key],
        purpose: key,
        variant: n % list.length,
        variants: list.length
    };
}

// The copy (subject / headline / body / button) for one flow.
//  1) the user's saved copy for that flow, else
//  2) register + custom purposes -> the base template, else
//  3) a fresh auto-generated preset for that flow.
export function copyForPurpose(app, purpose) {
    const tpl = app?.template || {};
    const key = copyKeyFor(purpose);
    const saved = key && tpl.purposes ? tpl.purposes[key] : null;
    let auto = null;
    if (key && key !== "register" && !(saved && saved.subject && saved.headline && saved.bodyText)) {
        auto = autoGenerateTemplate({
            companyName: app?.companyName,
            description: app?.description,
            purpose: key
        });
    }
    const pickStr = (a, b, c) => [a, b, c].find(x => typeof x === "string" && x.trim()) || "";
    return {
        key,
        subject: pickStr(saved?.subject, auto?.subject, tpl.subject),
        headline: pickStr(saved?.headline, auto?.headline, tpl.headline),
        bodyText: pickStr(saved?.bodyText, auto?.bodyText, tpl.bodyText),
        ctaLabel:
            saved && typeof saved.ctaLabel === "string"
                ? saved.ctaLabel
                : auto
                  ? auto.ctaLabel
                  : tpl.ctaLabel || ""
    };
}

export function renderCoBrandedOtpEmail({
    app,
    otp,
    email,
    expiryMinutes,
    purpose
}) {
    const tpl = app.template || {};
    const copy = copyForPurpose(app, purpose);
    const meta = FLOW_META[copy.key] || null;
    const mins = expiryMinutes || tpl.expiryMinutes || 5;
    const accent = safeHex(tpl.accentColor, "#1a6dff");
    const theme = tpl.theme || "modern";
    const isDark = theme === "dark";

    const vars = {
        otp: String(otp),
        companyName: app.companyName,
        domain: app.domain,
        websiteUrl: app.websiteUrl,
        expiry: `${mins} minute${mins === 1 ? "" : "s"}`,
        email: email || ""
    };

    const subject = interpolate(
        copy.subject || "{{otp}} is your {{companyName}} verification code",
        vars
    ).slice(0, 160);

    const headline = esc(
        interpolate(copy.headline || "Verify your identity", vars)
    );
    const bodyText = esc(
        interpolate(
            copy.bodyText ||
                "Enter the verification code below to continue to {{companyName}}.",
            vars
        )
    );
    const ctaLabel = copy.ctaLabel
        ? esc(interpolate(copy.ctaLabel, vars))
        : "";
    const codeLabel = meta ? meta.codeLabel : "One-Time Verification Code";
    const flowNote = meta ? esc(meta.note) : "";
    const badge = meta ? esc(meta.badge) : "";
    const supportEmail = tpl.supportEmail ? esc(tpl.supportEmail) : "";

    const bgOuter = isDark ? "#060f1f" : "#f1f5fb";
    const bgCard = isDark ? "#0d1b33" : "#ffffff";
    const borderCol = isDark ? "#1d3357" : "#e2e8f4";
    const ink = isDark ? "#eef4ff" : "#0b1a33";
    const muted = isDark ? "#94a9c9" : "#5a6b85";
    const codeBg = isDark ? "#081326" : "#f5f9ff";
    const warnBg = isDark ? "#2c1a0a" : "#fff7ed";
    const warnBorder = isDark ? "#6b3a10" : "#fed7aa";
    const warnInk = isDark ? "#fdba74" : "#9a3412";

    const headerBg =
        theme === "modern"
            ? `linear-gradient(135deg, ${accent} 0%, #19c3ff 55%, #ff7a1a 100%)`
            : theme === "corporate"
              ? `linear-gradient(135deg, #0f172a 0%, ${accent} 100%)`
              : isDark
                ? "#091529"
                : "#f8fbff";
    const headerInk =
        theme === "modern" || theme === "corporate" || isDark
            ? "#ffffff"
            : "#0b1a33";
    const headerSub =
        theme === "modern" || theme === "corporate" || isDark
            ? "rgba(255,255,255,0.85)"
            : "#5a6b85";

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${bgOuter};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${ink};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${bgOuter};padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background:${bgCard};border:1px solid ${borderCol};border-radius:20px;overflow:hidden;box-shadow:0 12px 32px rgba(10,30,80,0.08);">
          <!-- LOCKED DEFAULT: Co-Branded Collaboration Header -->
          <tr>
            <td style="background:${headerBg};padding:24px 26px;text-align:center;">
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 auto 12px;">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${esc(app.logoUrl)}" alt="${esc(app.companyName)}" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;object-fit:cover;background:#ffffff;border:2px solid rgba(255,255,255,0.85);" />
                  </td>
                  <td style="vertical-align:middle;padding:0 10px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0;"><tr>
                      <td width="38" height="38" align="center" valign="middle" bgcolor="#1a6dff" style="width:38px;height:38px;border-radius:19px;background:#1a6dff;background-image:linear-gradient(135deg,#1a6dff 0%,#19b4ff 55%,#ff7a1a 100%);border:2px solid #ffffff;font-size:18px;line-height:34px;font-weight:800;color:#ffffff;text-align:center;overflow:hidden;">
                        <img src="${esc(HANDSHAKE_ICON)}" alt="&amp;" width="38" height="38" style="display:block;width:38px;height:38px;border:0;outline:none;border-radius:19px;color:#ffffff;font-size:18px;font-weight:800;text-align:center;" />
                      </td>
                    </tr></table>
                  </td>
                  <td style="vertical-align:middle;">
                    <img src="${esc(EMAIL_SENDER_LOGO)}" alt="Email Sender" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;object-fit:cover;background:#ffffff;border:2px solid rgba(255,255,255,0.85);" />
                  </td>
                </tr>
              </table>
              <div style="font-size:15px;font-weight:800;color:${headerInk};letter-spacing:-0.01em;">
                ${esc(app.companyName)} <span style="opacity:0.75;font-weight:600;">&amp; Email Sender</span>
              </div>
              <div style="margin-top:4px;font-size:12px;color:${headerSub};">
                Verified domain: <strong>${esc(app.domain)}</strong>
              </div>
            </td>
          </tr>

          <!-- CUSTOMIZABLE: Headline & Body -->
          <tr>
            <td style="padding:28px 26px 10px;">
              ${
                  badge
                      ? `<div style="display:inline-block;margin:0 0 12px;padding:5px 12px;border-radius:999px;background:${codeBg};border:1px solid ${borderCol};font-size:11.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:${accent};">${badge}</div>`
                      : ""
              }
              <h1 style="margin:0 0 10px;font-size:21px;line-height:1.3;color:${ink};font-weight:800;">
                ${headline}
              </h1>
              <p style="margin:0;font-size:14.5px;line-height:1.6;color:${muted};">
                ${bodyText}
              </p>
            </td>
          </tr>

          <!-- LOCKED DEFAULT: Secure OTP Box -->
          <tr>
            <td style="padding:18px 26px;">
              <div style="background:${codeBg};border:1.5px dashed ${accent};border-radius:16px;padding:22px 16px;text-align:center;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.12em;color:${muted};margin-bottom:8px;">
                  ${esc(codeLabel)}
                </div>
                <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:0.24em;color:${accent};padding-left:0.24em;">
                  ${esc(otp)}
                </div>
                <div style="margin-top:10px;font-size:12.5px;color:${muted};">
                  Valid for <strong>${mins} minute${mins === 1 ? "" : "s"}</strong> · Single use only
                </div>
              </div>
            </td>
          </tr>

          ${
              ctaLabel
                  ? `<tr>
            <td style="padding:2px 26px 18px;text-align:center;">
              <a href="${esc(app.websiteUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;border-radius:10px;background:${accent};color:#ffffff;font-size:13.5px;font-weight:700;text-decoration:none;">
                ${ctaLabel}
              </a>
            </td>
          </tr>`
                  : ""
          }

          <!-- LOCKED DEFAULT: Security Warning Strip -->
          <tr>
            <td style="padding:4px 26px 22px;">
              <div style="background:${warnBg};border:1px solid ${warnBorder};border-radius:12px;padding:12px 14px;font-size:12.5px;line-height:1.5;color:${warnInk};">
                <strong>Security notice:</strong> Never share this code with anyone. Neither
                <strong>${esc(app.companyName)}</strong> nor <strong>Email Sender</strong> will ever ask you for this code.${
                    flowNote ? `<br /><span style="display:block;margin-top:6px;">${flowNote}</span>` : ""
                }
              </div>
            </td>
          </tr>

          <!-- LOCKED DEFAULT: Verified Collaboration Footer -->
          <tr>
            <td style="padding:16px 26px 22px;border-top:1px solid ${borderCol};text-align:center;font-size:12px;line-height:1.55;color:${muted};">
              <div>
                Delivered securely by <strong style="color:${ink};">Email Sender</strong> on behalf of
                <a href="${esc(app.websiteUrl)}" style="color:${accent};text-decoration:none;font-weight:700;">${esc(app.companyName)}</a>
                (${esc(app.domain)})
              </div>
              ${
                  supportEmail
                      ? `<div style="margin-top:4px;">Need help? Contact <a href="mailto:${supportEmail}" style="color:${accent};text-decoration:none;">${supportEmail}</a></div>`
                      : ""
              }
              <div style="margin-top:6px;opacity:0.75;">
                This is an automated security email. Please do not reply.
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const text = [
        `${app.companyName} & Email Sender (${app.domain})`,
        "",
        interpolate(copy.headline || "Verify your identity", vars),
        interpolate(
            copy.bodyText ||
                "Enter the verification code below to continue to {{companyName}}.",
            vars
        ),
        "",
        `${codeLabel}: ${otp}`,
        `Expires in: ${mins} minutes`,
        "",
        `Security notice: Never share this code with anyone. Neither ${app.companyName} nor Email Sender will ever ask for it.`,
        ...(meta ? [meta.note] : []),
        `Website: ${app.websiteUrl}`
    ].join("\n");

    return { subject, html, text };
}
