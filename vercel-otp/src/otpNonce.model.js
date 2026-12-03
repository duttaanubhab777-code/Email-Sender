import mongoose from "mongoose";

const otpNonceSchema = new mongoose.Schema(
    {
        otpApp: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "OtpApp",
            required: true
        },
        nonce: {
            type: String,
            required: true,
            trim: true,
            maxlength: 64
        },
        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

// Atomic replay protection: each signed Send-Only nonce can only be used once per app
otpNonceSchema.index({ otpApp: 1, nonce: 1 }, { unique: true });
// Auto-delete expired nonces via MongoDB TTL index
otpNonceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpNonce =
    mongoose.models.OtpNonce || mongoose.model("OtpNonce", otpNonceSchema);
