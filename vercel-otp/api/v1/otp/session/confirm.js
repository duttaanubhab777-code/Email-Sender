import { authenticateOtpKey, fail, ok, parseBody, setCors } from "../../../../src/auth.js";
import { OtpSession } from "../../../../src/models.js";

export default async function handler(req, res) {
    setCors(req, res, "POST, OPTIONS");
    if (req.method === "OPTIONS") return res.status(204).end();
    if (req.method !== "POST") return fail(res, 405, "Method not allowed");

    try {
        const body = parseBody(req);
        const auth = await authenticateOtpKey(req, body);
        if (auth.error) return fail(res, auth.error[0], auth.error[1]);

        const token = String(body.token || "").trim();
        if (!token) return fail(res, 400, "Verification token is required");

        const session = await OtpSession.findOne({
            otpApp: auth.app._id,
            verifyToken: token
        });

        if (!session) return fail(res, 400, "Invalid or expired verification token");
        if (session.status === "consumed") {
            return fail(res, 409, "This verification token has already been used");
        }
        if (session.status !== "verified") {
            return fail(res, 400, "OTP session is not verified yet");
        }

        session.status = "consumed";
        session.consumedAt = new Date();
        await session.save();

        return ok(
            res,
            {
                verified: true,
                email: session.email,
                purpose: session.purpose,
                appName: auth.app.companyName,
                verifiedAt: session.verifiedAt
            },
            "Verification token confirmed"
        );
    } catch (err) {
        console.error("[vercel-otp/session/confirm]", err);
        return fail(res, 500, "Failed to confirm verification token");
    }
}
