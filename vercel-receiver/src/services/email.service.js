import { ApiError } from "../utils/ApiError.js";
import { sendMail } from "./mailer.service.js";
import { buildLeadHtml } from "./emailTheme.js";

const oneLine = v => String(v ?? "").replace(/[\r\n]+/g, " ").trim();

// Escape all form input so it cannot be interpreted as HTML in the email (emailTheme handles escaping).
const sendEmailService = async options => {
    const html = await buildLeadHtml({
        senderName: options.senderName,
        senderEmail: options.senderEmail,
        subject: options.subject,
        message: options.message,
        ipAddress: options.ipAddress,
        // Page URL from which the form was submitted; older messages may not have this value.
        sourceUrl: options.sourceUrl || "",
        emailTheme: options.emailTheme || "classic"
    });

    try {
        await sendMail({
            to: options.toEmail,
            subject: `🚀 New Lead: ${oneLine(options.subject)}`,
            html,
            fromName: options.senderName,
            // When the owner clicks "Reply", the response goes directly to the visitor.
            replyTo: { email: options.senderEmail, name: oneLine(options.senderName).slice(0, 80) }
        });
    } catch (error) {
        console.error("Email Service Error:", error.message);
        const err = new ApiError(500, "Failed to send email");
        err.cause = error.cause || error.message;
        throw err;
    }
};

export { sendEmailService };
