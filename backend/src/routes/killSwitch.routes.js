import { Router } from "express";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";
import {
    getKillOptions,
    startKillSwitch,
    confirmStep1,
    resendKillOtp,
    verifyKillOtp,
    executeKillSwitch
} from "../controllers/killSwitch.controller.js";

const router = Router();

// Super Admins can proceed directly; Admins need Super Admin approval (checked in the controller).
router.use(verifyJWT, verifyAdmin);

const perUser = (name, max) =>
    rateLimit({ name, windowMs: 15 * 60 * 1000, max, key: req => String(req.user._id) });

router.route("/options").get(getKillOptions);
router.route("/start").post(perUser("kill-start", 5), startKillSwitch); // 1. password + targets
router.route("/confirm").post(perUser("kill-confirm", 10), confirmStep1); // 2. Confirm the action with "yes" before requesting an OTP.
router.route("/resend-otp").post(perUser("kill-resend", 10), resendKillOtp);
router.route("/verify-otp").post(perUser("kill-otp", 10), verifyKillOtp); // 3. Verify the OTP.
router.route("/execute").post(perUser("kill-exec", 5), executeKillSwitch); // 4. Confirm with "yes" and the kill-switch password.
// There is intentionally no cancel route.

export default router;
