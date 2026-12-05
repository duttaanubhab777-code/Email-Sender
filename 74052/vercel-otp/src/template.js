import { renderThemeHtmlRemote, isTheme } from "./emailThemes.js";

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

export async function renderCoBrandedOtpEmail({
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
    const theme = isTheme(tpl.theme) ? tpl.theme : "modern";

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

    const headlinePlain = interpolate(copy.headline || "Verify your identity", vars);
    const bodyPlain = interpolate(
        copy.bodyText ||
            "Enter the verification code below to continue to {{companyName}}.",
        vars
    );
    const ctaPlain = copy.ctaLabel ? interpolate(copy.ctaLabel, vars) : "";
    const codeLabel = meta ? meta.codeLabel : "One-Time Verification Code";
    const flowNote = meta ? meta.note : "";
    const badge = meta ? meta.badge : "";
    const supportEmail = tpl.supportEmail ? String(tpl.supportEmail).trim() : "";

    const html = await renderThemeHtmlRemote(theme, {
        company: app.companyName,
        domain: app.domain,
        website: app.websiteUrl,
        logo: app.logoUrl,
        senderLogo: EMAIL_SENDER_LOGO,
        join: HANDSHAKE_ICON,
        accent,
        headline: headlinePlain,
        body: bodyPlain,
        cta: ctaPlain,
        codeLabel,
        badge,
        note: flowNote,
        otp: String(otp),
        mins,
        support: supportEmail,
        subject,
        preheader: `${otp} is your ${app.companyName} verification code (valid for ${mins} min).`
    });

    const text = [
        `${app.companyName} & Email Sender (${app.domain})`,
        "",
        headlinePlain,
        bodyPlain,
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


// Email Sender OTP Studio-তে সেভ করা সম্পূর্ণ লেখা (kicker, headline, intro, codeLabel, footerNote) ও CTA বাটন
// Sync কার্ডে পাঠানোর জন্য প্লেইন-টেক্সট আকারে তৈরি করে (কোনো HTML নয়)।
export function buildSyncOtpCardContent({ app, purpose, expiryMinutes, email = "" }) {
    const tpl = app?.template || {};
    const copy = copyForPurpose(app, purpose);
    const meta = FLOW_META[copy.key] || null;
    const mins = expiryMinutes || tpl.expiryMinutes || 5;
    const vars = {
        otp: "",
        companyName: app?.companyName || "Email Sender",
        domain: app?.domain || "",
        websiteUrl: app?.websiteUrl || "",
        expiry: `${mins} minute${mins === 1 ? "" : "s"}`,
        email: email || ""
    };

    const syncDm = tpl.syncDm && typeof tpl.syncDm === "object" ? tpl.syncDm : {};
    const defaultKicker = meta?.badge ? String(meta.badge).replace(/^[^A-Za-z0-9]+/, "").trim() : "";
    const kicker = String(syncDm.kicker || "").trim() || defaultKicker;
    const rawHeadline = String(syncDm.headline || "").trim() || copy.headline || `Welcome to ${vars.companyName}`;
    const headline = interpolate(rawHeadline, vars).trim();
    const rawIntro =
        String(syncDm.intro || "").trim() ||
        copy.bodyText ||
        `Enter the one-time code below to verify your email for ${vars.companyName}.`;
    const intro = interpolate(rawIntro, vars).trim();
    const codeLabel = meta?.codeLabel || "EMAIL VERIFICATION CODE";
    const footerNote = String(syncDm.footerNote || "").trim() || meta?.note || "";

    const rawCtaLabel = copy.ctaLabel ? interpolate(copy.ctaLabel, vars).trim() : "";
    const websiteUrl = String(app?.websiteUrl || "").trim();
    const showCta = syncDm.showCta !== false;
    const cta =
        showCta && rawCtaLabel && /^https:\/\//i.test(websiteUrl)
            ? { label: rawCtaLabel.slice(0, 40), url: websiteUrl.slice(0, 300) }
            : undefined;

    return {
        cardContent: {
            ...(kicker ? { kicker: kicker.slice(0, 40) } : {}),
            ...(headline ? { headline: headline.slice(0, 100) } : {}),
            ...(intro ? { intro: intro.slice(0, 500) } : {}),
            ...(codeLabel ? { codeLabel: codeLabel.slice(0, 50) } : {}),
            ...(footerNote ? { footerNote: footerNote.slice(0, 220) } : {})
        },
        ...(cta ? { cta } : {})
    };
}
