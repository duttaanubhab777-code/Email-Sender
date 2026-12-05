import { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";
import {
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
} from "../controllers/otpApp.controller.js";

// Authenticated management routes: /api/v1/otp-apps
const otpAppRouter = Router();
otpAppRouter.use(verifyJWT);

otpAppRouter
    .route("/")
    .get(listOtpApps)
    .post(upload.single("logo"), createOtpApp);

otpAppRouter.route("/sync-themes").get(listSyncThemes);

otpAppRouter
    .route("/:id")
    .patch(upload.single("logo"), updateOtpApp)
    .delete(deleteOtpApp);

otpAppRouter.route("/:id/template").patch(updateOtpTemplate);
otpAppRouter.route("/:id/auto-template").post(generateOtpTemplate);
otpAppRouter.route("/:id/rotate-key").post(rotateOtpApiKey);
otpAppRouter.route("/:id/logs").get(getOtpAppLogs);
otpAppRouter.route("/:id/test-send").post(testSendOtp);
otpAppRouter.route("/:id/test-verify").post(testVerifyOtp);
otpAppRouter.route("/:id/test-session").post(createTestOtpSession);
otpAppRouter.route("/:id/sync-verification").get(getAppSyncVerification);
otpAppRouter.route("/:id/sync-verification/request").post(requestAppSyncVerification);
otpAppRouter.route("/:id/sync-verification/verify-domain").post(verifyAppSyncDomain);

// Public API-Key routes (also mirrors vercel-otp): /api/v1/otp
const otpPublicRouter = Router();

otpPublicRouter.route("/send").post(
    rateLimit({
        name: "external_otp_send",
        windowMs: 60 * 1000,
        max: 30,
        key: req => String(req.headers["x-api-key"] || req.ip)
    }),
    externalSendOtp
);
otpPublicRouter.route("/verify").post(
    rateLimit({
        name: "external_otp_verify",
        windowMs: 60 * 1000,
        max: 60,
        key: req => String(req.headers["x-api-key"] || req.ip)
    }),
    externalVerifyOtp
);
otpPublicRouter.route("/check-channel").post(externalCheckChannel);

export { otpAppRouter, otpPublicRouter };
