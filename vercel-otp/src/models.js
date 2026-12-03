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
