// Run with: node --test test/phase6-hardening-load.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { createOtpRateLimiter } from "../src/services/otpRateLimitCore.js";
import { buildSyncOtpCardContent } from "../src/services/otpTemplate.service.js";

test("Load & abuse drill: burst OTP attack triggers 429 with Retry-After and exactly one admin alert per hour", async () => {
    const map = new Map();
    const incrementWindow = async (baseKey, windowSec, nowMs) => {
        const bucket = Math.floor(nowMs / (windowSec * 1000));
        const key = `${baseKey}:${bucket}`;
        const next = (map.get(key) || 0) + 1;
        map.set(key, next);
        return { count: next, retryAfter: 45 };
    };

    const alerts = [];
    const limiter = createOtpRateLimiter({
        incrementWindow,
        loadSettings: async () => ({
            enabled: true,
            perAppPerMin: 5,
            perAppPerHour: 50,
            globalPerHour: 100,
            globalPerDay: 400,
            alertPerHour: 30
        }),
        onAlert: a => alerts.push(a),
        env: { OTP_CENTRAL_LIMITER_ENABLED: "true" },
        nowFn: () => 1_700_000_000_000
    });

    let allowed = 0;
    let blocked = 0;
    // Simulate 15 apps each firing 6 rapid OTPs at one target (90 total attempts)
    for (let app = 0; app < 15; app++) {
        for (let i = 0; i < 6; i++) {
            try {
                await limiter.enforce({ appId: `app_${app}`, email: "target@example.com" });
                allowed++;
            } catch (err) {
                assert.equal(err.statusCode, 429);
                assert.ok(err.retryAfter >= 1);
                blocked++;
            }
        }
    }

    assert.equal(allowed, 75); // 15 apps * 5/min
    assert.equal(blocked, 15); // 1 blocked per app
    assert.equal(alerts.length, 1, "Admin alert must fire exactly once at 30/hour threshold");
    assert.ok(alerts[0].hourlyCount >= 30);
});

test("Sync DM customization overrides (kicker, footerNote, showCta=false) are honoured by buildSyncOtpCardContent", () => {
    const app = {
        companyName: "Beyonder Ai",
        domain: "beyonder.app",
        websiteUrl: "https://beyonder.app",
        template: {
            theme: "brutal",
            headline: "Welcome to {{companyName}}",
            bodyText: "Enter the code below.",
            ctaLabel: "Visit {{companyName}}",
            syncDm: {
                kicker: "VIP LOGIN",
                footerNote: "Custom Sync security footer.",
                showCta: false
            }
        }
    };

    const out = buildSyncOtpCardContent({ app, purpose: "register", expiryMinutes: 10 });
    assert.equal(out.cardContent.kicker, "VIP LOGIN");
    assert.equal(out.cardContent.footerNote, "Custom Sync security footer.");
    assert.equal(out.cta, undefined, "showCta=false must omit CTA button from Sync payload");
});
