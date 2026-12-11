import crypto from "crypto";
import mongoose from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { isEmail, normEmail } from "../utils/validators.js";
import {
    uploadOnCloudinary,
    deleteFromCloudinary,
    publicIdFromUrl
} from "../utils/cloudinary.js";
import { OtpApp } from "../models/otpApp.model.js";
import { ExternalOtp } from "../models/externalOtp.model.js";
import { OtpLog } from "../models/otpLog.model.js";
import { OtpSession } from "../models/otpSession.model.js";
import { User } from "../models/user.model.js";
import { sendMail } from "../services/mailer.service.js";
import { notifyUser, notifyAdmins } from "../services/notification.service.js";
import {
    checkSyncRecipient,
    isSyncConfigured,
    sendSyncOtp
} from "../services/sync.service.js";
import { enforceOtpRateLimit } from "../services/otpRateLimit.service.js";
import { getSyncThemesCatalogue } from "../services/syncThemes.service.js";
import {
    getSyncAppLinkStatus,
    isProvisioningConfigured,
    isReservedAppName,
    requestSyncAppVerification,
    syncAppLinkUpsert,
    triggerSyncDomainVerify,
    revokeSyncAppOnDelete
} from "../services/syncProvisioning.service.js";
import { isTheme } from "../services/emailThemes.js";
import {
    autoGenerateTemplate,
    resolveFromName,
    cleanFromName,
    COPY_KEYS,
    renderCoBrandedOtpEmail,
    buildSyncOtpCardContent
} from "../services/otpTemplate.service.js";

const DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
const URL_RE = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const MAX_APPS_PER_USER = 10;
const RESEND_COOLDOWN_MS = 30_000;

const DEFAULT_FLOWS = {
    register: true,
    forgot_password: true,
    login: false,
    verify: true
};

const parseEnabledFlows = (raw, fallback = DEFAULT_FLOWS) => {
    let obj = raw;
    if (typeof raw === "string") {
        try {
            obj = JSON.parse(raw);
        } catch {
            obj = null;
        }
    }
    if (!obj || typeof obj !== "object") return { ...fallback };
    const toBool = (v, fb) =>
        v === undefined ? fb : v === true || v === "true";
    return {
        register: toBool(obj.register, fallback.register),
        forgot_password: toBool(obj.forgot_password, fallback.forgot_password),
        login: toBool(obj.login, fallback.login),
        verify: toBool(obj.verify, fallback.verify)
    };
};

const assertFlowEnabled = (app, purpose) => {
    const flows = { ...DEFAULT_FLOWS, ...(app.enabledFlows || {}) };
    const key = purpose in flows ? purpose : "verify";
    if (flows[key] === false) {
        const label =
            key === "login"
                ? "Login OTP"
                : key === "forgot_password"
                  ? "Forgot Password OTP"
                  : key === "register"
                    ? "Register OTP"
                    : "Verification OTP";
        throw new ApiError(
            403,
            `${label} is disabled for this app. Enable it in OTP Studio → Brand & Settings.`
        );
    }
};


const generateApiKey = () =>
    `es_otp_${crypto.randomBytes(24).toString("hex")}`;

const generateNumericOtp = (len = 6) => {
    const digits = [4, 6, 8].includes(Number(len)) ? Number(len) : 6;
    const max = 10 ** digits;
    const min = 10 ** (digits - 1);
    return String(crypto.randomInt(min, max));
};

const hashOtp = (appId, email, purpose, code) => {
    const secret =
        process.env.OTP_HASH_SECRET ||
        process.env.ACCESS_TOKEN_SECRET ||
        "email-sender-otp-secret";
    return crypto
        .createHmac("sha256", secret)
        .update(`${appId}:${email}:${purpose}:${code}`)
        .digest("hex");
};

