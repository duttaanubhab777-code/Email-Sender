// Vercel serverless function that only accepts contact-form submissions (POST /api/v1/mail/send).
// It mirrors the logic in Render's backend/src/controllers/submission.controller.js and apiKey.middleware.js.
// Flow: validate the API key → save the job as "pending" in MongoDB → return 202 immediately → use waitUntil()
//       to call the PythonAnywhere relay after the response. Failed jobs remain pending for a later retry by Render or cron.
import mongoose from "mongoose";
import { waitUntil } from "@vercel/functions";
import { buildMongoUri } from "../../../src/db/index.js";
import { ApiKey } from "../../../src/models/ApiKey.model.js";
import { Submission } from "../../../src/models/submission.model.js";
import { SystemState } from "../../../src/models/systemState.model.js";
import "../../../src/models/user.model.js"; // Register the model for populate("user").
import { deliver } from "../../../src/services/mailQueue.service.js";
import { notifyUser, notifyAdmins } from "../../../src/services/notification.service.js";
import { pickSourceUrl } from "../../../src/utils/sourceUrl.js";
import { getClientIp } from "../../../src/utils/clientIp.js";
import { isLeadTheme } from "../../../src/services/leadEmailThemes.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = v => (typeof v === "string" ? v.trim() : "");

// ---- MongoDB connection: reused by warm instances ----
let connecting;
const connect = () => {
    if (mongoose.connection.readyState === 1) return Promise.resolve();
    connecting ??= mongoose
        .connect(buildMongoUri(process.env.MONGODB_URI), {
            serverSelectionTimeoutMS: 10_000,
            maxPoolSize: 5
        })
        .catch(e => {
            connecting = undefined;
            throw e;
        });
    return connecting;
};

const fail = (res, code, message, extra = {}) =>
    res.status(code).json({ statusCode: code, success: false, message, data: null, ...extra });

