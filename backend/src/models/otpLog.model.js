import mongoose from "mongoose";

const otpLogSchema = new mongoose.Schema(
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
            required: true,
            index: true
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        mode: {
            type: String,
            enum: ["send_only", "managed"],
            required: true
        },
        purpose: {
            type: String,
            default: "verify",
            maxlength: 32
        },
        channel: {
            type: String,
            enum: ["sync", "email"],
            required: true
        },
        status: {
            type: String,
            enum: ["sent", "verified", "failed"],
            default: "sent"
        },
        ipAddress: {
            type: String,
            default: null
        },
        error: {
            type: String,
            default: null
        }
    },
    { timestamps: true }
);

otpLogSchema.index({ otpApp: 1, createdAt: -1 });

export const OtpLog = mongoose.model("OtpLog", otpLogSchema);