const cleanDomain = v =>
    String(v || "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/\/.*$/, "")
        .replace(/^www\./, "");

const validateBrandFields = ({ companyName, description, domain, websiteUrl }) => {
    const cName = String(companyName || "").trim();
    const desc = String(description || "").trim();
    const dom = cleanDomain(domain);
    const web = String(websiteUrl || "").trim();

    if (!cName || cName.length < 2 || cName.length > 80) {
        throw new ApiError(400, "Company name is required (2–80 characters)");
    }
    if (!desc || desc.length < 10 || desc.length > 300) {
        throw new ApiError(400, "Company description is required (10–300 characters)");
    }
    if (!dom || !DOMAIN_RE.test(dom)) {
        throw new ApiError(400, "A valid domain is required (e.g. myapp.com)");
    }
    if (!web || !URL_RE.test(web) || web.length > 250) {
        throw new ApiError(400, "A valid website URL is required (starting with https://)");
    }
    return { companyName: cName, description: desc, domain: dom, websiteUrl: web };
};

const plainSyncIdentity = app => {
    const raw = app?.syncIdentity;
    if (!raw) return {};
    return typeof raw.toObject === "function" ? raw.toObject() : { ...raw };
};

// =========================================================================
// Authenticated OTP Studio Management Routes (/api/v1/otp-apps)
// =========================================================================

// 1. List user's OTP Apps
const listOtpApps = asyncHandler(async (req, res) => {
    const apps = await OtpApp.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res
        .status(200)
        .json(new ApiResponse(200, apps, "OTP apps fetched successfully"));
});

// 2. Create OTP App (Company Name, Description, Domain, Website URL, Logo ALL required)
const createOtpApp = asyncHandler(async (req, res) => {
    const existingCount = await OtpApp.countDocuments({ user: req.user._id });
    if (existingCount >= MAX_APPS_PER_USER) {
        throw new ApiError(
            400,
            `You can create up to ${MAX_APPS_PER_USER} OTP apps per account`
        );
    }

    const brand = validateBrandFields(req.body);
    if (isReservedAppName(brand.companyName)) {
        throw new ApiError(400, `App name '${brand.companyName}' is reserved and cannot be used`);
    }
    const localLogo = req.file?.path;
    if (!localLogo) {
        throw new ApiError(400, "Company logo image is required");
    }

    const uploaded = await uploadOnCloudinary(localLogo);
    if (!uploaded?.secure_url && !uploaded?.url) {
        throw new ApiError(500, "Failed to upload company logo. Please try again.");
    }

    const deliveryPolicy =
        req.body.deliveryPolicy === "email_only" ? "email_only" : "auto";
    const strictDomain =
        req.body.strictDomain === true || req.body.strictDomain === "true";
    const enabledFlows = parseEnabledFlows(req.body.enabledFlows, DEFAULT_FLOWS);

    const autoTpl = autoGenerateTemplate({
        companyName: brand.companyName,
        description: brand.description,
        purpose: "register",
        theme: "modern"
    });

    const app = await OtpApp.create({
        user: req.user._id,
        ...brand,
        logoUrl: uploaded.secure_url || uploaded.url,
        logoPublicId: uploaded.public_id || publicIdFromUrl(uploaded.secure_url || uploaded.url),
        apiKey: generateApiKey(),
        deliveryPolicy,
        strictDomain,
        enabledFlows,
        template: {
            ...autoTpl,
            otpLength: 6,
            expiryMinutes: 5
        }
    });

    notifyUser(req.user._id, {
        type: "otp_app_created",
        title: `OTP app created: ${app.companyName}`,
        body: `${app.companyName} (${app.domain}) is ready in OTP Studio.`,
        link: "/otp-studio"
    });
    notifyAdmins(
        {
            type: "otp_app_created",
            title: `${req.user.fullName || "User"} created an OTP app`,
            body: `${app.companyName} (${app.domain})`,
            link: "/admin"
        },
        { exclude: [req.user._id] }
    );

    return res
        .status(201)
        .json(new ApiResponse(201, app, "OTP app created successfully"));
});

// 3. Update Brand Profile / Policy / Logo
const updateOtpApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const hasBrandFields =
        req.body.companyName !== undefined ||
        req.body.description !== undefined ||
        req.body.domain !== undefined ||
        req.body.websiteUrl !== undefined;

    let identityChanged = Boolean(req.file?.path);
    let domainChanged = false;

    if (hasBrandFields) {
        const nextBrand = validateBrandFields({
            companyName: req.body.companyName ?? app.companyName,
            description: req.body.description ?? app.description,
            domain: req.body.domain ?? app.domain,
            websiteUrl: req.body.websiteUrl ?? app.websiteUrl
        });
        if (isReservedAppName(nextBrand.companyName)) {
            throw new ApiError(400, `App name '${nextBrand.companyName}' is reserved and cannot be used`);
        }

        identityChanged =
            identityChanged ||
            nextBrand.companyName !== app.companyName ||
            nextBrand.domain !== app.domain;
        domainChanged = nextBrand.domain !== app.domain;

        app.companyName = nextBrand.companyName;
        app.description = nextBrand.description;
        app.domain = nextBrand.domain;
        app.websiteUrl = nextBrand.websiteUrl;
    }

    if (identityChanged && app.syncIdentity?.verification === "approved") {
        app.syncIdentity = {
            ...plainSyncIdentity(app),
            verification: "pending",
            ...(domainChanged ? { domainVerified: false } : {}),
            reviewNote: "Re-review required after brand/domain/logo update"
        };
        app.markModified("syncIdentity");
    }

    if (req.body.deliveryPolicy === "auto" || req.body.deliveryPolicy === "email_only") {
        app.deliveryPolicy = req.body.deliveryPolicy;
    }
    let syncOptInChanged = false;
    let shouldRequestSyncOnToggle = false;
    if (req.body.syncDeliveryEnabled !== undefined) {
        const nextOpt =
            req.body.syncDeliveryEnabled === true || req.body.syncDeliveryEnabled === "true";
        const curSync = plainSyncIdentity(app);
        let isDomVerified = Boolean(curSync.domainVerified);
        let curVer = curSync.verification || "auto_approved";

        if (nextOpt) {
            if ((!isDomVerified || !curVer || curVer === "auto_approved") && isProvisioningConfigured()) {
                const live = await getSyncAppLinkStatus(app._id).catch(() => null);
                if (live?.ok && live.data?.linked) {
                    isDomVerified = Boolean(live.data.domainVerified);
                    curVer = live.data.verification || curVer;
                }
            }
            if (!isDomVerified) {
                throw new ApiError(400, "Verify your domain first to enable dedicated Sync chat.");
            }
            if (curVer === "revoked") {
                throw new ApiError(403, "This app was revoked by Sync admin and cannot be enabled.");
            }
            if (curVer === "auto_approved" || curVer === "rejected") {
                shouldRequestSyncOnToggle = true;
            }
        }

        app.syncIdentity = {
            ...curSync,
            domainVerified: isDomVerified,
            verification: curVer,
            syncDeliveryEnabled: nextOpt
        };
        app.markModified("syncIdentity");
        syncOptInChanged = true;
    }
    if (req.body.strictDomain !== undefined) {
        app.strictDomain =
            req.body.strictDomain === true || req.body.strictDomain === "true";
    }
    if (req.body.isActive !== undefined) {
        app.isActive = req.body.isActive === true || req.body.isActive === "true";
    }
    if (req.body.enabledFlows !== undefined) {
        const currentFlows = { ...DEFAULT_FLOWS, ...(app.enabledFlows?.toObject?.() || app.enabledFlows || {}) };
        app.enabledFlows = parseEnabledFlows(req.body.enabledFlows, currentFlows);
    }

    if (req.file?.path) {
        const uploaded = await uploadOnCloudinary(req.file.path);
        if (!uploaded?.secure_url && !uploaded?.url) {
            throw new ApiError(500, "Failed to upload new company logo");
        }
        const oldPubId = app.logoPublicId || publicIdFromUrl(app.logoUrl);
        app.logoUrl = uploaded.secure_url || uploaded.url;
        app.logoPublicId = uploaded.public_id || publicIdFromUrl(app.logoUrl);
        if (oldPubId) deleteFromCloudinary(oldPubId).catch(() => {});
    }

    await app.save();
    if ((identityChanged || syncOptInChanged) && isProvisioningConfigured()) {
        if (shouldRequestSyncOnToggle) {
            const reqRes = await requestSyncAppVerification({ app, ownerEmail: req.user?.email || "" });
            if (!reqRes.ok) {
                throw new ApiError(reqRes.status || 502, reqRes.message || "Could not submit Sync verification request");
            }
            app.syncIdentity = {
                ...plainSyncIdentity(app),
                syncDeliveryEnabled: true,
                verification: reqRes.data?.verification || "pending",
                domainVerified: Boolean(reqRes.data?.domainVerified ?? true),
                domainVerifyToken: reqRes.data?.domainVerifyToken || app.syncIdentity?.domainVerifyToken || "",
                reviewNote: reqRes.data?.reviewNote || "",
                lastSyncedAt: new Date()
            };
            app.markModified("syncIdentity");
            await app.save();

            notifyUser(req.user._id, {
                type: "otp_verify_requested",
                title: `Sync verification requested: ${app.companyName}`,
                body: `Your request for ${app.domain} is now in Sync's admin approval queue.`,
                link: "/otp-studio"
            });
            notifyAdmins(
                {
                    type: "otp_verify_requested",
                    title: `Sync verification requested: ${app.companyName}`,
                    body: `${req.user.fullName || "User"} requested Sync verification for ${app.domain}.`,
                    link: "/admin"
                },
                { exclude: [req.user._id], syncSuperAdmins: true }
            );
        } else if (syncOptInChanged) {
            // If pending or approved, only update syncDeliveryEnabled — do not create a duplicate request
            await syncAppLinkUpsert({ app, ownerEmail: req.user?.email || "" }).catch(() => null);
        } else {
            syncAppLinkUpsert({ app, ownerEmail: req.user?.email || "" }).catch(() => {});
        }
    }
    return res
        .status(200)
        .json(new ApiResponse(200, app, "OTP app updated successfully"));
});

