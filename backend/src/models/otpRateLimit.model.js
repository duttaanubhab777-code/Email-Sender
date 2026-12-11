import mongoose from "mongoose";

// Central OTP rate-limit counters (auto-expire via TTL index — no cronjob needed)
const otpRateCounterSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true },
    count: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true }
});

otpRateCounterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Admin-editable OTP rate-limit settings (updatable in MongoDB without redeploying)
const otpLimitSettingsSchema = new mongoose.Schema(
    {
        key: { type: String, default: "otp_limits", unique: true },
        enabled: { type: Boolean, default: true },
        perAppPerMin: { type: Number, default: 4, min: 1, max: 30 },
        perAppPerHour: { type: Number, default: 50, min: 5, max: 500 },
        globalPerHour: { type: Number, default: 100, min: 10, max: 1000 },
        globalPerDay: { type: Number, default: 400, min: 20, max: 5000 },
        alertPerHour: { type: Number, default: 30, min: 5, max: 500 },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
    },
    { timestamps: true }
);

export const OtpRateCounter =
    mongoose.models.OtpRateCounter ||
    mongoose.model("OtpRateCounter", otpRateCounterSchema, "otpratecounters");

export const OtpLimitSettings =
    mongoose.models.OtpLimitSettings ||
    mongoose.model("OtpLimitSettings", otpLimitSettingsSchema, "otplimitsettings");
