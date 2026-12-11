import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Submission } from "../models/submission.model.js";
import { ApiKey } from "../models/ApiKey.model.js";
import { deliverInBackground } from "../services/mailQueue.service.js";
import { notifyUser, notifyAdmins } from "../services/notification.service.js";
import { pickSourceUrl } from "../utils/sourceUrl.js";
import { getClientIp } from "../utils/clientIp.js";
import { isLeadTheme } from "../services/leadEmailThemes.js";

const safeRedirect = req => {
    try {
        const target = new URL(req.body.redirect);
        const from = new URL(req.get("origin") || req.get("referer"));
        return target.origin === from.origin ? target.href : null;
    } catch {
        return null;
    }
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = v => (typeof v === "string" ? v.trim() : "");

const sendEmail = asyncHandler(async (req, res) => {
    // Hidden honeypot field for bots — if filled, silently return OK and drop it
    if (req.body.botcheck) {
        return res.status(200).json(new ApiResponse(200, {}, "OK"));
    }

    const senderName = str(req.body.senderName || req.body.name);
    const senderEmail = str(req.body.senderEmail || req.body.email);
    const subject = str(req.body.subject);
    const message = str(req.body.message);

    if (!senderName || !senderEmail || !subject || !message) {
        throw new ApiError(
            400,
            "senderName, senderEmail, subject, and message are required fields"
        );
    }
    if (
        senderName.length > 100 ||
        subject.length > 200 ||
        message.length > 5000 ||
        senderEmail.length > 254 ||
        !EMAIL_RE.test(senderEmail)
    ) {
        throw new ApiError(400, "Invalid name, email, subject or message");
    }

    // Unique ID from the form: if the server wakes up slowly, the form retries automatically,
    // preventing the same message from being saved or emailed twice
    const rawRef = req.body.submissionId;
    const clientRef =
        typeof rawRef === "string" && /^[\w-]{8,64}$/.test(rawRef) ? rawRef : undefined;

    const apiKeyDoc = req.apiKey;
    const ownerUser = req.user; // verifyApiKey has already populated this with fullName and email.
    if (!ownerUser?.email) throw new ApiError(404, "API Key owner not found");

    const requestedTheme = str(req.body.emailTheme || req.body.theme);
    const isValidThemeSlug = v => isLeadTheme(v) || /^[a-z0-9_-]{2,40}$/.test(String(v || "").trim().toLowerCase());
    const emailTheme = isValidThemeSlug(requestedTheme)
        ? String(requestedTheme).trim().toLowerCase()
        : isValidThemeSlug(apiKeyDoc.emailTheme)
          ? String(apiKeyDoc.emailTheme).trim().toLowerCase()
          : "classic";

    const clientIp = getClientIp(req);
    // Full URL of the page or website where the form was submitted.
    const sourceUrl = pickSourceUrl(req);

    const respond = (log, code) => {
        const redirectTo = safeRedirect(req);
        if (redirectTo) return res.redirect(303, redirectTo);
        return res
            .status(code)
            .json(
                new ApiResponse(
                    code,
                    {
                        id: log._id,
                        status: log.status,
                        emailTheme: log.emailTheme || emailTheme,
                        createdAt: log.createdAt
                    },
                    log.status === "sent"
                        ? "Email processed and logged successfully"
                        : "Message received. Delivery is in progress."
                )
            );
    };

    // 1. Save to database first — message won't be lost even if the email service fails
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

    // 2. Background work (non-blocking): send email, increment usage, send notification
    deliverInBackground(log._id);
    ApiKey.updateOne({ _id: apiKeyDoc._id }, { $inc: { usageCount: 1 } }).catch(() => {});

    notifyUser(ownerUser._id, {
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
    notifyAdmins(
        {
            type: "email_activity",
            title: `${ownerUser.fullName} received a new email`,
            body: `${senderName}: ${subject}`,
            link: "/admin/directory?tab=emails",
            themeId: emailTheme
        },
        { exclude: [ownerUser._id], syncSuperAdmins: true }
    );

    // 3. Respond immediately; 202 means "accepted, delivery is in progress."
    return respond(log, 202);
});

export { sendEmail };
