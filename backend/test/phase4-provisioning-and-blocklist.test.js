// Run with: node --test test/phase4-provisioning-and-blocklist.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
    getSyncAppLinkStatus,
    isProvisioningConfigured,
    isReservedAppName,
    requestSyncAppVerification,
    triggerSyncDomainVerify
} from "../src/services/syncProvisioning.service.js";

test("isReservedAppName blocks banks, big brands, Sync, and Email Sender even in auto mode", () => {
    for (const bad of ["Sync", "Email Sender", "SBI", "HDFC", "Google", "WhatsApp", "RBI"]) {
        assert.equal(isReservedAppName(bad), true, `${bad} should be blocked`);
    }
    assert.equal(isReservedAppName("Qurix"), false);
    assert.equal(isReservedAppName("Beyonder Ai"), false);
});

test("provisioning client uses separate SYNC_PROVISIONING_KEY and sends correct action payloads", async () => {
    assert.equal(isProvisioningConfigured({ SYNC_PROVISIONING_KEY: "short" }), false);
    const validEnv = {
        SYNC_PROVISIONING_KEY: "prov_secret_key_1234567890",
        SYNC_API_URL: "https://sync.example.com"
    };
    assert.equal(isProvisioningConfigured(validEnv), true);

    const calls = [];
    const mockFetch = async (url, opts) => {
        calls.push({ url, opts });
        return {
            ok: true,
            status: 200,
            json: async () => ({
                success: true,
                data: { esAppId: "app_1", verification: "pending", domainVerifyToken: "sync-verify=abc" }
            })
        };
    };

    const reqRes = await requestSyncAppVerification(
        {
            app: {
                _id: "app_1",
                user: "user_1",
                companyName: "Qurix",
                domain: "qurix.app",
                logoUrl: "https://cdn.qurix.app/logo.png",
                websiteUrl: "https://qurix.app"
            },
            ownerEmail: "owner@qurix.app"
        },
        { env: validEnv, fetchImpl: mockFetch }
    );
    assert.equal(reqRes.ok, true);
    assert.equal(reqRes.data.verification, "pending");
    assert.equal(calls[0].opts.headers.Authorization, "Bearer prov_secret_key_1234567890");
    assert.equal(JSON.parse(calls[0].opts.body).action, "request_verification");

    const domRes = await triggerSyncDomainVerify(
        { esAppId: "app_1", method: "well_known" },
        { env: validEnv, fetchImpl: mockFetch }
    );
    assert.equal(domRes.ok, true);
    assert.equal(JSON.parse(calls[1].opts.body).action, "verify_domain");

    const statusRes = await getSyncAppLinkStatus("app_1", { env: validEnv, fetchImpl: mockFetch });
    assert.equal(statusRes.ok, true);
    assert.match(calls[2].url, /\/api\/v1\/app-links\?esAppId=app_1$/);
});
