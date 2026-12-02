import mongoose from "mongoose";

const externalOtpSchema = new mongoose.Schema(
    {
        otpApp: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "OtpApp",
            required: true,
            index: true
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        purpose: {
            type: String,
            default: "verify",
            lowercase: true,
            trim: true,
            maxlength: 32
        },
        codeHash: {
            type: String,
            required: true
        },
        attempts: {
            type: Number,
            default: 0
        },
        maxAttempts: {
            type: Number,
            default: 5
        },
        channel: {
            type: String,
            enum: ["sync", "email"],
            required: true
        },
        expiresAt: {
            type: Date,
            required: true
        },
        resendAvailableAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

// Auto-delete expired OTPs via MongoDB TTL index
externalOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
externalOtpSchema.index({ otpApp: 1, email: 1, purpose: 1 });

export const ExternalOtp = mongoose.model("ExternalOtp", externalOtpSchema);
