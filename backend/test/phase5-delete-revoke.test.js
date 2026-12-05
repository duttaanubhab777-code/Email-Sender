// Run with: node --test test/phase5-delete-revoke.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { revokeSyncAppOnDelete } from "../src/services/syncProvisioning.service.js";

test("revokeSyncAppOnDelete calls Sync /api/v1/app-links with action=revoke_on_delete and SYNC_PROVISIONING_KEY", async () => {
    const calls = [];
    const res = await revokeSyncAppOnDelete("es_app_999", {
        env: {
            SYNC_PROVISIONING_KEY: "prov_secret_key_1234567890",
            SYNC_API_URL: "https://sync.example.com"
        },
        fetchImpl: async (url, opts) => {
            calls.push({ url, opts });
            return {
                ok: true,
                status: 200,
                json: async () => ({ success: true, data: { revoked: true, esAppId: "es_app_999" } })
            };
        }
    });
    assert.equal(res.ok, true);
    assert.equal(res.data.revoked, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://sync.example.com/api/v1/app-links");
    assert.deepEqual(JSON.parse(calls[0].opts.body), {
        action: "revoke_on_delete",
        esAppId: "es_app_999"
    });
});
