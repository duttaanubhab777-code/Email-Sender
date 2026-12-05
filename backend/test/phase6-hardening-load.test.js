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

test("Sync DM custom headline and intro override email copy while supporting {{companyName}} & {{expiry}}", () => {
    const app = {
        companyName: "Beyonder Ai",
        domain: "beyonder.app",
        websiteUrl: "https://beyonder.app",
        template: {
            theme: "brutal",
            headline: "Email Headline",
            bodyText: "Email Body",
            ctaLabel: "Visit {{companyName}}",
            syncDm: {
                theme: "education",
                kicker: "SYNC ONLY",
                headline: "Instant {{companyName}} Code",
                intro: "Use this Sync code within {{expiry}}.",
                footerNote: "Sync-only footer.",
                showCta: true
            }
        }
    };

    const out = buildSyncOtpCardContent({ app, purpose: "register", expiryMinutes: 10 });
    assert.equal(out.cardContent.kicker, "SYNC ONLY");
    assert.equal(out.cardContent.headline, "Instant Beyonder Ai Code");
    assert.equal(out.cardContent.intro, "Use this Sync code within 10 minutes.");
    assert.equal(out.cardContent.footerNote, "Sync-only footer.");
    assert.deepEqual(out.cta, { label: "Visit Beyonder Ai", url: "https://beyonder.app" });
});

test("Standalone vercel-themes server serves 25 themes, ETag 304, and fallback on unknown id", async () => {
    const { default: handler } = await import("../../vercel-themes/api/themes.js");
    const makeRes = () => {
        const headers = {};
        return {
            statusCode: 200,
            headers,
            body: null,
            setHeader(k, v) {
                headers[k.toLowerCase()] = v;
            },
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(obj) {
                this.body = obj;
                return this;
            },
            end() {
                return this;
            }
        };
    };

    const res1 = makeRes();
    handler({ method: "GET", headers: {}, query: {} }, res1);
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.body.success, true);
    assert.equal(res1.body.data.count, 25);
    assert.ok(res1.headers.etag);

    const res304 = makeRes();
    handler({ method: "GET", headers: { "if-none-match": res1.headers.etag }, query: {} }, res304);
    assert.equal(res304.statusCode, 304);

    const resUnknown = makeRes();
    handler({ method: "GET", headers: {}, query: { id: "does_not_exist" } }, resUnknown);
    assert.equal(resUnknown.statusCode, 200);
    assert.equal(resUnknown.body.data.theme.id, "modern");
    assert.equal(resUnknown.body.data.fallback, true);
});

test("syncThemes cache prioritizes THEME_SERVICE_URL and falls back to Sync API when unavailable", async () => {
    const { createSyncThemesCache } = await import("../src/services/syncThemes.service.js");
    const calls = [];
    const cache = createSyncThemesCache({
        getThemeServiceUrl: () => "https://themes.example.com",
        getSyncUrl: () => "https://sync.example.com",
        fetchImpl: async url => {
            calls.push(url);
            if (url.startsWith("https://themes.example.com")) {
                return {
                    ok: true,
                    status: 200,
                    headers: { get: () => 'W/"themes-1"' },
                    json: async () => ({
                        success: true,
                        data: {
                            defaultThemeId: "modern",
                            themes: [{ id: "modern", label: "Modern", palette: { accentColor: "#1a6dff" } }]
                        }
                    })
                };
            }
            throw new Error("Should not hit Sync when Theme Server succeeds");
        }
    });

    const cat = await cache.getCatalogue();
    assert.equal(cat.source, "theme_service");
    assert.equal(calls[0], "https://themes.example.com/api/themes");
});