export default async function handler(req, res) {
    // ---- CORS: allow all origins, matching Render mailCors ----
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader(
        "Access-Control-Allow-Headers",
        req.headers["access-control-request-headers"] || "content-type, x-api-key"
    );
    res.setHeader("Access-Control-Max-Age", "86400");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    // Vercel provides the visitor’s original IP in x-real-ip (set by Vercel and not client-spoofable).
    process.env.CLIENT_IP_HEADER ||= "x-real-ip";

    try {
        let body = req.body;
        if (typeof body === "string") {
            try {
                body = JSON.parse(body);
            } catch {
                body = {};
            }
        }
        body = body && typeof body === "object" ? body : {};

        await connect();

        // ---- Stop all services when the kill switch is active, matching Render killGate ----
        if (await SystemState.exists({ key: "kill" })) {
            return fail(res, 503, "System is shutting down. All services are stopped.");
        }

        // Hidden bot-detection field — respond with OK without further processing.
        if (body.botcheck) {
            return res.status(200).json({ statusCode: 200, data: {}, message: "OK", success: true });
        }

        // ---- Validate the API key ----
        const providedKey = req.headers["x-api-key"] || body.access_key || req.query?.apiKey;
        if (!providedKey) return fail(res, 401, "API Key is missing in the request header");
        if (typeof providedKey !== "string") return fail(res, 401, "Invalid API Key");

        const apiKeyDoc = await ApiKey.findOne({ key: providedKey }).populate(
            "user",
            "fullName email monthlyEmailLimit isBlocked"
        );
        if (!apiKeyDoc) return fail(res, 401, "Invalid API Key");
        if (!apiKeyDoc.isActive) {
            return fail(res, 403, "This API Key is disabled. Please enable it from your dashboard.");
        }
        const ownerUser = apiKeyDoc.user;
        if (!ownerUser || ownerUser.isBlocked) {
            return fail(res, 403, "This API Key owner is not allowed to send emails");
        }
        if (!ownerUser.email) return fail(res, 404, "API Key owner not found");

        // ---- Validate the form data ----
        const senderName = str(body.senderName || body.name);
        const senderEmail = str(body.senderEmail || body.email);
        const subject = str(body.subject);
        const message = str(body.message);

        if (!senderName || !senderEmail || !subject || !message) {
            return fail(res, 400, "senderName, senderEmail, subject, and message are required fields");
        }
        if (
            senderName.length > 100 ||
            subject.length > 200 ||
            message.length > 5000 ||
            senderEmail.length > 254 ||
            !EMAIL_RE.test(senderEmail)
        ) {
            return fail(res, 400, "Invalid name, email, subject or message");
        }

        const rawRef = body.submissionId;
        const clientRef = typeof rawRef === "string" && /^[\w-]{8,64}$/.test(rawRef) ? rawRef : undefined;

        const requestedTheme = str(body.emailTheme || body.theme);
        const isValidThemeSlug = v => isLeadTheme(v) || /^[a-z0-9_-]{2,40}$/.test(String(v || "").trim().toLowerCase());
        const emailTheme = isValidThemeSlug(requestedTheme)
            ? String(requestedTheme).trim().toLowerCase()
            : isValidThemeSlug(apiKeyDoc.emailTheme)
              ? String(apiKeyDoc.emailTheme).trim().toLowerCase()
              : "classic";

        // Compatibility shim for Express req.get / req.ip so existing helpers continue to work unchanged.
        const shim = {
            body,
            headers: req.headers,
            socket: req.socket,
            get: name => req.headers[String(name).toLowerCase()]
        };
        const clientIp = getClientIp(shim);
        const sourceUrl = pickSourceUrl(shim);

        // ---- Rate limit: enforce 20 requests per IP and API key per minute using the database (serverless memory is not shared) ----
        const recent = await Submission.countDocuments({
            apiKey: apiKeyDoc._id,
            ipAddress: clientIp,
            createdAt: { $gte: new Date(Date.now() - 60_000) }
        });
        if (recent >= 20) {
            res.setHeader("Retry-After", "60");
            return fail(res, 429, "Too many requests. Try again in 60s", { errors: [{ retryAfter: 60 }] });
        }

        // ---- Monthly limit ----
        const monthStart = new Date();
        monthStart.setUTCDate(1);
        monthStart.setUTCHours(0, 0, 0, 0);
        const used = await Submission.countDocuments({
            user: ownerUser._id,
            createdAt: { $gte: monthStart }
        });
        if (used >= ownerUser.monthlyEmailLimit) {
            return fail(res, 429, "Monthly email limit exceeded. Please upgrade your plan.");
        }

        const respond = (log, code) => {
            const target = (() => {
                try {
                    const t = new URL(body.redirect);
                    const from = new URL(req.headers.origin || req.headers.referer);
                    return t.origin === from.origin ? t.href : null;
                } catch {
                    return null;
                }
            })();
            if (target) return res.redirect(303, target);
            return res.status(code).json({
                statusCode: code,
                success: true,
                data: {
                    id: log._id,
                    status: log.status,
                    emailTheme: log.emailTheme || emailTheme,
                    createdAt: log.createdAt
                },
                message:
                    log.status === "sent"
                        ? "Email processed and logged successfully"
                        : "Message received. Delivery is in progress."
            });
        };

        // 1. Save to the database first so the message is not lost if a later step fails.
        let log;
        try {
            log = await Submission.create({
                user: ownerUser._id,
                apiKey: apiKeyDoc._id,
                senderName,
                senderEmail,
                receiverEmail: ownerUser.email,
                subject,
                message,
                ipAddress: clientIp,
                sourceUrl,
                emailTheme,
                status: "pending",
                clientRef
            });
        } catch (error) {
            if (error?.code === 11000 && clientRef) {
                const dup = await Submission.findOne({ apiKey: apiKeyDoc._id, clientRef }).lean();
                if (dup) return respond(dup, dup.status === "sent" ? 200 : 202);
            }
            throw error;
        }

        // 2. Keep the Vercel function running after the response with waitUntil: deliver the email, update usage, and send notifications.
        waitUntil(
            Promise.allSettled([
                deliver(log._id), // claim → send through the relay → update sent/pending status (same logic as Render).
                ApiKey.updateOne({ _id: apiKeyDoc._id }, { $inc: { usageCount: 1 } }),
                (async () => {
                    const a = await notifyUser(ownerUser._id, {
                        type: "email_received",
                        title: `New email from ${senderName}`,
                        body: subject,
                        syncText: message,
                        dedicatedChannel: "contact_form",
                        link: "/users/dashboard",
                        themeId: emailTheme,
                        cardContent: {
                            kicker: "NEW CONTACT LEAD",
                            headline: subject,
                            intro: `New contact form message from ${senderName}.`,
                            fields: [
                                { label: "Sender", value: senderName },
                                { label: "Email", value: senderEmail },
                                { label: "Subject", value: subject },
                                { label: "Source", value: sourceUrl || "Not recorded" },
                                { label: "IP", value: clientIp || "N/A" }
                            ],
                            footerNote: "Open Email Sender to view history or reply."
                        }
                    });
                    const b = await notifyAdmins(
                        {
                            type: "email_activity",
                            title: `${ownerUser.fullName} received a new email`,
                            body: `${senderName}: ${subject}`,
                            link: "/admin/directory?tab=emails",
                            themeId: emailTheme
                        },
                        { exclude: [ownerUser._id], syncSuperAdmins: true }
                    );
                    await Promise.allSettled([a.push, b.push]);
                })()
            ])
        );

        // 3. Respond immediately.
        return respond(log, 202);
    } catch (error) {
        console.error("[vercel/mail/send] error:", error?.message || error);
        return fail(res, 500, "Something went wrong. Please try again.");
    }
}
