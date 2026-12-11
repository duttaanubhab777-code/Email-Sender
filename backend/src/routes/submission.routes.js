import { Router } from "express";
import { sendEmail } from "../controllers/submission.controller.js";
import { verifyApiKey } from "../middlewares/apiKey.middleware.js";
import { rateLimit } from "../middlewares/rateLimit.middleware.js";

const router = Router();

// Frontend calls this on form open/focus — wakes up the sleeping Render server while the user fills out the form
router.get("/ping", (req, res) => {
    res.set("Cache-Control", "no-store");
    res.status(204).end();
});

router.route("/send").post(
    rateLimit({ name: "mail-send", windowMs: 60_000, max: 20 }),
    verifyApiKey,
    sendEmail
);

export default router;
