import crypto from "crypto";
import { Otp } from "../models/otp.model.js";
import { ApiError } from "../utils/ApiError.js";
import { queueOtpEmail } from "./mailQueue.service.js";
import { isSyncConfigured, sendSyncOtp } from "./sync.service.js";
import { enforceOtpRateLimit } from "./otpRateLimit.service.js";
import {
    OTP_EXPIRY_MINUTES,
    OTP_RESEND_COOLDOWN_SECONDS,
    OTP_MAX_ATTEMPTS
} from "../constants.js";

const secret = () => process.env.OTP_SECRET || process.env.ACCESS_TOKEN_SECRET;

const hashCode = (email, purpose, code) =>
    crypto
        .createHmac("sha256", secret())
        .update(`${email}:${purpose}:${code}`)
        .digest("hex");

const cooldownLeft = doc =>
    Math.max(
        0,
        Math.ceil(
            (doc.lastSentAt.getTime() + OTP_RESEND_COOLDOWN_SECONDS * 1000 - Date.now()) / 1000
        )
    );

// Cannot send a new OTP until 30 seconds have elapsed
export const assertCanSend = async (email, purpose) => {
    const existing = await Otp.findOne({ email, purpose });
    const wait = existing ? cooldownLeft(existing) : 0;
    if (wait > 0) {
        throw new ApiError(429, `Please wait ${wait}s before requesting another code`, [
            { retryAfter: wait }
        ]);
    }
    return existing;
};

// Generate an OTP, store its hash in the database, and send it by email or Sync.
export const createAndSendOtp = async ({
    email,
    purpose,
    payload,
    expiryMinutes = OTP_EXPIRY_MINUTES,
    channel = "email"
}) => {
    const cleanChannel = channel === "sync" && isSyncConfigured() ? "sync" : "email";
    const existing = await assertCanSend(email, purpose);

    // Central rate-limiter runs first (for both email + Sync) — so a Sync failure can never bypass the limit
    await enforceOtpRateLimit({ appId: "internal", email });

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

    await Otp.findOneAndUpdate(
        { email, purpose },
        {
            $set: {
                codeHash: hashCode(email, purpose, code),
                attempts: 0,
                lastSentAt: new Date(),
                expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000),
                channel: cleanChannel,
                payload: payload ?? existing?.payload ?? null
            }
        },
        { upsert: true }
    );

    try {
        if (cleanChannel === "sync") {
            try {
                await sendSyncOtp({
                    email,
                    code,
                    ttlSeconds: expiryMinutes * 60,
                    idempotencyKey: `es-otp-${purpose}-${email}-${Date.now()}`,
                    esAppId: "internal"
                });
                return { channel: "sync" };
            } catch (syncErr) {
                console.error("[OTP] Sync DM failed, falling back to email:", syncErr?.message || syncErr);
            }
        }
        await queueOtpEmail({ to: email, code, purpose, minutes: expiryMinutes });
        return { channel: "email" };
    } catch (error) {
        await Otp.deleteOne({ email, purpose });
        throw error;
    }
};

// Resend: returns null if there is no existing pending OTP
export const resendOtp = async ({ email, purpose, expiryMinutes, channel }) => {
    const existing = await Otp.findOne({ email, purpose });
    if (!existing || existing.expiresAt < new Date()) return null;
    await createAndSendOtp({
        email,
        purpose,
        expiryMinutes,
        channel: channel || existing.channel || "email"
    });
    return true;
};

// On match, consumes the OTP (single use) and returns the document
export const verifyOtp = async ({ email, purpose, code }) => {
    const doc = await Otp.findOne({ email, purpose });

    if (!doc || doc.expiresAt < new Date()) {
        if (doc) await Otp.deleteOne({ _id: doc._id });
        throw new ApiError(400, "Code expired or not requested. Please request a new one");
    }

    if (doc.attempts >= OTP_MAX_ATTEMPTS) {
        await Otp.deleteOne({ _id: doc._id });
        throw new ApiError(429, "Too many wrong attempts. Please request a new code");
    }

    const expected = Buffer.from(doc.codeHash);
    const given = Buffer.from(hashCode(email, purpose, String(code ?? "").trim()));
    const ok = expected.length === given.length && crypto.timingSafeEqual(expected, given);

    if (!ok) {
        await Otp.updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });
        const left = OTP_MAX_ATTEMPTS - (doc.attempts + 1);
        throw new ApiError(400, `Invalid code. ${left} attempt(s) left`);
    }

    // atomic delete: prevents the same code from being verified twice
    const consumed = await Otp.findOneAndDelete({ _id: doc._id });
    if (!consumed) throw new ApiError(400, "Invalid or already used code");
    return consumed;
};
