import { Router } from "express";
import {
    createApiKey,
    getUserApiKeys,
    deleteApiKey,
    updateApiKeyTheme
} from "../controllers/apiKey.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();

// Apply verifyJWT once to the entire router because every API key operation requires an authenticated user.
// This avoids repeating the middleware on each route below.
router.use(verifyJWT);

// Define routes.
router.route("/create").post(createApiKey);
router.route("/all").get(getUserApiKeys);
router.route("/:keyId/theme").patch(updateApiKeyTheme);
router.route("/delete/:keyId").delete(deleteApiKey); // URL থেকে ID নেওয়ার জন্য :keyId দেওয়া হলো

export default router;