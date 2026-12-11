// Load .env first because imported modules read process.env during initialization.
import "dotenv/config";
import mongoose from "mongoose";
import { app } from "./app.js";
import connectDB, { prepareDatabase } from "./db/index.js";
import { initKillSwitch } from "./services/killSwitch.service.js";
import { startMailQueue } from "./services/mailQueue.service.js";
import { mailProvider, mailConfigProblem } from "./services/mailer.service.js";
import { logSyncConfigStatus } from "./services/sync.service.js";
import "./models/otpRateLimit.model.js";

// Prevent an unexpected error from terminating the entire server.
process.on("unhandledRejection", reason => {
    console.error("[unhandledRejection]", reason);
});

connectDB()
    .then(async () => {
        // Ensure collections and indexes exist; no manual setup is needed after deployment or with a fresh database.
        await prepareDatabase();
        await initKillSwitch(); // Resume the countdown if the server restarts while it is in progress.

        // Render provides PORT automatically (e.g., 10000); 3000 locally
        const port = process.env.PORT || 3000;
        const server = app.listen(port, "0.0.0.0", () => {
            console.log(`server is running on port ${port}`);
        });
        startMailQueue(); // Automatically retry emails that could not be sent.

        console.log(`[mail] provider = ${mailProvider()}`);
        const problem = mailConfigProblem();
        if (problem) console.warn(`[mail] ⚠ ${problem}`);
        logSyncConfigStatus("es-backend");
        console.log(
            `[otp-limiter] central limiter = ${String(process.env.OTP_CENTRAL_LIMITER_ENABLED || "false").toLowerCase() === "true" ? "ON" : "OFF"}`
        );
        if (!process.env.CRON_SECRET) console.warn("[cron] CRON_SECRET not set — /api/v1/system/cron is disabled");

        // Render sends SIGTERM during a new deployment; finish active requests and shut down gracefully.
        const shutdown = signal => {
            console.log(`[${signal}] shutting down…`);
            server.close(() => mongoose.connection.close().finally(() => process.exit(0)));
            setTimeout(() => process.exit(0), 10_000).unref();
        };
        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));
    })
    .catch(error => {
        console.log("MONGO db connection failed!!!", error);
        process.exit(1);
    });

export { app };