// per-flow copy: keep only the 4 known flows and trim every field to its limit
const cleanPurposeCopies = (incoming, current) => {
    const out = {};
    const base = current && typeof current === "object" ? current : {};
    const inc = incoming && typeof incoming === "object" ? incoming : {};
    for (const key of COPY_KEYS) {
        const src = inc[key] && typeof inc[key] === "object" ? inc[key] : base[key];
        if (!src || typeof src !== "object") continue;
        const subject = String(src.subject || "").trim().slice(0, 140);
        const headline = String(src.headline || "").trim().slice(0, 100);
        const bodyText = String(src.bodyText || "").trim().slice(0, 500);
        if (!subject || !headline || !bodyText) continue;
        out[key] = {
            subject,
            headline,
            bodyText,
            ctaLabel: String(src.ctaLabel || "").trim().slice(0, 40)
        };
    }
    return out;
};

// 4. Update Template Studio Settings
const updateOtpTemplate = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const t = req.body || {};
    const cur = app.template || {};

    app.template = {
        theme: isTheme(t.theme) ? t.theme : cur.theme || "modern",
        accentColor: HEX_RE.test(String(t.accentColor || "").trim())
            ? String(t.accentColor).trim()
            : cur.accentColor || "#1a6dff",
        subject:
            typeof t.subject === "string" && t.subject.trim()
                ? t.subject.trim().slice(0, 140)
                : cur.subject,
        headline:
            typeof t.headline === "string" && t.headline.trim()
                ? t.headline.trim().slice(0, 100)
                : cur.headline,
        bodyText:
            typeof t.bodyText === "string" && t.bodyText.trim()
                ? t.bodyText.trim().slice(0, 500)
                : cur.bodyText,
        ctaLabel:
            typeof t.ctaLabel === "string"
                ? t.ctaLabel.trim().slice(0, 40)
                : cur.ctaLabel || "",
        syncDm:
            t.syncDm && typeof t.syncDm === "object"
                ? {
                      theme: /^[a-z0-9_-]{2,40}$/.test(String(t.syncDm.theme || "").trim().toLowerCase())
                          ? String(t.syncDm.theme).trim().toLowerCase()
                          : "",
                      kicker: String(t.syncDm.kicker || "").trim().slice(0, 40),
                      headline: String(t.syncDm.headline || "").trim().slice(0, 100),
                      intro: String(t.syncDm.intro || "").trim().slice(0, 500),
                      footerNote: String(t.syncDm.footerNote || "").trim().slice(0, 220),
                      showCta: t.syncDm.showCta !== false
                  }
                : cur.syncDm || { theme: "", kicker: "", headline: "", intro: "", footerNote: "", showCta: true },
        supportEmail:
            typeof t.supportEmail === "string"
                ? t.supportEmail.trim().slice(0, 120)
                : cur.supportEmail || "",
        otpLength: [4, 6, 8].includes(Number(t.otpLength))
            ? Number(t.otpLength)
            : cur.otpLength || 6,
        expiryMinutes: Math.min(
            15,
            Math.max(2, Number(t.expiryMinutes) || cur.expiryMinutes || 5)
        ),
        fromName:
            typeof t.fromName === "string"
                ? cleanFromName(t.fromName) || "{{companyName}} via Email Sender"
                : cur.fromName || "{{companyName}} via Email Sender",
        purposes: cleanPurposeCopies(t.purposes, cur.purposes)
    };

    await app.save();
    return res
        .status(200)
        .json(new ApiResponse(200, app, "Template saved successfully"));
});

