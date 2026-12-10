import mongoose from "mongoose";

// Outbox for OTP and notification emails.
// Emails are saved here as pending before delivery. Once delivered, the document is deleted
// so OTP codes are not retained in the database. MongoDB removes expired documents through the TTL index.
const mailJobSchema = new mongoose.Schema(
    {
        kind: { type: String, enum: ["otp", "notify"], required: true },
        to: { type: String, required: true },
        subject: { type: String, required: true },
        html: { type: String, required: true },
        fromName: { type: String, default: "" },
        replyTo: { type: String, default: "" },

        status: {
            type: String,
            enum: ["pending", "sending", "failed"],
            default: "pending"
        },
        attempts: { type: Number, default: 0 },
        nextAttemptAt: { type: Date, default: Date.now },
        lockedAt: { type: Date, default: null },
        lastError: { type: String, default: null },

        // There is no reason to send this after the OTP expires; MongoDB removes the document automatically.
        expiresAt: { type: Date, required: true }
    },
    { timestamps: true }
);

mailJobSchema.index({ status: 1, nextAttemptAt: 1 });
mailJobSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const MailJob = mongoose.model("MailJob", mailJobSchema);
