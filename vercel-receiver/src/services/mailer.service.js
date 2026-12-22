import nodemailer from "nodemailer";
import { ApiError } from "../utils/ApiError.js";
import { OTP_PURPOSES } from "../constants.js";
import { buildOtpHtml, buildNoticeHtml } from "./emailTheme.js";

let transporter;
const getTransporter = () =>
    (transporter ??= nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        // Prevent requests from remaining in a loading state indefinitely if SMTP hangs.
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 30_000
    }));

// Create a fresh connection after the kill switch is deactivated.
export const resetMailer = () => {
    transporter?.close?.();
    transporter = undefined;
};

export const escapeHtml = v =>
    String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

// Render Free blocks SMTP ports (25/465/587), so email is sent over HTTPS (port 443).
// Select the mail provider with MAIL_PROVIDER: relay | brevo | smtp | auto (default).
//   In auto mode, priority is: 1) BREVO_API_KEY  2) MAIL_RELAY_URL (PythonAnywhere with your Gmail)  3) SMTP (works locally only).
const FROM_EMAIL = () =>
    (process.env.MAIL_FROM || process.env.SMTP_USER || "").trim();

const cleanName = v =>
    String(v || "Email Sender").replace(/[\r\n"<>]+/g, " ").trim().slice(0, 80) ||
    "Email Sender";

const sendViaBrevo = async ({ to, subject, html, fromName, replyTo }) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
            "api-key": process.env.BREVO_API_KEY.trim(),
            "content-type": "application/json",
            accept: "application/json"
        },
        body: JSON.stringify({
            sender: { name: fromName, email: FROM_EMAIL() },
            to: [{ email: to }],
            subject,
            htmlContent: html,
            ...(replyTo?.email
                ? { replyTo: { email: replyTo.email, name: replyTo.name || undefined } }
                : {})
        }),
        signal: AbortSignal.timeout(20_000)
    });
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`Brevo ${res.status}: ${text.slice(0, 200)}`);
    }
};

// "Relay": a small Flask app running on PythonAnywhere (backend/mail-relay-pythonanywhere.py) that sends mail through your Gmail account.
// When given a PythonAnywhere URL, /send is appended automatically if it is missing.
const relayUrl = () => {
    const raw = (process.env.MAIL_RELAY_URL || "").trim();
    try {
        const u = new URL(raw);
        if (/pythonanywhere\.com$/i.test(u.hostname) && (u.pathname === "/" || u.pathname === "")) {
            u.pathname = "/send";
        }
        return u.href;
    } catch {
        throw new Error("MAIL_RELAY_URL is not a valid URL");
    }
};

const sendViaRelay = async ({ to, subject, html, fromName, replyTo }) => {
    const res = await fetch(relayUrl(), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            secret: (process.env.MAIL_RELAY_SECRET || "").trim(),
            to,
            subject,
            html,
            fromName,
            replyTo: replyTo?.email || ""
        }),
        // The relay may try two SMTP ports (about 12 seconds each), so allow a longer timeout.
        signal: AbortSignal.timeout(45_000)
    });
    const text = await res.text();
    let data = null;
    try {
        data = JSON.parse(text);
    } catch {
        /* The relay returned a non-JSON (HTML) error page instead. */
    }
    if (!res.ok || data?.ok !== true) {
        const reason = data?.error || (res.status === 404 ? "Incorrect relay URL (does it end with /send?)" : text);
        throw new Error(`Relay ${res.status}: ${String(reason).slice(0, 200)}`);
    }
};

const sendViaSmtp = ({ to, subject, html, fromName, replyTo }) =>
    getTransporter().sendMail({
        from: `"${fromName}" <${FROM_EMAIL()}>`,
        to,
        subject,
        html,
        ...(replyTo?.email ? { replyTo: replyTo.email } : {})
    });

// Shows which email provider is being used (logged when the server starts).
export const mailProvider = () => {
    const forced = (process.env.MAIL_PROVIDER || "auto").trim().toLowerCase();
    if (["relay", "brevo", "smtp"].includes(forced)) return forced;
    if (process.env.BREVO_API_KEY?.trim()) return "brevo";
    if (process.env.MAIL_RELAY_URL?.trim()) return "relay";
    return "smtp";
};

// Check whether the provider is configured correctly and show a clear warning at startup if it is not.
export const mailConfigProblem = () => {
    const p = mailProvider();
    if (p === "relay" && (!process.env.MAIL_RELAY_URL?.trim() || !process.env.MAIL_RELAY_SECRET?.trim()))
        return "MAIL_PROVIDER=relay but MAIL_RELAY_URL / MAIL_RELAY_SECRET is not set";
    if (p === "brevo" && !process.env.BREVO_API_KEY?.trim()) return "MAIL_PROVIDER=brevo but BREVO_API_KEY is not set";
    if (p === "smtp" && (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS))
        return "No mail provider is configured (set MAIL_RELAY_URL, BREVO_API_KEY or SMTP_*)";
    return null;
};

export const sendMail = async ({ to, subject, html, fromName, replyTo }) => {
    const opts = {
        to,
        subject: String(subject).replace(/[\r\n]+/g, " "),
        html,
        fromName: cleanName(fromName),
        replyTo
    };
    try {
        const provider = mailProvider();
        if (provider === "brevo") await sendViaBrevo(opts);
        else if (provider === "relay") await sendViaRelay(opts);
        else await sendViaSmtp(opts);
    } catch (error) {
        console.error("Mailer error:", error.message);
        const e = new ApiError(500, "Failed to send email. Please try again later.");
        e.cause = error.message; // The queue stores this reason in the database.
        throw e;
    }
};

const OTP_TITLES = {
    [OTP_PURPOSES.REGISTER]: "Verify your email",
    [OTP_PURPOSES.LOGIN]: "Login verification",
    [OTP_PURPOSES.FORGOT_PASSWORD]: "Reset your password",
    [OTP_PURPOSES.KILL_SWITCH]: "Kill switch confirmation"
};

export const buildOtpMail = ({ code, purpose, minutes }) => ({
    subject: `${code} is your Email Sender code`,
    html: buildOtpHtml({
        code,
        minutes,
        title: OTP_TITLES[purpose] || "Verification code"
    })
});

export const buildNotificationMail = ({ subject, heading, lines, danger = false }) => ({
    subject,
    html: buildNoticeHtml({ heading, lines, danger })
});

// Direct delivery without the queue — rarely used now; OTP and notification emails go through mailQueue.service.js.
export const sendOtpEmail = ({ to, code, purpose, minutes }) =>
    sendMail({ to, ...buildOtpMail({ code, purpose, minutes }) });

export const sendNotificationEmail = ({ to, subject, heading, lines, danger }) =>
    sendMail({ to, ...buildNotificationMail({ subject, heading, lines, danger }) });
