import { connectDB } from "../../../../src/db.js";
import { fail, ok, setCors } from "../../../../src/auth.js";
import { OtpSession } from "../../../../src/models.js";

const maskEmail = e => {
    const [u, d] = String(e || "").split("@");
    if (!u || !d) return e;
    const vis = u.length <= 2 ? u[0] : u.slice(0, 2);
    return `${vis}${"•".repeat(Math.min(5, Math.max(2, u.length - 2)))}@${d}`;
};

const EMAIL_SENDER_LOGO =
    process.env.EMAIL_SENDER_LOGO_URL ||
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";

export default async function handler(req, res) {
    setCors(req, res, "GET, OPTIONS");
    res.setHeader("Cache-Control", "no-store");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "GET") return fail(res, 405, "Method not allowed");

    try {
        await connectDB();
        const sid = String(req.query?.s || "").trim();
        if (!sid) return fail(res, 400, "Missing session id");

        const session = await OtpSession.findOne({ sessionId: sid })
            .populate("otpApp", "companyName description domain websiteUrl logoUrl template.theme template.accentColor template.otpLength template.expiryMinutes")
            .lean();

        if (!session || !session.otpApp) {
            return fail(res, 404, "This verification link is invalid or has expired.");
        }
        if (new Date(session.expiresAt) <= new Date()) {
            return fail(res, 410, "This verification session has expired. Please start again.");
        }

        const app = session.otpApp;
        const tpl = app.template || {};

        return ok(res, {
            sessionId: session.sessionId,
            email: session.email,
            maskedEmail: maskEmail(session.email),
            purpose: session.purpose,
            status: session.status,
            channel: session.channel,
            syncAvailable: Boolean(session.syncAvailable),
            hasRedirect: Boolean(session.redirectUrl),
            brand: {
                companyName: app.companyName,
                description: app.description,
                domain: app.domain,
                websiteUrl: app.websiteUrl,
                logoUrl: app.logoUrl,
                emailSenderLogo: EMAIL_SENDER_LOGO,
                theme: tpl.theme || "modern",
                accentColor: tpl.accentColor || "#1a6dff",
                otpLength: tpl.otpLength || 6,
                expiryMinutes: tpl.expiryMinutes || 5
            }
        });
    } catch (err) {
        console.error("[vercel-otp/session/info]", err);
        return fail(res, 500, "Failed to load verification session");
    }
}
