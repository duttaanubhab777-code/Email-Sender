import crypto from "crypto";
import { waitUntil } from "@vercel/functions";
import { connectDB } from "../../../../src/db.js";
import { fail, hashOtp, ok, parseBody, setCors } from "../../../../src/auth.js";
import { ExternalOtp, Notification, OtpApp, OtpLog, OtpSession } from "../../../../src/models.js";
import { sendMail } from "../../../../src/mailer.js";
import { checkSyncRecipient, isSyncConfigured, sendSyncOtp } from "../../../../src/sync.js";
import { enforceOtpRateLimit } from "../../../../src/otpRateLimit.js";
import { renderCoBrandedOtpEmail, resolveFromName, buildSyncOtpCardContent } from "../../../../src/template.js";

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
        await connectDB();
        const body = parseBody(req);
        const sid = String(body.sessionId || "").trim();
        const action = String(body.action || "").trim().toLowerCase();

        if (!sid || !["send", "verify"].includes(action)) {
            return fail(res, 400, "sessionId and valid action (send | verify) are required");
        }

        const session = await OtpSession.findOne({ sessionId: sid }).populate("otpApp");
        if (!session || !session.otpApp) {
            return fail(res, 404, "Verification session not found or expired");
        }
        if (session.expiresAt <= new Date()) {
            return fail(res, 410, "Session expired. Please return to the app and try again.");
        }
        if (session.status === "consumed") {
            return fail(res, 409, "This verification session was already completed.");
        }

        const app = session.otpApp;
        const now = new Date();
        const ip =
            String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "")
                .split(",")[0]
                .trim() || null;

        // ---- ACTION 1: SEND / RESEND OTP ----
        if (action === "send") {
            const recent = await ExternalOtp.findOne({
                otpApp: app._id,
                email: session.email,
                purpose: session.purpose,
                resendAvailableAt: { $gt: now }
            }).lean();

            if (recent) {
                const waitSec = Math.max(
                    1,
                    Math.ceil((new Date(recent.resendAvailableAt) - now) / 1000)
                );
                return fail(res, 429, `Please wait ${waitSec}s before requesting another code`, {
                    retryAfter: waitSec
                });
            }

            // Central rate-limiter (runs first for both email + Sync — limit is never bypassed even if Sync fails)
            const limitCheck = await enforceOtpRateLimit({
                appId: String(app._id),
                email: session.email
            });
            if (!limitCheck.allowed) {
                res.setHeader("Retry-After", String(limitCheck.retryAfter));
                return fail(res, 429, limitCheck.message, {
                    retryAfter: limitCheck.retryAfter,
                    scope: limitCheck.scope
                });
            }

            const requested = String(body.channel || "auto").toLowerCase();
            const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();
            let finalChannel = "email";
            if (requested === "sync" && allowSync && session.syncAvailable) {
                finalChannel = "sync";
            } else if (requested === "auto" && allowSync) {
                const hasSync = session.syncAvailable || (await checkSyncRecipient(session.email));
                if (hasSync) finalChannel = "sync";
            }

            const code = generateNumericOtp(app.template?.otpLength || 6);
            const mins = Math.min(15, Math.max(2, Number(app.template?.expiryMinutes) || 5));

            try {
                if (finalChannel === "sync") {
                    try {
                        await sendSyncOtp({
                            email: session.email,
                            code,
                            ttlSeconds: mins * 60,
                            esAppId: app.syncIdentity?.syncDeliveryEnabled ? String(app._id) : undefined,
                        themeId: app.template?.syncDm?.theme || app.template?.theme || "modern",
                        ...buildSyncOtpCardContent({ app, purpose: session.purpose, expiryMinutes: mins, email: session.email }),
                            brand: {
                                name: app.companyName,
                                domain: app.domain,
                                logoUrl: app.logoUrl,
                                websiteUrl: app.websiteUrl
                            }
                        });
                    } catch (syncErr) {
                        console.error("[vercel-otp/session/action] Sync DM failed, falling back to email:", syncErr?.message || syncErr);
                        finalChannel = "email";
                    }
                }
                if (finalChannel !== "sync") {
                    const rendered = await renderCoBrandedOtpEmail({
                        app,
                        otp: code,
                        email: session.email,
                        expiryMinutes: mins,
                        purpose: session.purpose
                    });
                    await sendMail({
                        to: session.email,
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
                        user: session.user,
                        email: session.email,
                        mode: "managed",
                        purpose: session.purpose,
                        channel: finalChannel,
                        status: "failed",
                        ipAddress: ip,
                        error: String(err?.message || "Delivery failed").slice(0, 200)
                    })
                ]);
                return fail(res, 502, "Could not deliver code. Please try again.");
            }

            await ExternalOtp.deleteMany({
                otpApp: app._id,
                email: session.email,
                purpose: session.purpose
            });
            await ExternalOtp.create({
                otpApp: app._id,
                user: session.user,
                email: session.email,
                purpose: session.purpose,
                codeHash: hashOtp(app._id, session.email, session.purpose, code),
                channel: finalChannel,
                expiresAt: new Date(now.getTime() + mins * 60 * 1000),
                resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS)
            });

            session.status = "sent";
            session.channel = finalChannel;
            await session.save();

            const incField = finalChannel === "sync" ? "stats.syncSent" : "stats.emailSent";
            const sendBg = Promise.allSettled([
                OtpApp.findOneAndUpdate(
                    { _id: app._id },
                    {
                        $inc: { "stats.totalSent": 1, [incField]: 1 },
                        $set: { "stats.lastUsedAt": now }
                    },
                    { new: true }
                )
                    .lean()
                    .then(updatedApp => {
                        const milestone = Number(updatedApp?.stats?.totalSent || 0);
                        if (milestone > 0 && milestone % 50 === 0) {
                            const sCnt = Number(updatedApp?.stats?.syncSent || 0);
                            const eCnt = Number(updatedApp?.stats?.emailSent || 0);
                            return Notification.create({
                                recipient: session.user,
                                type: "otp_milestone",
                                title: `Milestone: ${milestone} OTPs sent!`,
                                body: `${app.companyName} reached ${milestone} OTPs (${sCnt} via Sync DM, ${eCnt} via Email).`,
                                link: "/users/dashboard"
                            });
                        }
                        return null;
                    })
                    .catch(() => null),
                OtpLog.create({
                    otpApp: app._id,
                    user: session.user,
                    email: session.email,
                    mode: "managed",
                    purpose: session.purpose,
                    channel: finalChannel,
                    status: "sent",
                    ipAddress: ip
                })
            ]);
            try { waitUntil(sendBg); } catch { await sendBg; }

            return ok(
                res,
                {
                    sent: true,
                    channel: finalChannel,
                    expiresInMinutes: mins,
                    resendAfterSeconds: Math.round(RESEND_COOLDOWN_MS / 1000)
                },
                finalChannel === "sync" ? "Code sent to your Sync DM" : "Code sent to your email"
            );
        }

        // ---- ACTION 2: VERIFY OTP ----
        const cleanCode = String(body.otp || "").trim();
        if (!cleanCode) return fail(res, 400, "Please enter the verification code");

        const doc = await ExternalOtp.findOne({
            otpApp: app._id,
            email: session.email,
            purpose: session.purpose
        }).sort({ createdAt: -1 });

        if (!doc) return fail(res, 400, "No active code found. Please request a new code.");
        if (doc.expiresAt <= now) {
            await doc.deleteOne();
            return fail(res, 400, "Code expired. Please request a new code.");
        }
        if (doc.attempts >= doc.maxAttempts) {
            await doc.deleteOne();
            return fail(res, 429, "Too many wrong attempts. Please request a new code.");
        }

        const expected = hashOtp(app._id, session.email, session.purpose, cleanCode);
        const match =
            expected.length === doc.codeHash.length &&
            crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(doc.codeHash));

        if (!match) {
            doc.attempts += 1;
            const left = Math.max(0, doc.maxAttempts - doc.attempts);
            if (left === 0) await doc.deleteOne();
            else await doc.save();
            return fail(
                res,
                400,
                left > 0
                    ? `Incorrect code. ${left} attempt${left === 1 ? "" : "s"} left.`
                    : "Too many wrong attempts. Please request a new code."
            );
        }

        const verifyToken = `es_tok_${crypto.randomBytes(24).toString("hex")}`;
        session.status = "verified";
        session.verifyToken = verifyToken;
        session.verifiedAt = now;
        // Security: finish session.save() and doc.deleteOne() in parallel before responding to prevent OTP replay
        await Promise.all([session.save(), doc.deleteOne()]);

        // Update stats and logs in the background (for faster response and redirect)
        const verifyBg = Promise.allSettled([
            OtpApp.updateOne({ _id: app._id }, { $inc: { "stats.totalVerified": 1 } }),
            OtpLog.findOneAndUpdate(
                { otpApp: app._id, email: session.email, purpose: session.purpose, status: "sent" },
                { $set: { status: "verified" } },
                { sort: { createdAt: -1 } }
            )
        ]);
        try { waitUntil(verifyBg); } catch { await verifyBg; }

        const sigExp = Math.floor(Date.now() / 1000) + 600; // 10 min callback validity
        const verifySig = crypto
            .createHmac("sha256", app.apiKey)
            .update(`verified:${verifyToken}:${session.email}:${session.purpose}:${sigExp}`)
            .digest("hex");

        let finalRedirect = "";
        if (session.redirectUrl) {
            try {
                const u = new URL(session.redirectUrl);
                u.searchParams.set("token", verifyToken);
                u.searchParams.set("email", session.email);
                u.searchParams.set("purpose", session.purpose);
                u.searchParams.set("exp", String(sigExp));
                u.searchParams.set("sig", verifySig);
                finalRedirect = u.toString();
            } catch {
                finalRedirect = "";
            }
        }

        return ok(
            res,
            {
                verified: true,
                token: verifyToken,
                email: session.email,
                purpose: session.purpose,
                redirectUrl: finalRedirect
            },
            "Verification complete!"
        );
    } catch (err) {
        console.error("[vercel-otp/session/action]", err);
        return fail(res, 500, "Something went wrong. Please try again.");
    }
}
