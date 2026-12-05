import mongoose from "mongoose";
import { THEME_IDS } from "../services/emailThemes.js";

const otpAppSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        // ---- Required Company / App Brand Profile ----
        companyName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80
        },
        description: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },
        domain: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 120
        },
        websiteUrl: {
            type: String,
            required: true,
            trim: true,
            maxlength: 250
        },
        logoUrl: {
            type: String,
            required: true,
            trim: true
        },
        logoPublicId: {
            type: String,
            default: null
        },

        // ---- Dedicated OTP API Key ----
        apiKey: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        // ---- Sync Identity & Verification (Phase 4 — মালিক সরাসরি approved করতে পারবে না) ----
        syncIdentity: {
            syncDeliveryEnabled: { type: Boolean, default: false },
            verification: {
                type: String,
                enum: ["auto_approved", "pending", "approved", "rejected", "revoked"],
                default: "auto_approved"
            },
            domainVerified: { type: Boolean, default: false },
            domainVerifyToken: { type: String, default: "" },
            reviewNote: { type: String, default: "" },
            lastSyncedAt: { type: Date, default: null }
        },

        isActive: {
            type: Boolean,
            default: true
        },

        // ---- Delivery & Security Policy ----
        // "auto" = Sync if available else Email | "email_only" = Always Email
        deliveryPolicy: {
            type: String,
            enum: ["auto", "email_only"],
            default: "auto"
        },
        strictDomain: {
            type: Boolean,
            default: false
        },

        // ---- Optional Per-Flow OTP Controls (Login OTP is OFF by default) ----
        enabledFlows: {
            register: { type: Boolean, default: true },
            forgot_password: { type: Boolean, default: true },
            login: { type: Boolean, default: false },
            verify: { type: Boolean, default: true }
        },

        // ---- Template Studio Settings (Core collaboration header/box/warning/footer stay locked by default) ----
        template: {
            theme: {
                type: String,
                trim: true,
                lowercase: true,
                match: /^[a-z0-9_-]{2,40}$/,
                default: "modern"
            },
            accentColor: {
                type: String,
                default: "#1a6dff"
            },
            subject: {
                type: String,
                default: "{{otp}} is your {{companyName}} verification code",
                maxlength: 140
            },
            headline: {
                type: String,
                default: "Verify your identity",
                maxlength: 100
            },
            bodyText: {
                type: String,
                default:
                    "Enter the verification code below to securely continue to {{companyName}}.",
                maxlength: 500
            },
            ctaLabel: {
                type: String,
                default: "",
                maxlength: 40
            },
            syncDm: {
                theme: { type: String, trim: true, lowercase: true, maxlength: 40, default: "" },
                kicker: { type: String, trim: true, maxlength: 40, default: "" },
                headline: { type: String, trim: true, maxlength: 100, default: "" },
                intro: { type: String, trim: true, maxlength: 500, default: "" },
                footerNote: { type: String, trim: true, maxlength: 220, default: "" },
                showCta: { type: Boolean, default: true }
            },
            supportEmail: {
                type: String,
                default: "",
                maxlength: 120
            },
            // Sender display name, e.g. "{{companyName}} Security" (see FROM_NAME_OPTIONS)
            fromName: {
                type: String,
                default: "{{companyName}} via Email Sender",
                maxlength: 60
            },
            // Own copy per flow: { register, login, reset, verify } -> { subject, headline, bodyText, ctaLabel }
            purposes: {
                type: mongoose.Schema.Types.Mixed,
                default: {}
            },
            otpLength: {
                type: Number,
                enum: [4, 6, 8],
                default: 6
            },
            expiryMinutes: {
                type: Number,
                min: 2,
                max: 15,
                default: 5
            }
        },

        // ---- Live Counters ----
        stats: {
            totalSent: { type: Number, default: 0 },
            totalVerified: { type: Number, default: 0 },
            totalFailed: { type: Number, default: 0 },
            syncSent: { type: Number, default: 0 },
            emailSent: { type: Number, default: 0 },
            lastUsedAt: { type: Date, default: null }
        }
    },
    { timestamps: true }
);

export const OtpApp = mongoose.model("OtpApp", otpAppSchema);