// 5. Auto-Generate Template Copy
const generateOtpTemplate = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const generated = autoGenerateTemplate({
        companyName: app.companyName,
        description: app.description,
        purpose: req.body?.purpose || "register",
        theme: req.body?.theme || app.template?.theme || "modern",
        variant: req.body?.variant
    });

    return res
        .status(200)
        .json(new ApiResponse(200, generated, "Template auto-generated"));
});

// 6. Rotate OTP API Key
const rotateOtpApiKey = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    app.apiKey = generateApiKey();
    await app.save();

    return res
        .status(200)
        .json(new ApiResponse(200, app, "API key rotated successfully"));
});

// 7. Delete OTP App
const deleteOtpApp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const pubId = app.logoPublicId || publicIdFromUrl(app.logoUrl);
    await Promise.all([
        ExternalOtp.deleteMany({ otpApp: app._id }),
        OtpLog.deleteMany({ otpApp: app._id }),
        app.deleteOne()
    ]);
    if (pubId) deleteFromCloudinary(pubId).catch(() => {});
    if (isProvisioningConfigured()) {
        revokeSyncAppOnDelete(app._id).catch(() => {});
    }

    notifyUser(req.user._id, {
        type: "otp_app_deleted",
        title: `OTP app deleted: ${app.companyName}`,
        body: `${app.companyName} (${app.domain}) and its OTP keys were removed.`,
        link: "/otp-studio"
    });
    notifyAdmins(
        {
            type: "otp_app_deleted",
            title: `${req.user.fullName || "User"} deleted an OTP app`,
            body: `${app.companyName} (${app.domain})`,
            link: "/admin"
        },
        { exclude: [req.user._id] }
    );

    return res
        .status(200)
        .json(new ApiResponse(200, { _id: id }, "OTP app deleted successfully"));
});

// 8. Get OTP App Logs
const getOtpAppLogs = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");

    const app = await OtpApp.findOne({ _id: id, user: req.user._id }).lean();
    if (!app) throw new ApiError(404, "OTP app not found");

    const logs = await OtpLog.find({ otpApp: app._id })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean();

    return res
        .status(200)
        .json(new ApiResponse(200, { stats: app.stats, items: logs }, "OTP logs fetched"));
});

// =========================================================================
// Shared Core Delivery & Verification Engine (used by Playground + Public API)
// =========================================================================

