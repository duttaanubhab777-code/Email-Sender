import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ApiError } from "./utils/ApiError.js";
import { killGate } from "./middlewares/killGate.middleware.js";
import { getClientIp } from "./utils/clientIp.js";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Serves the built frontend (npm run build) from this server when available, so separate hosting is not required.
const FRONTEND_DIST = path.resolve(__dirname, "../../frontend/dist");
const HAS_FRONTEND = fs.existsSync(path.join(FRONTEND_DIST, "index.html"));

// When running behind a proxy (Render, Railway, etc.), set TRUST_PROXY=1 in .env to obtain the correct client IP.
if (process.env.TRUST_PROXY) {
    const v = process.env.TRUST_PROXY;
    app.set(
        "trust proxy",
        /^\d+$/.test(v) ? Number(v) : v === "true" ? true : v
    );
}

// Resolve the visitor's actual IP first so req.ip is accurate throughout login history, registration,
// rate limiting, and form submissions. Otherwise, Render may report the same internal (10.x) IP for everyone.
app.use((req, res, next) => {
    Object.defineProperty(req, "ip", {
        value: getClientIp(req),
        configurable: true,
        enumerable: true,
        writable: true
    });
    next();
});

const appCors = cors({ origin: process.env.CORS_ORIGIN, credentials: true });
const mailCors = cors({ origin: "*" }); // Mail routes authenticated with an API key only.

app.use((req, res, next) =>
    req.path.startsWith("/api/v1/mail") || req.path.startsWith("/api/v1/otp/")
        ? mailCors(req, res, next)
        : appCors(req, res, next)
);

// Stop the entire site here when the kill switch is active. This runs after CORS so the frontend can receive the 503 response.
app.use(killGate);

app.use(express.json({ limit: "320kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

app.use(express.static("public"));
app.use(cookieParser());

//routes import

import userRouter from "./routes/user.routes.js";
import apiKeyRouter from "./routes/apiKey.routes.js";
import submissionRouter from "./routes/submission.routes.js";
import adminRouter from "./routes/admin.routes.js";
import approvalRouter from "./routes/approval.routes.js";
import killSwitchRouter from "./routes/killSwitch.routes.js";
import systemRouter from "./routes/system.routes.js";
import notificationRouter from "./routes/notification.routes.js";
import { docsPageRouter, docsApiRouter } from "./routes/docs.routes.js";
import { otpAppRouter, otpPublicRouter } from "./routes/otpApp.routes.js";
// routes declaration

app.use("/api/v1/users", userRouter);
app.use("/api/v1/apiKeys", apiKeyRouter);
app.use("/api/v1/mail", submissionRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/approvals", approvalRouter);
app.use("/api/v1/notifications", notificationRouter);
app.use("/api/v1/kill-switch", killSwitchRouter);
app.use("/api/v1/system", systemRouter);
app.use("/api/v1/docs", docsApiRouter);
app.use("/api/v1/otp-apps", otpAppRouter);
app.use("/api/v1/otp", otpPublicRouter);

// Serve the book generated from the README before the React router; otherwise, the catch-all route would intercept it.
app.use("/docs", docsPageRouter);

// ---- frontend (React) served from the same server ----
if (HAS_FRONTEND) {
    app.use(
        express.static(FRONTEND_DIST, {
            index: false,
            setHeaders: (res, file) => {
                if (file.includes(`${path.sep}assets${path.sep}`)) {
                    res.setHeader(
                        "Cache-Control",
                        "public, max-age=31536000, immutable"
                    );
                } else {
                    // Avoid caching sw.js, the manifest, and icons so updates are available after a new deployment.
                    res.setHeader("Cache-Control", "no-cache");
                }
            }
        })
    );
    // Forward all GET requests except /api to the React router, allowing routes such as /login and /users/dashboard to work on refresh.
    app.get(/^\/(?!api\/).*/, (req, res) => {
        res.set("Cache-Control", "no-cache");
        res.sendFile(path.join(FRONTEND_DIST, "index.html"));
    });
}

// 404
app.use((req, res) =>
    res
        .status(404)
        .json({ statusCode: 404, success: false, message: "Route not found" })
);

// Return all errors as JSON.
app.use((err, req, res, next) => {
    let status = err.statusCode || err.status || 500;
    if (err.name === "MulterError") status = 400;

    if (status >= 500) console.error(err);

    const retryAfter = err.errors?.[0]?.retryAfter;
    if (retryAfter) res.set("Retry-After", String(retryAfter));

    const message =
        status >= 500 && !(err instanceof ApiError)
            ? "Internal Server Error"
            : err.message;

    res.status(status).json({
        statusCode: status,
        success: false,
        message,
        errors: err.errors || []
    });
});

export { app };
