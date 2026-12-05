// Run with: node --test test/phase3-sync-themes-cache.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { createSyncThemesCache } from "../src/services/syncThemes.service.js";
import { buildSyncNotificationPayload, buildSyncOtpPayload } from "../src/services/syncConfig.js";
import { buildSyncOtpCardContent } from "../src/services/otpTemplate.service.js";

test("SyncThemesCache caches catalogue, sends If-None-Match ETag, handles 304, and falls back when Sync is offline", async () => {
    let calls = 0;
    let lastHeaders = null;
    let now = 1_700_000_000_000;

    const mockFetch = async (url, opts) => {
        calls++;
        lastHeaders = opts.headers;
        if (calls === 1) {
            return {
                ok: true,
                status: 200,
                headers: new Map([["etag", 'W/"themes-abc123"']]),
                json: async () => ({
                    success: true,
                    data: {
                        defaultThemeId: "modern",
                        etag: 'W/"themes-abc123"',
                        themes: [{ id: "aurora", version: 2, status: "active", label: "Aurora AI", accentColor: "#8b5cf6", icon: "globe", layoutVariant: "neon" }]
                    }
                })
            };
        }
        if (calls === 2) {
            return { ok: false, status: 304, headers: new Map() };
        }
        throw new Error("network down");
    };

    const cache = createSyncThemesCache({
        fetchImpl: mockFetch,
        getSyncUrl: () => "https://sync.example.com",
        ttlMs: 60_000,
        nowFn: () => now
    });

    // 1st call -> fetches from Sync
    const r1 = await cache.getCatalogue();
    assert.equal(r1.source, "sync");
    assert.equal(r1.cacheHit, false);
    assert.equal(r1.themes[0].version, 2);

    // Within TTL -> served from memory without calling fetch
    const r2 = await cache.getCatalogue();
    assert.equal(r2.cacheHit, true);
    assert.equal(calls, 1);

    // After TTL -> sends If-None-Match and handles 304 Not Modified
    now += 120_000;
    const r3 = await cache.getCatalogue();
    assert.equal(calls, 2);
    assert.equal(lastHeaders["If-None-Match"], 'W/"themes-abc123"');
    assert.equal(r3.notModified, true);

    // Fresh cache instance when Sync is offline -> graceful local fallback
    const offlineCache = createSyncThemesCache({
        fetchImpl: async () => {
            throw new Error("ECONNREFUSED");
        },
        getSyncUrl: () => "https://sync.example.com"
    });
    const r4 = await offlineCache.getCatalogue();
    assert.equal(r4.source, "fallback");
    assert.ok(r4.themes.length >= 20);
});

test("ES <-> Sync Phase 3 contract: ES themeId payload resolves and pins theme on Sync card", async () => {
    const syncHelpersUrl = new URL("../../../sync-main/vercel-api/lib/message-helpers.js", import.meta.url);
    const { validateMessageBody, buildCardMessage } = await import(syncHelpersUrl);

    const payload = buildSyncOtpPayload({
        email: "user@example.com",
        code: "774411",
        ttlSeconds: 300,
        esAppId: "app_123",
        themeId: "aurora",
        brand: { name: "Beyonder Ai" }
    });
    assert.equal(payload.themeId, "aurora");

    const validated = validateMessageBody(payload);
    const card = buildCardMessage({
        sender: { _id: "s1", name: "Email Sender", keyPrefix: "sk_live_63f160a5", isFirstParty: true },
        body: validated,
        recipient: { fullName: "Anubhab" },
        env: {
            SYNC_ENABLE_PER_MESSAGE_BRAND: "true",
            SYNC_PHASE3_THEMES_ENABLED: "true"
        }
    });
    assert.equal(card.theme.id, "aurora");
    assert.equal(card.theme.version, 2);
    assert.equal(card.theme.palette.headerBg, '#7c3aed');
    assert.equal(card.theme.accentColor, "#8b5cf6");
});

