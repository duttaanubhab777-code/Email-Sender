import nodemailer from "nodemailer";

let transporter;
const getTransporter = () =>
    (transporter ??= nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 25_000
    }));

const FROM_EMAIL = () =>
    (process.env.MAIL_FROM || process.env.SMTP_USER || "").trim();

const cleanName = v =>
    String(v || "Email Sender").replace(/[\r\n"<>]+/g, " ").trim().slice(0, 80) ||
    "Email Sender";

function mailProvider() {
    const forced = (process.env.MAIL_PROVIDER || "auto").trim().toLowerCase();
    if (["relay", "brevo", "smtp"].includes(forced)) return forced;
    if (process.env.BREVO_API_KEY?.trim()) return "brevo";
    if (process.env.MAIL_RELAY_URL?.trim()) return "relay";
    return "smtp";
}

function relayUrl() {
    const raw = (process.env.MAIL_RELAY_URL || "").trim();
    const u = new URL(raw);
    if (/pythonanywhere\.com$/i.test(u.hostname) && (u.pathname === "/" || u.pathname === "")) {
        u.pathname = "/send";
    }
    return u.href;
}

export async function sendMail({ to, subject, html, fromName, replyTo }) {
    const cleanSubject = String(subject).replace(/[\r\n]+/g, " ");
    const senderName = cleanName(fromName);
    const provider = mailProvider();

    if (provider === "brevo") {
        const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": process.env.BREVO_API_KEY.trim(),
                "content-type": "application/json",
                accept: "application/json"
            },
            body: JSON.stringify({
                sender: { name: senderName, email: FROM_EMAIL() },
                to: [{ email: to }],
                subject: cleanSubject,
                htmlContent: html,
                ...(replyTo?.email
                    ? { replyTo: { email: replyTo.email, name: replyTo.name || undefined } }
                    : {})
            }),
            signal: AbortSignal.timeout(20_000)
        });
        if (!res.ok) {
            const t = await res.text().catch(() => "");
            throw new Error(`Brevo ${res.status}: ${t.slice(0, 180)}`);
        }
        return;
    }

    if (provider === "relay") {
        const res = await fetch(relayUrl(), {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
                secret: (process.env.MAIL_RELAY_SECRET || "").trim(),
                to,
                subject: cleanSubject,
                html,
                fromName: senderName,
                replyTo: replyTo?.email || ""
            }),
            signal: AbortSignal.timeout(45_000)
        });
        const text = await res.text().catch(() => "");
        let data = null;
        try {
            data = JSON.parse(text);
        } catch {
            /* ignore */
        }
        if (!res.ok || data?.ok !== true) {
            throw new Error(`Relay ${res.status}: ${String(data?.error || text).slice(0, 180)}`);
        }
        return;
    }

    await getTransporter().sendMail({
        from: `"${senderName}" <${FROM_EMAIL()}>`,
        to,
        subject: cleanSubject,
        html,
        ...(replyTo?.email ? { replyTo: replyTo.email } : {})
    });
}
