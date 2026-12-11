import crypto from "crypto";
import {
    EMAIL_RE,
    authenticateSendRequest,
    checkFlowEnabled,
    fail,
    hashOtp,
    ok,
    parseBody,
    setCors
} from "../../../src/auth.js";
import { ExternalOtp, Notification, OtpApp, OtpLog, OtpNonce } from "../../../src/models.js";
import { sendMail } from "../../../src/mailer.js";
import { checkSyncRecipient, isSyncConfigured, sendSyncOtp } from "../../../src/sync.js";
import { enforceOtpRateLimit } from "../../../src/otpRateLimit.js";
import { renderCoBrandedOtpEmail, resolveFromName, buildSyncOtpCardContent } from "../../../src/template.js";

const RESEND_COOLDOWN_MS = 30_000;

const generateNumericOtp = (len = 6) => {
    const digits = [4, 6, 8].includes(Number(len)) ? Number(len) : 6;
    return String(crypto.randomInt(10 ** (digits - 1), 10 ** digits));
};

export default async function handler(req, res) {
    setCors(req, res, "POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    try {
        const body = parseBody(req);

        const cleanEmail = String(body.email || "").trim().toLowerCase();
        if (!EMAIL_RE.test(cleanEmail)) {
            return fail(res, 400, "A valid recipient email is required");
        }

        const cleanPurpose =
            String(body.purpose || "verify")
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, "")
                .slice(0, 32) || "verify";

        const requestedChannel = String(body.channel || "auto").toLowerCase();

        const auth = await authenticateSendRequest(req, body, {
            cleanEmail,
            cleanPurpose,
            requestedChannel
        });
        if (auth.error) return fail(res, auth.error[0], auth.error[1]);
        const { app, owner, transport, unmaskedOtp, nonce, ticketExp } = auth;

        const flowErr = checkFlowEnabled(app, cleanPurpose);
        if (flowErr) return fail(res, 403, flowErr);

        const isSendOnly =
            transport === "zero_proxy"
                ? unmaskedOtp !== null && unmaskedOtp !== undefined
                : body.otp !== undefined &&
                  body.otp !== null &&
                  String(body.otp).trim() !== "";

        let code;
        if (isSendOnly) {
            code = String(transport === "zero_proxy" ? unmaskedOtp : body.otp).trim();
            if (!/^[a-zA-Z0-9-]{4,12}$/.test(code)) {
                return fail(res, 400, "Custom otp must be 4–12 alphanumeric characters");
            }
        } else {
            code = generateNumericOtp(app.template?.otpLength || 6);
        }

        const mins = Math.min(
            15,
            Math.max(2, Number(body.expiresInMinutes) || app.template?.expiryMinutes || 5)
        );
        const now = new Date();
        const ip = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0].trim() || null;

        // Atomic one-time nonce check for Zero-Proxy Send-Only (prevents ticket replay)
        if (transport === "zero_proxy" && isSendOnly && nonce) {
            try {
                await OtpNonce.create({
                    otpApp: app._id,
                    nonce,
                    expiresAt: new Date(Math.max(Date.now() + 60_000, ticketExp * 1000))
                });
            } catch (nonceErr) {
                if (nonceErr?.code === 11000) {
                    return fail(
                        res,
                        409,
                        "This signed OTP ticket has already been used. Please request a new code."
                    );
                }
                throw nonceErr;
            }
        }

        if (!isSendOnly) {
            const recent = await ExternalOtp.findOne({
                otpApp: app._id,
                email: cleanEmail,
                purpose: cleanPurpose,
                resendAvailableAt: { $gt: now }
            }).lean();
            if (recent) {
                const waitSec = Math.max(1, Math.ceil((new Date(recent.resendAvailableAt) - now) / 1000));
                res.setHeader("Retry-After", String(waitSec));
                return fail(res, 429, `Please wait ${waitSec}s before requesting another code`, {
                    retryAfter: waitSec
                });
            }
        }

        // Central rate-limiter (runs first for both email + Sync — limit is never bypassed even if Sync fails)
        const limitCheck = await enforceOtpRateLimit({
            appId: String(app._id),
            email: cleanEmail
        });
        if (!limitCheck.allowed) {
            res.setHeader("Retry-After", String(limitCheck.retryAfter));
            return fail(res, 429, limitCheck.message, {
                retryAfter: limitCheck.retryAfter,
                scope: limitCheck.scope
            });
        }

        const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();
        let finalChannel = "email";
        let fallback = false;

        if (requestedChannel === "sync") {
            if (allowSync && (await checkSyncRecipient(cleanEmail))) finalChannel = "sync";
            else fallback = true;
        } else if (requestedChannel === "auto" && allowSync) {
            if (await checkSyncRecipient(cleanEmail)) finalChannel = "sync";
        }

        try {
            if (finalChannel === "sync") {
                try {
                    await sendSyncOtp({
                        email: cleanEmail,
                        code,
                        ttlSeconds: mins * 60,
                        esAppId: app.syncIdentity?.syncDeliveryEnabled ? String(app._id) : undefined,
                        themeId: app.template?.syncDm?.theme || app.template?.theme || "modern",
                        ...buildSyncOtpCardContent({ app, purpose: cleanPurpose, expiryMinutes: mins, email: cleanEmail }),
                        brand: {
                            name: app.companyName,
                            domain: app.domain,
                            logoUrl: app.logoUrl,
                            websiteUrl: app.websiteUrl
                        }
                    });
                } catch (syncErr) {
                    console.error("[vercel-otp/send] Sync DM failed, falling back to email:", syncErr?.message || syncErr);
                    finalChannel = "email";
                    fallback = true;
                }
            }
            if (finalChannel !== "sync") {
                const rendered = await renderCoBrandedOtpEmail({
                    app,
                    otp: code,
                    email: cleanEmail,
                    expiryMinutes: mins,
                    purpose: cleanPurpose
                });
                await sendMail({
                    to: cleanEmail,
                    subject: rendered.subject,
                    html: rendered.html,
                    fromName: resolveFromName(app),
                    replyTo: app.template?.supportEmail
                        ? { email: app.template.supportEmail, name: app.companyName }
                        : undefined
                });
            }
        } catch (err) {
            await Promise.all([
                OtpApp.updateOne(
                    { _id: app._id },
                    { $inc: { "stats.totalFailed": 1 }, $set: { "stats.lastUsedAt": now } }
                ),
                OtpLog.create({
                    otpApp: app._id,
                    user: owner._id,
                    email: cleanEmail,
                    mode: isSendOnly ? "send_only" : "managed",
                    purpose: cleanPurpose,
                    channel: finalChannel,
                    status: "failed",
                    ipAddress: ip,
                    error: String(err?.message || "Delivery failed").slice(0, 200)
                })
            ]);
            return fail(res, 502, "Failed to deliver OTP. Please try again.");
        }

        if (!isSendOnly) {
            await ExternalOtp.deleteMany({
                otpApp: app._id,
                email: cleanEmail,
                purpose: cleanPurpose
            });
            await ExternalOtp.create({
                otpApp: app._id,
                user: owner._id,
                email: cleanEmail,
                purpose: cleanPurpose,
                codeHash: hashOtp(app._id, cleanEmail, cleanPurpose, code),
                channel: finalChannel,
                expiresAt: new Date(now.getTime() + mins * 60 * 1000),
                resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS)
            });
        }

        const incField = finalChannel === "sync" ? "stats.syncSent" : "stats.emailSent";
        const [updatedApp] = await Promise.all([
            OtpApp.findOneAndUpdate(
                { _id: app._id },
                {
                    $inc: { "stats.totalSent": 1, [incField]: 1 },
                    $set: { "stats.lastUsedAt": now }
                },
                { new: true }
            ).lean(),
            OtpLog.create({
                otpApp: app._id,
                user: owner._id,
                email: cleanEmail,
                mode: isSendOnly ? "send_only" : "managed",
                purpose: cleanPurpose,
                channel: finalChannel,
                status: "sent",
                ipAddress: ip
            })
        ]);
        const milestone = Number(updatedApp?.stats?.totalSent || 0);
        if (milestone > 0 && milestone % 50 === 0) {
            const sCnt = Number(updatedApp?.stats?.syncSent || 0);
            const eCnt = Number(updatedApp?.stats?.emailSent || 0);
            await Notification.create({
                recipient: owner._id,
                type: "otp_milestone",
                title: `Milestone: ${milestone} OTPs sent!`,
                body: `${app.companyName} reached ${milestone} OTPs (${sCnt} via Sync DM, ${eCnt} via Email).`,
                link: "/users/dashboard"
            }).catch(() => {});
        }

        return ok(
            res,
            {
                sent: true,
                mode: isSendOnly ? "send_only" : "managed",
                transport,
                channel: finalChannel,
                fallback,
                deliveredBy: "Email Sender",
                appName: app.companyName,
                purpose: cleanPurpose,
                expiresInMinutes: mins,
                resendAfterSeconds: Math.round(RESEND_COOLDOWN_MS / 1000)
            },
            finalChannel === "sync" ? "OTP sent via Sync DM" : "OTP sent via Email"
        );
    } catch (err) {
        console.error("[vercel-otp/send]", err);
        return fail(res, 500, "Internal Server Error");
    }
}
