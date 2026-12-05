// Run with: node --test test/phase1-otp-limiter-and-contract.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    createOtpRateLimiter,
    sanitizeLimitSettings
} from "../src/services/otpRateLimitCore.js";
import {
    buildSyncNotificationPayload,
    buildSyncOtpPayload,
    getSyncConfigStatus,
    logSyncConfigStatus
} from "../src/services/syncConfig.js";

// In-memory atomic counter mock matching MongoDB bucket behavior
const makeCounterStore = () => {
    const map = new Map();
    return async (baseKey, windowSec, nowMs) => {
        const bucket = Math.floor(nowMs / (windowSec * 1000));
        const fullKey = `${baseKey}:${bucket}`;
        const next = (map.get(fullKey) || 0) + 1;
        map.set(fullKey, next);
        const retryAfter = Math.max(
            1,
            Math.ceil(((bucket + 1) * windowSec * 1000 - nowMs) / 1000)
        );
        return { count: next, retryAfter };
    };
};

test("central OTP limiter is a no-op when OTP_CENTRAL_LIMITER_ENABLED is false", async () => {
    const limiter = createOtpRateLimiter({
        incrementWindow: makeCounterStore(),
        loadSettings: async () => ({ enabled: true, perAppPerMin: 1 }),
        env: { OTP_CENTRAL_LIMITER_ENABLED: "false" }
    });
    for (let i = 0; i < 10; i++) {
        const res = await limiter.enforce({ appId: "app1", email: "user@example.com" });
        assert.equal(res.bypassed, true);
    }
});

test("central OTP limiter enforces per-app per-minute limit with clear message and retryAfter", async () => {
    const fixedNow = 1_700_000_010_000;
    const limiter = createOtpRateLimiter({
        incrementWindow: makeCounterStore(),
        loadSettings: async () => ({
            enabled: true,
            perAppPerMin: 3,
            perAppPerHour: 50,
            globalPerHour: 100,
            globalPerDay: 400,
            alertPerHour: 30
        }),
        env: { OTP_CENTRAL_LIMITER_ENABLED: "true" },
        nowFn: () => fixedNow
    });

    await limiter.enforce({ appId: "appA", email: "alice@example.com" });
    await limiter.enforce({ appId: "appA", email: "alice@example.com" });
    await limiter.enforce({ appId: "appA", email: "alice@example.com" });

    // 4th request from appA must fail with 429 and clear retry message
    await assert.rejects(
        () => limiter.enforce({ appId: "appA", email: "alice@example.com" }),
        err => {
            assert.equal(err.statusCode, 429);
            assert.ok(err.retryAfter >= 1 && err.retryAfter <= 60);
            assert.match(err.message, /try again in \d+ seconds/i);
            return true;
        }
    );

    // Different app (appB) has its own per-app budget and is NOT blocked by appA
    const resB = await limiter.enforce({ appId: "appB", email: "alice@example.com" });
    assert.equal(resB.enforced, true);
});

test("central OTP limiter triggers admin alert once per recipient per hour at threshold and enforces global hourly cap", async () => {
    const alerts = [];
    const limiter = createOtpRateLimiter({
        incrementWindow: makeCounterStore(),
        loadSettings: async () => ({
            enabled: true,
            perAppPerMin: 30,
            perAppPerHour: 50,
            globalPerHour: 10,
            globalPerDay: 400,
            alertPerHour: 5
        }),
        onAlert: payload => alerts.push(payload),
        env: { OTP_CENTRAL_LIMITER_ENABLED: "true" },
        nowFn: () => 1_700_000_000_000
    });

    for (let i = 0; i < 10; i++) {
        await limiter.enforce({ appId: `app-${i % 3}`, email: "victim@example.com" });
    }
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].maskedRecipient, "vi***@example.com");
    assert.equal(alerts[0].hourlyCount, 5);

    // 11th request across all apps hits globalPerHour
    await assert.rejects(
        () => limiter.enforce({ appId: "app-new", email: "victim@example.com" }),
        err => err.statusCode === 429 && err.scope === "globalPerHour"
    );
});

test("sanitizeLimitSettings clamps out-of-range admin inputs safely", () => {
    const out = sanitizeLimitSettings({
        enabled: true,
        perAppPerMin: 999,
        perAppPerHour: -5,
        globalPerHour: "not-a-number",
        globalPerDay: 500,
        alertPerHour: 30
    });
    assert.equal(out.perAppPerMin, 30);
    assert.equal(out.perAppPerHour, 5);
    assert.equal(out.globalPerHour, 100);
    assert.equal(out.globalPerDay, 500);
});

test("syncConfig helper reports status and logs without leaking secret key", () => {
    const logs = [];
    const warns = [];
    const logger = { log: m => logs.push(m), warn: m => warns.push(m) };

    const secretKey = "sk_live_deadbeef_SUPER_SECRET_VALUE_12345";
    const statusSet = logSyncConfigStatus("test-svc-set", {
        env: { SYNC_API_KEY: secretKey, SYNC_API_URL: "https://sync.example.com/" },
        logger,
        once: false
    });
    assert.equal(statusSet.configured, true);
    assert.equal(statusSet.apiUrl, "https://sync.example.com");
    assert.equal(logs.length, 1);
    assert.ok(!logs[0].includes("SUPER_SECRET_VALUE"), "secret key must never be logged");
    assert.equal(getSyncConfigStatus({ SYNC_API_KEY: secretKey }).apiKey, undefined);

    logSyncConfigStatus("test-svc-missing", { env: {}, logger, once: false });
    assert.equal(warns.length, 1);
});

test("ES <-> Sync contract test: ES OTP & notification payloads are accepted by Sync validator and card builder", async () => {
    // Load Sync's validator & card builder directly if sibling repo is present
    const syncHelpersUrl = new URL("../../../sync-main/vercel-api/lib/message-helpers.js", import.meta.url);
    const { validateMessageBody, buildCardMessage } = await import(syncHelpersUrl);

    const otpPayload = buildSyncOtpPayload({
        email: "Anubhab@Example.com",
        code: "493021",
        ttlSeconds: 300,
        esAppId: "65f1a2b3c4d5e6f7a8b9c0d1",
        brand: { name: "Qurix", domain: "qurix.app", logoUrl: "https://cdn.qurix.app/logo.png" }
    });
    const validatedOtp = validateMessageBody(otpPayload);
    const card = buildCardMessage({
        sender: {
            _id: "sender1",
            name: "Email Sender",
            keyPrefix: "sk_live_a1b2c3d4",
            identityUser: { avatar: "https://cdn.es.app/es.png" }
        },
        body: validatedOtp,
        recipient: { fullName: "Anubhab Dutta" },
        env: {
            SYNC_ENABLE_PER_MESSAGE_BRAND: "true",
            SYNC_FIRST_PARTY_KEY_PREFIXES: "sk_live_a1b2c3d4",
            SYNC_TEMPLATE_FALLBACK_ENABLED: "true"
        }
    });
    assert.equal(card.kind, "otp");
    assert.equal(card.code, "493021");
    assert.equal(card.senderName, "Qurix");
    assert.equal(card.deliveredBy, "Email Sender");
    assert.equal(card.senderAvatar, "https://cdn.es.app/es.png"); // logo stripped by default

    const notifPayload = buildSyncNotificationPayload({
        email: "owner@example.com",
        title: "New message from Visitor",
        text: "Subject: Project inquiry",
        tag: "New Email"
    });
    const validatedNotif = validateMessageBody(notifPayload);
    assert.equal(validatedNotif.kind, "notification");
    assert.equal(validatedNotif.tag, "New Email");
});