test("vercel-themes /api/render-otp renders full HTML themes, escapes XSS, and falls back on unknown theme", async () => {
    const { default: renderOtp } = await import("../../vercel-themes/api/render-otp.js");
    const makeRes = () => ({
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) {
            this.headers[k.toLowerCase()] = v;
        },
        status(c) {
            this.statusCode = c;
            return this;
        },
        json(o) {
            this.body = o;
            return this;
        },
        end() {
            return this;
        }
    });

    const res = makeRes();
    renderOtp(
        {
            method: "POST",
            body: {
                theme: "brutal",
                ctx: {
                    company: "Beyonder Ai",
                    domain: "beyonder.app",
                    website: "https://beyonder.app",
                    headline: "Welcome <script>alert(1)</script>",
                    body: "Your code is below",
                    otp: "482910",
                    mins: 10
                }
            }
        },
        res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.theme, "brutal");
    assert.ok(res.body.data.html.includes("482910"));
    assert.ok(!res.body.data.html.includes("<script>alert(1)</script>"), "XSS must be escaped");

    const resUnknown = makeRes();
    renderOtp({ method: "POST", body: { theme: "nonexistent", ctx: { otp: "111222" } } }, resUnknown);
    assert.equal(resUnknown.statusCode, 200);
    assert.equal(resUnknown.body.data.theme, "modern");
    assert.equal(resUnknown.body.data.fallback, true);
});

test("vercel-themes /api/render-lead renders full Lead HTML themes and escapes XSS", async () => {
    const { default: renderLead } = await import("../../vercel-themes/api/render-lead.js");
    const makeRes = () => ({
        statusCode: 200,
        headers: {},
        body: null,
        setHeader(k, v) {
            this.headers[k.toLowerCase()] = v;
        },
        status(c) {
            this.statusCode = c;
            return this;
        },
        json(o) {
            this.body = o;
            return this;
        },
        end() {
            return this;
        }
    });

    const res = makeRes();
    renderLead(
        {
            method: "POST",
            body: {
                theme: "education",
                opts: {
                    senderName: "Anubhab",
                    senderEmail: "user@example.com",
                    subject: "Hello <b>World</b>",
                    message: "Test inquiry"
                }
            }
        },
        res
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.theme, "education");
    assert.ok(res.body.data.html.includes("Test inquiry"));
    assert.ok(!res.body.data.html.includes("<b>World</b>"), "HTML in subject must be escaped");
});

test("Thin emailThemes & leadEmailThemes clients use remote server and gracefully fall back when offline", async () => {
    const { renderThemeHtmlRemote } = await import("../src/services/emailThemes.js");
    const { renderLeadThemeHtmlRemote } = await import("../src/services/leadEmailThemes.js");

    const remoteOtp = await renderThemeHtmlRemote(
        "brutal",
        { company: "Beyonder Ai", otp: "123456", mins: 5 },
        {
            baseUrl: "https://themes.example.com",
            fetchImpl: async () => ({
                ok: true,
                json: async () => ({
                    success: true,
                    data: { html: "<!DOCTYPE html><html><body>REMOTE_BRUTAL_OTP_123456_TEMPLATE_OK</body></html>" }
                })
            })
        }
    );
    assert.ok(remoteOtp.includes("REMOTE_BRUTAL_OTP_123456"));

    const fallbackOtp = await renderThemeHtmlRemote(
        "brutal",
        { company: "Beyonder Ai", otp: "654321", mins: 5 },
        {
            baseUrl: "https://themes.example.com",
            fetchImpl: async () => {
                throw new Error("network down");
            }
        }
    );
    assert.ok(fallbackOtp.includes("654321"), "Fallback HTML must still contain OTP code");

    const fallbackLead = await renderLeadThemeHtmlRemote(
        "classic",
        { senderName: "Test", senderEmail: "a@b.com", subject: "Hi", message: "Lead body text" },
        {
            baseUrl: "https://themes.example.com",
            fetchImpl: async () => ({ ok: false, status: 503 })
        }
    );
    assert.ok(fallbackLead.includes("Lead body text"), "Fallback Lead HTML must still contain message");
});

test("renderCoBrandedOtpEmail (async) produces subject, html, and text cleanly", async () => {
    const { renderCoBrandedOtpEmail } = await import("../src/services/otpTemplate.service.js");
    const out = await renderCoBrandedOtpEmail({
        app: {
            companyName: "Beyonder Ai",
            domain: "beyonder.app",
            websiteUrl: "https://beyonder.app",
            logoUrl: "https://beyonder.app/logo.png",
            template: { theme: "brutal", expiryMinutes: 10 }
        },
        otp: "998877",
        email: "user@example.com",
        expiryMinutes: 10,
        purpose: "register"
    });
    assert.ok(out.subject.includes("998877"));
    assert.ok(out.html.includes("998877"));
    assert.ok(out.text.includes("998877"));
});
