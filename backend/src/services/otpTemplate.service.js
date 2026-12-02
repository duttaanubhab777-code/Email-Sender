// Co-Branded OTP Email Template Renderer + 1-Click Auto-Generator
// Locked defaults: Co-Branded Collaboration Header ([Company Logo] × [Email Sender]),
// High-Contrast OTP Box, Mandatory Security Warning, and Verified Collaboration Footer.

const EMAIL_SENDER_LOGO =
    process.env.EMAIL_SENDER_LOGO_URL ||
    "https://raw.githubusercontent.com/anubhabdutta/Email-Sender/main/frontend/public/icon-192.png";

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

export function autoGenerateTemplate({
    companyName = "Your App",
    description = "",
    purpose = "register",
    theme = "modern"
}) {
    const cleanDesc = String(description || "").trim();
    const shortTag = cleanDesc ? ` — ${cleanDesc.slice(0, 90)}` : "";

    const presets = {
        register: {
            subject: "{{otp}} is your {{companyName}} sign-up code",
            headline: "Welcome to {{companyName}}",
            bodyText: `Thanks for joining {{companyName}}${shortTag}. Enter the one-time code below to verify your email and activate your account.`,
            ctaLabel: "Visit {{companyName}}",
            accentColor: "#1a6dff",
            theme: theme || "modern"
        },
        login: {
            subject: "{{otp}} — Sign-in code for {{companyName}}",
            headline: "Confirm your sign-in",
            bodyText: `We received a sign-in request for your {{companyName}} account. Use the verification code below to log in safely.`,
            ctaLabel: "Open {{companyName}}",
            accentColor: "#0ea5e9",
            theme: theme || "minimal"
        },
        reset: {
            subject: "{{otp}} — Reset your {{companyName}} password",
            headline: "Password reset requested",
            bodyText: `Use the security code below to reset your {{companyName}} password. If you didn't request this, you can safely ignore this message.`,
            ctaLabel: "",
            accentColor: "#f97316",
            theme: theme || "corporate"
        },
        verify: {
            subject: "{{otp}} is your {{companyName}} security code",
            headline: "Verify your action",
            bodyText: `To protect your {{companyName}} account, please confirm this action using the one-time verification code below.`,
            ctaLabel: "",
            accentColor: "#6366f1",
            theme: theme || "dark"
        }
    };

    return presets[purpose] || presets.verify;
}

export function renderCoBrandedOtpEmail({
    app,
    otp,
    email,
    expiryMinutes
}) {
    const tpl = app.template || {};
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
        tpl.subject || "{{otp}} is your {{companyName}} verification code",
        vars
    ).slice(0, 160);

    const headline = esc(
        interpolate(tpl.headline || "Verify your identity", vars)
    );
    const bodyText = esc(
        interpolate(
            tpl.bodyText ||
                "Enter the verification code below to continue to {{companyName}}.",
            vars
        )
    );
    const ctaLabel = tpl.ctaLabel
        ? esc(interpolate(tpl.ctaLabel, vars))
        : "";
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
                  <td style="vertical-align:middle;padding:0 12px;font-size:18px;font-weight:800;color:${headerInk};opacity:0.85;">×</td>
                  <td style="vertical-align:middle;">
                    <img src="${esc(EMAIL_SENDER_LOGO)}" alt="Email Sender" width="44" height="44" style="display:block;width:44px;height:44px;border-radius:12px;object-fit:cover;background:#ffffff;border:2px solid rgba(255,255,255,0.85);" />
                  </td>
                </tr>
              </table>
              <div style="font-size:15px;font-weight:800;color:${headerInk};letter-spacing:-0.01em;">
                ${esc(app.companyName)} <span style="opacity:0.75;font-weight:600;">× Email Sender</span>
              </div>
              <div style="margin-top:4px;font-size:12px;color:${headerSub};">
                Verified domain: <strong>${esc(app.domain)}</strong>
              </div>
            </td>
          </tr>

          <!-- CUSTOMIZABLE: Headline & Body -->
          <tr>
            <td style="padding:28px 26px 10px;">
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
                  One-Time Verification Code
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
                <strong>${esc(app.companyName)}</strong> nor <strong>Email Sender</strong> will ever ask you for this code.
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
        `${app.companyName} x Email Sender (${app.domain})`,
        "",
        interpolate(tpl.headline || "Verify your identity", vars),
        interpolate(
            tpl.bodyText ||
                "Enter the verification code below to continue to {{companyName}}.",
            vars
        ),
        "",
        `Verification Code: ${otp}`,
        `Expires in: ${mins} minutes`,
        "",
        `Security notice: Never share this code with anyone. Neither ${app.companyName} nor Email Sender will ever ask for it.`,
        `Website: ${app.websiteUrl}`
    ].join("\n");

    return { subject, html, text };
}
