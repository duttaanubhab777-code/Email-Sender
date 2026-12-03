import crypto from "crypto";
import {
    EMAIL_RE,
    authenticateOtpKey,
    checkFlowEnabled,
    fail,
    hashOtp,
    ok,
    parseBody,
    setCors
} from "../../../src/auth.js";
import { ExternalOtp, OtpApp, OtpLog } from "../../../src/models.js";

export default async function handler(req, res) {
    setCors(req, res, "POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    try {
        const body = parseBody(req);
        const auth = await authenticateOtpKey(req, body);
        if (auth.error) return fail(res, auth.error[0], auth.error[1]);
        const { app } = auth;

        const cleanEmail = String(body.email || "").trim().toLowerCase();
        const cleanCode = String(body.otp || "").trim();
        const cleanPurpose =
            String(body.purpose || "verify")
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_-]/g, "")
                .slice(0, 32) || "verify";

        if (!EMAIL_RE.test(cleanEmail) || !cleanCode) {
            return fail(res, 400, "Email and otp are required");
        }
        const flowErr = checkFlowEnabled(app, cleanPurpose);
        if (flowErr) return fail(res, 403, flowErr);

        const doc = await ExternalOtp.findOne({
            otpApp: app._id,
            email: cleanEmail,
            purpose: cleanPurpose
        }).sort({ createdAt: -1 });

        if (!doc) return fail(res, 400, "No active OTP found or it has expired");
        if (doc.expiresAt <= new Date()) {
            await doc.deleteOne();
            return fail(res, 400, "OTP has expired. Please request a new code.");
        }
        if (doc.attempts >= doc.maxAttempts) {
            await doc.deleteOne();
            return fail(res, 429, "Too many wrong attempts. Please request a new OTP.");
        }

        const expected = hashOtp(app._id, cleanEmail, cleanPurpose, cleanCode);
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
                    ? `Invalid OTP. ${left} attempt${left === 1 ? "" : "s"} remaining.`
                    : "Too many wrong attempts. Please request a new OTP."
            );
        }

        await Promise.all([
            doc.deleteOne(),
            OtpApp.updateOne({ _id: app._id }, { $inc: { "stats.totalVerified": 1 } }),
            OtpLog.findOneAndUpdate(
                { otpApp: app._id, email: cleanEmail, purpose: cleanPurpose, status: "sent" },
                { $set: { status: "verified" } },
                { sort: { createdAt: -1 } }
            )
        ]);

        return ok(
            res,
            {
                verified: true,
                email: cleanEmail,
                purpose: cleanPurpose,
                appName: app.companyName
            },
            "OTP verified successfully"
        );
    } catch (err) {
        console.error("[vercel-otp/verify]", err);
        return fail(res, 500, "Internal Server Error");
    }
}