async function dispatchOtpCore({
    app,
    owner,
    email,
    customOtp,
    purpose = "verify",
    requestedChannel = "auto",
    expiryMinutes,
    ipAddress
}) {
    const cleanEmail = normEmail(email);
    if (!isEmail(cleanEmail)) {
        throw new ApiError(400, "A valid recipient email is required");
    }

    const cleanPurpose =
        String(purpose || "verify")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "")
            .slice(0, 32) || "verify";

    assertFlowEnabled(app, cleanPurpose);

    const isSendOnly =
        customOtp !== undefined &&
        customOtp !== null &&
        String(customOtp).trim() !== "";

    let code;
    if (isSendOnly) {
        code = String(customOtp).trim();
        if (!/^[a-zA-Z0-9-]{4,12}$/.test(code)) {
            throw new ApiError(
                400,
                "Custom otp must be 4–12 alphanumeric characters"
            );
        }
    } else {
        code = generateNumericOtp(app.template?.otpLength || 6);
    }

    const mins = Math.min(
        15,
        Math.max(2, Number(expiryMinutes) || app.template?.expiryMinutes || 5)
    );
    const now = new Date();

    // Cooldown check (prevent spam loops for Managed mode)
    if (!isSendOnly) {
        const recent = await ExternalOtp.findOne({
            otpApp: app._id,
            email: cleanEmail,
            purpose: cleanPurpose,
            resendAvailableAt: { $gt: now }
        }).lean();
        if (recent) {
            const waitSec = Math.max(
                1,
                Math.ceil((new Date(recent.resendAvailableAt) - now) / 1000)
            );
            throw new ApiError(
                429,
                `Please wait ${waitSec}s before requesting another code`,
                [{ retryAfter: waitSec }]
            );
        }
    }

    // Central rate-limiter (runs first for both email and Sync — Sync failures do not bypass the limit)
    await enforceOtpRateLimit({ appId: String(app._id), email: cleanEmail });

    // Decide channel: Sync vs Email
    let finalChannel = "email";
    let fallback = false;
    const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();

    if (requestedChannel === "sync") {
        if (!allowSync) {
            finalChannel = "email";
            fallback = true;
        } else {
            const hasSync = await checkSyncRecipient(cleanEmail);
            if (hasSync) finalChannel = "sync";
            else {
                finalChannel = "email";
                fallback = true;
            }
        }
    } else if (requestedChannel === "auto" && allowSync) {
        const hasSync = await checkSyncRecipient(cleanEmail);
        if (hasSync) finalChannel = "sync";
    }

    // Deliver (safely falls back to email if Sync fails — no OTP is ever lost)
    try {
        if (finalChannel === "sync") {
            try {
                await sendSyncOtp({
                    email: cleanEmail,
                    code,
                    ttlSeconds: mins * 60,
                    esAppId: app.syncIdentity?.syncDeliveryEnabled ? String(app._id) : undefined,
                    // Exact Gmail/Email theme colors, design, and font in Sync DM (or a separate Sync theme if selected)
                    themeId: app.template?.syncDm?.theme || app.template?.theme || "modern",
                    ...buildSyncOtpCardContent({ app, purpose: cleanPurpose, expiryMinutes: mins, email: cleanEmail }),
                    brand: {
                        name: app.companyName,
                        domain: app.domain,
                        logoUrl: app.logoUrl,
                        websiteUrl: app.websiteUrl
                    }
                });
            } catch (syncErr) {
                console.error("[OTP App] Sync DM failed, falling back to email:", syncErr?.message || syncErr);
                finalChannel = "email";
                fallback = true;
            }
        }
        if (finalChannel !== "sync") {
            const rendered = await renderCoBrandedOtpEmail({
                app,
                otp: code,
                email: cleanEmail,
                expiryMinutes: mins,
                purpose: cleanPurpose
            });
            await sendMail({
                to: cleanEmail,
                subject: rendered.subject,
                html: rendered.html,
                fromName: resolveFromName(app),
                replyTo: app.template?.supportEmail
                    ? { email: app.template.supportEmail, name: app.companyName }
                    : undefined
            });
        }
    } catch (err) {
        await Promise.all([
            OtpApp.updateOne(
                { _id: app._id },
                { $inc: { "stats.totalFailed": 1 }, $set: { "stats.lastUsedAt": now } }
            ),
            OtpLog.create({
                otpApp: app._id,
                user: owner._id,
                email: cleanEmail,
                mode: isSendOnly ? "send_only" : "managed",
                purpose: cleanPurpose,
                channel: finalChannel,
                status: "failed",
                ipAddress,
                error: String(err?.message || "Delivery failed").slice(0, 200)
            })
        ]);
        throw err;
    }

    // Save hashed OTP only for Managed Mode
    if (!isSendOnly) {
        await ExternalOtp.deleteMany({
            otpApp: app._id,
            email: cleanEmail,
            purpose: cleanPurpose
        });
        await ExternalOtp.create({
            otpApp: app._id,
            user: owner._id,
            email: cleanEmail,
            purpose: cleanPurpose,
            codeHash: hashOtp(app._id, cleanEmail, cleanPurpose, code),
            channel: finalChannel,
            expiresAt: new Date(now.getTime() + mins * 60 * 1000),
            resendAvailableAt: new Date(now.getTime() + RESEND_COOLDOWN_MS)
        });
    }

    const incField =
        finalChannel === "sync" ? "stats.syncSent" : "stats.emailSent";
    const [updatedApp] = await Promise.all([
        OtpApp.findOneAndUpdate(
            { _id: app._id },
            {
                $inc: { "stats.totalSent": 1, [incField]: 1 },
                $set: { "stats.lastUsedAt": now }
            },
            { new: true }
        ).lean(),
        OtpLog.create({
            otpApp: app._id,
            user: owner._id,
            email: cleanEmail,
            mode: isSendOnly ? "send_only" : "managed",
            purpose: cleanPurpose,
            channel: finalChannel,
            status: "sent",
            ipAddress
        })
    ]);

    const totalMilestone = Number(updatedApp?.stats?.totalSent || 0);
    if (totalMilestone > 0 && totalMilestone % 50 === 0) {
        const sCnt = Number(updatedApp?.stats?.syncSent || 0);
        const eCnt = Number(updatedApp?.stats?.emailSent || 0);
        notifyUser(owner._id, {
            type: "otp_milestone",
            title: `Milestone: ${totalMilestone} OTPs sent!`,
            body: `${app.companyName} reached ${totalMilestone} OTPs (${sCnt} via Sync DM, ${eCnt} via Email).`,
            link: "/users/dashboard"
        });
        notifyAdmins(
            {
                type: "otp_milestone",
                title: `${app.companyName} hit ${totalMilestone} OTPs`,
                body: `Sync DM: ${sCnt} · Email: ${eCnt}`,
                link: "/admin"
            },
            { exclude: [owner._id] }
        );
    }

    return {
        sent: true,
        mode: isSendOnly ? "send_only" : "managed",
        channel: finalChannel,
        fallback,
        deliveredBy: "Email Sender",
        appName: app.companyName,
        purpose: cleanPurpose,
        expiresInMinutes: mins,
        resendAfterSeconds: Math.round(RESEND_COOLDOWN_MS / 1000)
    };
}

