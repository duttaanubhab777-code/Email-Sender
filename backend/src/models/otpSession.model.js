import mongoose from "mongoose";

const otpSessionSchema = new mongoose.Schema(
    {
        sessionId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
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
            default: "register",
            lowercase: true,
            trim: true,
            maxlength: 32
        },
        redirectUrl: {
            type: String,
            default: "",
            maxlength: 400
        },
        status: {
            type: String,
            enum: ["pending", "sent", "verified", "consumed"],
            default: "pending"
        },
        channel: {
            type: String,
            enum: ["sync", "email", null],
            default: null
        },
        syncAvailable: {
            type: Boolean,
            default: false
        },
        verifyToken: {
            type: String,
            unique: true,
            sparse: true
        },
        verifiedAt: { type: Date, default: null },
        consumedAt: { type: Date, default: null },
        expiresAt: {
            type: Date,
            required: true
        }
    },
    { timestamps: true }
);

otpSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpSession =
    mongoose.models.OtpSession || mongoose.model("OtpSession", otpSessionSchema);
