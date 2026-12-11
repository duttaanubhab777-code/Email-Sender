import { Router } from "express";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";
import { sendBroadcast, listBroadcasts } from "../controllers/broadcast.controller.js";
import {
    getAdminStats,
    getAdminAnalytics,
    getEmailSendAnalytics,
    getAdminUsers,
    toggleBlockUser,
    deleteUser,
    makeAdmin,
    createAdmin,
    removeAdmin,
    getUserDirectory,
    getLoginHistory,
    getAllEmails,
    getOtpRateLimits,
    updateOtpRateLimits
} from "../controllers/admin.controller.js";

const router = Router();

router.use(verifyJWT, verifyAdmin);

// ---- Basic controls: both Admin and Super Admin directly ----
router.route("/stats").get(getAdminStats);
router.route("/analytics").get(getAdminAnalytics);
router.route("/email-analytics").get(getEmailSendAnalytics);
router.route("/users").get(getAdminUsers);
router.route("/directory").get(getUserDirectory); // All users' emails + API keys
router.route("/login-history").get(getLoginHistory); // All users' logins (IP + timestamp)
router.route("/emails").get(getAllEmails); // All users' emails (with IP)
router.route("/otp-limits").get(getOtpRateLimits).put(updateOtpRateLimits);
// Send important notices (phone push + bell + 5-second popup) — both Admin and Super Admin directly
router
    .route("/broadcast")
    .get(listBroadcasts)
    .post(
        rateLimit({
            name: "broadcast",
            windowMs: 60 * 60 * 1000,
            max: 20,
            key: req => String(req.user?._id)
        }),
        sendBroadcast
    );
router.route("/users/:id/block").patch(toggleBlockUser); // Regular user.
router.route("/users/:id").delete(deleteUser); // Regular user

// ---- Additional actions: Super Admins can act directly; Admins need Super Admin approval. ----
// Blocking or deleting another Admin is also restricted and checked inside the controller.
router.route("/create-admin").post(createAdmin);
router.route("/make-admin").put(makeAdmin);
router.route("/remove-admin").put(removeAdmin);

export default router;