async function verifyOtpCore({ app, email, otp, purpose = "verify" }) {
    const cleanEmail = normEmail(email);
    const cleanCode = String(otp || "").trim();
    const cleanPurpose =
        String(purpose || "verify")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "")
            .slice(0, 32) || "verify";

    if (!isEmail(cleanEmail) || !cleanCode) {
        throw new ApiError(400, "Email and otp are required");
    }
    assertFlowEnabled(app, cleanPurpose);

    const doc = await ExternalOtp.findOne({
        otpApp: app._id,
        email: cleanEmail,
        purpose: cleanPurpose
    }).sort({ createdAt: -1 });

    if (!doc) {
        throw new ApiError(400, "No active OTP found or it has expired");
    }
    if (doc.expiresAt <= new Date()) {
        await doc.deleteOne();
        throw new ApiError(400, "OTP has expired. Please request a new code.");
    }
    if (doc.attempts >= doc.maxAttempts) {
        await doc.deleteOne();
        throw new ApiError(
            429,
            "Too many wrong attempts. Please request a new OTP."
        );
    }

    const expected = hashOtp(app._id, cleanEmail, cleanPurpose, cleanCode);
    const match =
        expected.length === doc.codeHash.length &&
        crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(doc.codeHash));

    if (!match) {
        doc.attempts += 1;
        const left = Math.max(0, doc.maxAttempts - doc.attempts);
        if (left === 0) await doc.deleteOne();
        else await doc.save();
        throw new ApiError(
            400,
            left > 0
                ? `Invalid OTP. ${left} attempt${left === 1 ? "" : "s"} remaining.`
                : "Too many wrong attempts. Please request a new OTP."
        );
    }

    await Promise.all([
        doc.deleteOne(),
        OtpApp.updateOne(
            { _id: app._id },
            { $inc: { "stats.totalVerified": 1 } }
        ),
        OtpLog.findOneAndUpdate(
            { otpApp: app._id, email: cleanEmail, purpose: cleanPurpose, status: "sent" },
            { $set: { status: "verified" } },
            { sort: { createdAt: -1 } }
        )
    ]);

    return {
        verified: true,
        email: cleanEmail,
        purpose: cleanPurpose,
        appName: app.companyName
    };
}

// 9. Playground Test Send (authenticated owner)
const testSendOtp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const result = await dispatchOtpCore({
        app,
        owner: req.user,
        email: req.body?.email || req.user.email,
        customOtp: req.body?.otp,
        purpose: req.body?.purpose || "test",
        requestedChannel: req.body?.channel || "auto",
        expiryMinutes: req.body?.expiresInMinutes,
        ipAddress: req.ip
    });

    return res
        .status(200)
        .json(new ApiResponse(200, result, "Test OTP dispatched"));
});

// 10. Playground Test Verify (authenticated owner)
const testVerifyOtp = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const result = await verifyOtpCore({
        app,
        email: req.body?.email || req.user.email,
        otp: req.body?.otp,
        purpose: req.body?.purpose || "test"
    });

    return res
        .status(200)
        .json(new ApiResponse(200, result, "Test OTP verified successfully"));
});

// =========================================================================
// Public API-Key Endpoints (/api/v1/otp/*) — Mirrors vercel-otp
// =========================================================================

async function resolveOtpAppFromKey(req) {
    const key =
        req.headers["x-api-key"] ||
        req.body?.access_key ||
        req.query?.apiKey;
    if (!key || typeof key !== "string") {
        throw new ApiError(401, "API Key is missing in x-api-key header");
    }
    const app = await OtpApp.findOne({ apiKey: key.trim() });
    if (!app) throw new ApiError(401, "Invalid OTP API Key");
    if (!app.isActive) {
        throw new ApiError(403, "This OTP app is paused. Enable it in OTP Studio.");
    }
    const owner = await User.findById(app.user).select("fullName email isBlocked");
    if (!owner || owner.isBlocked) {
        throw new ApiError(403, "API key owner is not allowed to send OTPs");
    }

    if (app.strictDomain) {
        const origin = String(req.headers.origin || req.headers.referer || "").toLowerCase();
        if (origin && !origin.includes(app.domain)) {
            throw new ApiError(403, `Origin not allowed for domain ${app.domain}`);
        }
    }
    return { app, owner };
}

const externalSendOtp = asyncHandler(async (req, res) => {
    const { app, owner } = await resolveOtpAppFromKey(req);
    const result = await dispatchOtpCore({
        app,
        owner,
        email: req.body?.email,
        customOtp: req.body?.otp,
        purpose: req.body?.purpose || "verify",
        requestedChannel: req.body?.channel || "auto",
        expiryMinutes: req.body?.expiresInMinutes,
        ipAddress: req.ip
    });
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                result,
                result.channel === "sync"
                    ? "OTP sent via Sync DM"
                    : "OTP sent via Email"
            )
        );
});

const externalVerifyOtp = asyncHandler(async (req, res) => {
    const { app } = await resolveOtpAppFromKey(req);
    const result = await verifyOtpCore({
        app,
        email: req.body?.email,
        otp: req.body?.otp,
        purpose: req.body?.purpose || "verify"
    });
    return res
        .status(200)
        .json(new ApiResponse(200, result, "OTP verified successfully"));
});

