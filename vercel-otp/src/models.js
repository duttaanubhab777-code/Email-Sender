import mongoose from "mongoose";
export { OtpApp } from "./otpApp.model.js";
export { ExternalOtp } from "./externalOtp.model.js";
export { OtpLog } from "./otpLog.model.js";
export { OtpSession } from "./otpSession.model.js";
export { OtpNonce } from "./otpNonce.model.js";

const userSchema = new mongoose.Schema(
    {
        fullName: String,
        email: String,
        isBlocked: Boolean
    },
    { strict: false, collection: "users" }
);
export const User = mongoose.models.User || mongoose.model("User", userSchema);

const systemStateSchema = new mongoose.Schema(
    { key: String },
    { strict: false, collection: "systemstates" }
);
export const SystemState =
    mongoose.models.SystemState ||
    mongoose.model("SystemState", systemStateSchema);

const notificationSchema = new mongoose.Schema(
    {
        recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        type: { type: String, required: true, trim: true },
        title: { type: String, required: true, trim: true, maxlength: 140 },
        body: { type: String, default: "", trim: true, maxlength: 600 },
        link: { type: String, default: "", trim: true, maxlength: 200 },
        readAt: { type: Date, default: null },
        alert: { type: Boolean, default: false }
    },
    { timestamps: true }
);
export const Notification =
    mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