test("ES <-> Sync universal theme contract: Contact Form & future notification payloads resolve classic/brutal themes on Sync BusinessCard", async () => {
    const syncHelpersUrl = new URL("../../../sync-main/vercel-api/lib/message-helpers.js", import.meta.url);
    const { validateMessageBody, buildCardMessage } = await import(syncHelpersUrl);

    const leadPayload = buildSyncNotificationPayload({
        email: "owner@example.com",
        title: "New email from Visitor",
        text: "Subject: Project inquiry",
        tag: "New Email",
        themeId: "brutal"
    });
    assert.equal(leadPayload.themeId, "brutal");

    const validated = validateMessageBody(leadPayload);
    const card = buildCardMessage({
        sender: { _id: "s1", name: "Email Sender", keyPrefix: "sk_live_63f160a5", isFirstParty: true },
        body: validated,
        recipient: { fullName: "Anubhab" },
        env: { SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(card.kind, "business");
    assert.equal(card.theme.id, "brutal");
    assert.equal(card.theme.palette.headerBg, "#c026d3");
    assert.equal(card.theme.palette.codeBoxBg, "#fde047");

    // Also verify "classic" Email Sender default lead theme exists in Sync registry
    const classicPayload = buildSyncNotificationPayload({
        email: "owner@example.com",
        title: "New email",
        text: "Subject: Hello",
        tag: "New Email",
        themeId: "classic"
    });
    const classicCard = buildCardMessage({
        sender: { _id: "s1", name: "Email Sender", keyPrefix: "sk_live_63f160a5", isFirstParty: true },
        body: validateMessageBody(classicPayload),
        recipient: { fullName: "Anubhab" },
        env: { SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(classicCard.theme.id, "classic");
    assert.equal(classicCard.theme.palette.headerBg, "#2563eb");
});

test("ES <-> Sync full template content + CTA button contract (safe HTTPS only, first-party only)", async () => {
    const syncHelpersUrl = new URL("../../../sync-main/vercel-api/lib/message-helpers.js", import.meta.url);
    const { validateMessageBody, buildCardMessage } = await import(syncHelpersUrl);

    const app = {
        companyName: "Beyonder Ai",
        description: "Chatting ai bot",
        domain: "beyonder.app",
        websiteUrl: "https://beyonder.app",
        template: {
            theme: "brutal",
            headline: "Welcome to {{companyName}}",
            bodyText: "Thanks for joining {{companyName}} — Chatting ai bot. Enter the one-time code below.",
            ctaLabel: "Visit {{companyName}}"
        }
    };

    const { cardContent, cta } = buildSyncOtpCardContent({ app, purpose: "register", expiryMinutes: 10 });
    assert.equal(cardContent.headline, "Welcome to Beyonder Ai");
    assert.match(cardContent.intro, /Chatting ai bot/);
    assert.equal(cta.label, "Visit Beyonder Ai");
    assert.equal(cta.url, "https://beyonder.app");

    const payload = buildSyncOtpPayload({
        email: "user@example.com",
        code: "953919",
        ttlSeconds: 600,
        themeId: "brutal",
        brand: { name: "Beyonder Ai" },
        cardContent,
        cta
    });
    const card = buildCardMessage({
        sender: { _id: "s1", name: "Email Sender", keyPrefix: "sk_live_63f160a5", isFirstParty: true },
        body: validateMessageBody(payload),
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(card.cardContent.headline, "Welcome to Beyonder Ai");
    assert.equal(card.cta.label, "Visit Beyonder Ai");
    assert.equal(card.cta.url, "https://beyonder.app/");

    // Unsafe javascript: CTA or third-party caller must be stripped
    const badCard = buildCardMessage({
        sender: { _id: "s1", name: "Email Sender", keyPrefix: "sk_live_63f160a5", isFirstParty: true },
        body: validateMessageBody({ ...payload, cta: { label: "Click", url: "javascript:alert(1)" } }),
        recipient: { fullName: "Anubhab" },
        env: { SYNC_ENABLE_PER_MESSAGE_BRAND: "true", SYNC_PHASE3_THEMES_ENABLED: "true" }
    });
    assert.equal(badCard.cta, undefined);
});