const externalCheckChannel = asyncHandler(async (req, res) => {
    const { app } = await resolveOtpAppFromKey(req);
    const cleanEmail = normEmail(req.body?.email || req.query?.email);
    if (!isEmail(cleanEmail)) {
        throw new ApiError(400, "A valid email is required");
    }
    const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();
    const syncAvailable = allowSync ? await checkSyncRecipient(cleanEmail) : false;

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                email: cleanEmail,
                syncAvailable,
                recommendedChannel: syncAvailable ? "sync" : "email",
                deliveryPolicy: app.deliveryPolicy
            },
            "Channel availability checked"
        )
    );
});


// 11. Playground: Create Hosted Verification Page Session (authenticated owner)
const createTestOtpSession = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    const cleanEmail = normEmail(req.body?.email || req.user.email);
    if (!isEmail(cleanEmail)) throw new ApiError(400, "A valid email is required");

    const cleanPurpose =
        String(req.body?.purpose || "register")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, "")
            .slice(0, 32) || "register";

    assertFlowEnabled(app, cleanPurpose);

    const allowSync = app.deliveryPolicy !== "email_only" && isSyncConfigured();
    const syncAvailable = allowSync ? await checkSyncRecipient(cleanEmail) : false;

    const sessionId = `es_sess_${crypto.randomBytes(16).toString("hex")}`;
    await OtpSession.create({
        sessionId,
        otpApp: app._id,
        user: req.user._id,
        email: cleanEmail,
        purpose: cleanPurpose,
        redirectUrl: "",
        syncAvailable,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    });

    return res.status(201).json(
        new ApiResponse(
            201,
            { sessionId, email: cleanEmail, purpose: cleanPurpose, syncAvailable },
            "Test hosted session created"
        )
    );
});


// 12. Cached Sync Card Themes catalogue (ETag-cached from Sync API, zero cronjobs)
const listSyncThemes = asyncHandler(async (req, res) => {
    const force = String(req.query?.refresh || "false").toLowerCase() === "true";
    const catalogue = await getSyncThemesCatalogue({ force });
    return res.status(200).json(
        new ApiResponse(200, catalogue, "Sync card themes fetched")
    );
});


// 13. Phase 4: Sync Verification Status / Request / Domain Check (.well-known)
const getAppSyncVerification = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    if (!isProvisioningConfigured()) {
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    linked: false,
                    provisioningConfigured: false,
                    esAppId: String(app._id),
                    syncDeliveryEnabled: Boolean(app.syncIdentity?.syncDeliveryEnabled),
                    verification: app.syncIdentity?.verification || "auto_approved",
                    domainVerified: Boolean(app.syncIdentity?.domainVerified),
                    domainVerifyToken: app.syncIdentity?.domainVerifyToken || ""
                },
                "Local Sync verification status"
            )
        );
    }

    let remote = await getSyncAppLinkStatus(app._id);
    if (remote.ok && !remote.data?.linked && !isReservedAppName(app.companyName)) {
        const provisioned = await syncAppLinkUpsert({ app, ownerEmail: req.user?.email || "" });
        if (provisioned.ok && provisioned.data) {
            remote = { ok: true, data: { linked: true, ...provisioned.data } };
        }
    }
    if (!remote.ok) {
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    linked: false,
                    esAppId: String(app._id),
                    syncDeliveryEnabled: Boolean(app.syncIdentity?.syncDeliveryEnabled),
                    verification: app.syncIdentity?.verification || "auto_approved",
                    domainVerified: Boolean(app.syncIdentity?.domainVerified),
                    domainVerifyToken: app.syncIdentity?.domainVerifyToken || "",
                    syncWarning: remote.message
                },
                "Cached Sync verification status"
            )
        );
    }

    if (remote.data?.linked) {
        const prevVerification = app.syncIdentity?.verification || "auto_approved";
        const nextVerification = remote.data.verification || "auto_approved";
        app.syncIdentity = {
            ...plainSyncIdentity(app),
            syncDeliveryEnabled: Boolean(remote.data.syncDeliveryEnabled),
            verification: nextVerification,
            domainVerified: Boolean(remote.data.domainVerified),
            domainVerifyToken: remote.data.domainVerifyToken || "",
            reviewNote: remote.data.reviewNote || "",
            lastSyncedAt: new Date()
        };
        app.markModified("syncIdentity");
        await app.save();

        if (prevVerification !== "approved" && nextVerification === "approved") {
            notifyUser(req.user._id, {
                type: "otp_sync_approved",
                title: `${app.companyName} verified on Sync!`,
                body: `Sync approved ${app.companyName}. OTPs now deliver in your own dedicated Sync chat with your logo and gold badge.`,
                link: "/otp-studio"
            });
            notifyAdmins(
                {
                    type: "otp_sync_approved",
                    title: `Sync approved: ${app.companyName}`,
                    body: `${app.companyName} (${app.domain}) is now live on Sync.`,
                    link: "/admin"
                },
                { exclude: [req.user._id] }
            );
        }
    }

    return res.status(200).json(
        new ApiResponse(200, remote.data, "Sync verification status fetched")
    );
});

const requestAppSyncVerification = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    if (isReservedAppName(app.companyName)) {
        throw new ApiError(400, `App name '${app.companyName}' is reserved and cannot be verified`);
    }
    if (!isProvisioningConfigured()) {
        throw new ApiError(503, "Sync verification is not configured on the server yet");
    }

    let isDomainVerified = Boolean(app.syncIdentity?.domainVerified);
    if (!isDomainVerified) {
        const statusRes = await getSyncAppLinkStatus(app._id);
        if (statusRes.ok && statusRes.data?.domainVerified) {
            isDomainVerified = true;
        }
    }
    if (!isDomainVerified) {
        throw new ApiError(
            400,
            "Please verify your domain first before requesting Sync verification."
        );
    }

    const existingVer = app.syncIdentity?.verification || "auto_approved";
    if (existingVer === "pending" || existingVer === "approved") {
        app.syncIdentity = {
            ...plainSyncIdentity(app),
            syncDeliveryEnabled: true,
            lastSyncedAt: new Date()
        };
        app.markModified("syncIdentity");
        await app.save();
        await syncAppLinkUpsert({ app, ownerEmail: req.user?.email || "" }).catch(() => null);
        return res.status(200).json(
            new ApiResponse(
                200,
                {
                    linked: true,
                    esAppId: String(app._id),
                    verification: existingVer,
                    domainVerified: true,
                    domainVerifyToken: app.syncIdentity?.domainVerifyToken || "",
                    syncDeliveryEnabled: true,
                    alreadyRequested: true
                },
                existingVer === "approved"
                    ? "Already verified on Sync — dedicated chat enabled"
                    : "Verification request is already pending Sync admin review"
            )
        );
    }

    const remote = await requestSyncAppVerification({ app, ownerEmail: req.user?.email || "" });
    if (!remote.ok) throw new ApiError(remote.status || 502, remote.message);

    app.syncIdentity = {
        ...plainSyncIdentity(app),
        syncDeliveryEnabled: true,
        verification: remote.data?.verification || "pending",
        domainVerified: Boolean(remote.data?.domainVerified ?? isDomainVerified),
        domainVerifyToken: remote.data?.domainVerifyToken || app.syncIdentity?.domainVerifyToken || "",
        reviewNote: remote.data?.reviewNote || "",
        lastSyncedAt: new Date()
    };
    app.markModified("syncIdentity");
    await app.save();

    notifyUser(req.user._id, {
        type: "otp_verify_requested",
        title: `Sync verification requested: ${app.companyName}`,
        body: `Complete domain verification for ${app.domain} to unlock your own Sync chat.`,
        link: "/otp-studio"
    });
    notifyAdmins(
        {
            type: "otp_verify_requested",
            title: `Sync verification requested: ${app.companyName}`,
            body: `${req.user.fullName || "User"} requested Sync verification for ${app.domain}.`,
            link: "/admin"
        },
        { exclude: [req.user._id], syncSuperAdmins: true }
    );

    return res.status(200).json(
        new ApiResponse(200, remote.data, "Sync verification requested")
    );
});

const verifyAppSyncDomain = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid app id");
    const app = await OtpApp.findOne({ _id: id, user: req.user._id });
    if (!app) throw new ApiError(404, "OTP app not found");

    if (!isProvisioningConfigured()) {
        throw new ApiError(503, "Sync verification is not configured on the server yet");
    }
    const method = req.body?.method === "dns_txt" ? "dns_txt" : "well_known";
    const remote = await triggerSyncDomainVerify({ esAppId: app._id, method });
    if (!remote.ok) throw new ApiError(remote.status || 502, remote.message);

    if (remote.data) {
        const wasVerified = Boolean(app.syncIdentity?.domainVerified);
        app.syncIdentity = {
            ...plainSyncIdentity(app),
            verification: remote.data.verification || app.syncIdentity?.verification || "auto_approved",
            domainVerified: Boolean(remote.data.domainVerified),
            domainVerifyToken: remote.data.domainVerifyToken || app.syncIdentity?.domainVerifyToken || "",
            lastSyncedAt: new Date()
        };
        app.markModified("syncIdentity");
        await app.save();

        if (!wasVerified && remote.data.domainVerified) {
            notifyUser(req.user._id, {
                type: "otp_domain_verified",
                title: `Domain verified: ${app.domain}`,
                body: `${app.companyName} is now verified and waiting in Sync's admin approval queue.`,
                link: "/otp-studio"
            });
            notifyAdmins(
                {
                    type: "otp_domain_verified",
                    title: `Domain verified: ${app.companyName}`,
                    body: `${app.domain} verified — ready in Sync Admin → Business → OTP Apps.`,
                    link: "/admin"
                },
                { exclude: [req.user._id], syncSuperAdmins: true }
            );
        }
    }

    return res.status(200).json(
        new ApiResponse(200, remote.data, remote.data?.domainVerified ? "Domain verified" : "Domain not verified yet")
    );
});

export {
    listOtpApps,
    listSyncThemes,
    getAppSyncVerification,
    requestAppSyncVerification,
    verifyAppSyncDomain,
    createOtpApp,
    updateOtpApp,
    updateOtpTemplate,
    generateOtpTemplate,
    rotateOtpApiKey,
    deleteOtpApp,
    getOtpAppLogs,
    testSendOtp,
    testVerifyOtp,
    createTestOtpSession,
    externalSendOtp,
    externalVerifyOtp,
    externalCheckChannel
};
