import React, { useMemo, useState } from "react";
import Icon from "../../../components/Icons";
import "../../../styles/sync-dm-card.css";
import EmailSenderBadge from "../../../components/EmailSenderBadge.jsx";
import logoMark from "../../../assets/logo-mark.png";
import { SYNC_DM_DEFAULT_THEME_ID } from "../../../lib/themeCatalogue.js";

// theme.fonts টোকেন → ফন্ট-স্ট্যাক (Email HTML টেমপ্লেট ও Sync কার্ডে একই স্ট্যাক)
const FONT_STACKS = {
    sans: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', Times, serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Courier New', monospace"
};



// OTP Studio-র লাইভ Sync DM কার্ড প্রিভিউ + Sync DM কাস্টমাইজার (Sync চ্যাটের OtpCard-এর সাথে হুবহু মিল)
export default function SyncDmLivePreview({
    app,
    themeId,
    syncThemes = [],
    sampleOtp = "482910",
    expiryMinutes = 10,
    headline = "",
    bodyText = "",
    ctaLabel = "",
    kickerDefault = "NEW ACCOUNT",
    codeLabelDefault = "EMAIL VERIFICATION CODE",
    footerDefault = "Didn't create an account? You can safely ignore this message.",
    syncDm = {},
    onChangeSyncDm
}) {
    const [showCustomize, setShowCustomize] = useState(false);

    // By default, Sync DMs use the exact colors, design, and fonts of the selected Gmail/Email theme.
    // Theme data comes only from the vercel-themes catalogue; a skeleton is shown while it loads to prevent incorrect color flashes.
    const catalogue = useMemo(
        () => syncThemes.filter(t => t?.id && t.palette && t.status !== "deleted"),
        [syncThemes]
    );

    const customThemeId = String(syncDm?.theme || "").trim().toLowerCase();
    const emailThemeId = String(themeId || "").trim().toLowerCase();
    const effectiveThemeId = customThemeId || emailThemeId || SYNC_DM_DEFAULT_THEME_ID;

    const matched =
        catalogue.find(t => t.id === effectiveThemeId) ||
        catalogue.find(t => t.id === SYNC_DM_DEFAULT_THEME_ID) ||
        catalogue[0] ||
        null;

    if (!matched) {
        return (
            <div style={{ padding: "8px 4px" }} aria-busy="true" aria-live="polite">
                <div
                    style={{
                        maxWidth: "360px",
                        height: "300px",
                        margin: "0 auto",
                        borderRadius: "16px",
                        border: "1.5px solid var(--line)",
                        background: "var(--panel-2)",
                        display: "grid",
                        placeItems: "center",
                        fontSize: "12.5px",
                        fontWeight: 600,
                        color: "var(--muted)"
                    }}
                >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                        <span className="spin" /> Loading Sync theme…
                    </span>
                </div>
            </div>
        );
    }

    const pal = matched.palette;
    const themeStyle = {
        "--t-card-bg": pal.cardBg,
        "--t-card-text": pal.cardText,
        "--t-muted-text": pal.mutedText,
        "--t-header-bg": pal.headerBg,
        "--t-header-bg2": pal.headerBg2 || pal.headerBg,
        "--t-header-text": pal.headerText,
        "--t-code-bg": pal.codeBoxBg,
        "--t-code-border": pal.codeBoxBorder,
        "--t-code-text": pal.codeText,
        "--t-accent": pal.accentColor,
        "--t-accent-text": pal.accentText,
        "--t-notice-bg": pal.noticeBg,
        "--t-notice-border": pal.noticeBorder,
        "--t-notice-text": pal.noticeText,
        "--t-border": pal.borderColor || pal.accentColor,
        "--card-accent": pal.accentColor,
        ...(matched.fonts
            ? {
                  "--t-font-body": FONT_STACKS[matched.fonts.body] || FONT_STACKS.sans,
                  "--t-font-head": FONT_STACKS[matched.fonts.head] || FONT_STACKS.sans,
                  "--t-font-code": FONT_STACKS[matched.fonts.code] || FONT_STACKS.sans
              }
            : {})
    };
    const layout = matched.layoutVariant || "standard";

    const company = app?.companyName || "Your App";
    const interpolate = str =>
        String(str || "")
            .replace(/\{\{\s*companyName\s*\}\}/g, company)
            .replace(/\{\{\s*expiry\s*\}\}/g, `${expiryMinutes} minutes`);

    const effectiveKicker = String(syncDm?.kicker || "").trim() || kickerDefault;
    const effectiveFooter = String(syncDm?.footerNote || "").trim() || footerDefault;
    const showCta = syncDm?.showCta !== false;

    const rawHeadline = String(syncDm?.headline || "").trim() || headline;
    const resolvedHeadline = interpolate(rawHeadline).trim() || `Welcome to ${company}`;

    const rawIntro = String(syncDm?.intro || "").trim() || bodyText;
    const resolvedIntro =
        interpolate(rawIntro).trim() ||
        `Enter the one-time code below to verify your email for ${company}.`;

    const resolvedCta = interpolate(ctaLabel).trim();

    const isApproved =
        app?.syncIdentity?.verification === "approved" && app?.syncIdentity?.syncDeliveryEnabled;
    const avatarSrc = isApproved && app?.logoUrl ? app.logoUrl : logoMark;

    const dropdownThemes = catalogue
        .filter(t => t.id && t.status !== "deleted")
        .map(t => ({ value: t.id, label: t.label || t.id }));

    const emailThemeLabel =
        dropdownThemes.find(t => t.value === (emailThemeId || SYNC_DM_DEFAULT_THEME_ID))?.label ||
        emailThemeId ||
        "Classic";

    const hasCustomOverrides = Boolean(
        customThemeId ||
            String(syncDm?.kicker || "").trim() ||
            String(syncDm?.headline || "").trim() ||
            String(syncDm?.intro || "").trim() ||
            String(syncDm?.footerNote || "").trim() ||
            syncDm?.showCta === false
    );

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "8px 4px" }}>
            {/* Exact markup and CSS of the Sync chat OtpCard (styles/sync-dm-card.css). */}
            <div className="sdm" style={{ display: "flex", justifyContent: "center" }}>
                <div
                    className={`sync-bizmsg-card is-otp has-theme has-page-theme${matched.fonts ? " has-fonts" : ""}${layout ? ` is-layout-${layout}` : ""}`}
                    style={themeStyle}
                    data-theme-id={matched.id}
                >
                    <div className="sync-bizmsg-head">
                        <div className="sync-bizmsg-brand">
                            <div className="sync-avatar-wrap" style={{ width: 24, height: 24, minWidth: 24 }}>
                                <img src={avatarSrc} alt={company} className="sync-avatar-img" />
                            </div>
                            <div className="sync-bizmsg-brand-text">
                                <span className="sync-bizmsg-name">
                                    {company}
                                    <EmailSenderBadge size={14} />
                                </span>
                                {!isApproved && <span className="sync-bizmsg-via">via Email Sender</span>}
                            </div>
                        </div>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", flexShrink: 0 }}>
                            <span
                                title="Disappears automatically after 24 hours"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "3px",
                                    padding: "3px 7px",
                                    borderRadius: "999px",
                                    fontSize: "10px",
                                    fontWeight: 800,
                                    background: "rgba(0,0,0,0.22)",
                                    color: "var(--t-header-text, #ffffff)",
                                    border: "1px dashed rgba(255,255,255,0.38)"
                                }}
                            >
                                <Icon name="clock" size={10} />
                                24h
                            </span>
                            <span className="sync-bizmsg-tag is-otp">
                                <Icon name="shieldCheck" size={11} />
                                OTP
                            </span>
                        </div>
                    </div>

                    <div className="sync-otpcard-page-body">
                        {effectiveKicker && <span className="sync-card-kicker-pill">{effectiveKicker}</span>}
                        <h4 className="sync-card-headline">{resolvedHeadline}</h4>
                        <p className="sync-card-intro">{resolvedIntro}</p>

                        <div className="sync-card-code-box">
                            <div className="sync-otpcard-kicker">{codeLabelDefault}</div>
                            <div className="sync-otpcard-code-row">
                                <code className="sync-otpcard-code">{sampleOtp}</code>
                                <button type="button" className="sync-otpcard-copy">
                                    <Icon name="copy" size={14} />
                                    <span>Copy</span>
                                </button>
                            </div>
                        </div>

                        <div className="sync-otpcard-meta">
                            <Icon name="clock" size={12} />
                            <span>Expires in {expiryMinutes}:00 · auto-clears in 24h</span>
                        </div>

                        {showCta && resolvedCta && (
                            <span className="sync-card-cta-btn">
                                <span>{resolvedCta}</span>
                                <Icon name="external" size={13} />
                            </span>
                        )}

                        <div className="sync-otpcard-warn">
                            <p>
                                <b>Security notice:</b> Never share this code with anyone. No company
                                will ask you to forward it.
                            </p>
                            {effectiveFooter && <p style={{ marginTop: 5, opacity: 0.9 }}>{effectiveFooter}</p>}
                        </div>
                    </div>
                </div>
            </div>

            {/* Sync DM customization options. */}
            {typeof onChangeSyncDm === "function" && (
                <div style={{ maxWidth: "360px", width: "100%", margin: "0 auto" }}>
                    <button
                        type="button"
                        className="btn btn-sm"
                        style={{ width: "100%" }}
                        onClick={() => setShowCustomize(v => !v)}
                    >
                        {showCustomize
                            ? "Hide Sync DM customization"
                            : hasCustomOverrides
                              ? "Customize Sync DM card (customized)"
                              : "Customize Sync DM card"}
                    </button>

                    {showCustomize && (
                        <div
                            style={{
                                marginTop: "8px",
                                padding: "12px",
                                borderRadius: "12px",
                                border: "1px solid rgba(99,102,241,0.28)",
                                display: "flex",
                                flexDirection: "column",
                                gap: "8px"
                            }}
                        >
                            <div className="field" style={{ margin: 0 }}>
                                <label className="label" style={{ fontSize: "11.5px" }}>
                                    Sync DM theme (defaults to Email theme)
                                </label>
                                <select
                                    className="input"
                                    value={customThemeId}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, theme: e.target.value })
                                    }
                                >
                                    <option value="">
                                        Same as Email theme ({emailThemeLabel})
                                    </option>
                                    {dropdownThemes.map(t => (
                                        <option key={t.value} value={t.value}>
                                            {t.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="field" style={{ margin: 0 }}>
                                <label className="label" style={{ fontSize: "11.5px" }}>
                                    Sync badge kicker (optional)
                                </label>
                                <input
                                    className="input"
                                    maxLength={40}
                                    placeholder={kickerDefault}
                                    value={syncDm?.kicker || ""}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, kicker: e.target.value })
                                    }
                                />
                            </div>

                            <div className="field" style={{ margin: 0 }}>
                                <label className="label" style={{ fontSize: "11.5px" }}>
                                    Sync headline (optional — blank uses Email headline)
                                </label>
                                <input
                                    className="input"
                                    maxLength={100}
                                    placeholder={interpolate(headline) || `Welcome to ${company}`}
                                    value={syncDm?.headline || ""}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, headline: e.target.value })
                                    }
                                />
                            </div>

                            <div className="field" style={{ margin: 0 }}>
                                <label className="label" style={{ fontSize: "11.5px" }}>
                                    Sync message intro (optional — blank uses Email body)
                                </label>
                                <textarea
                                    className="input"
                                    rows={2}
                                    maxLength={500}
                                    placeholder={
                                        interpolate(bodyText) ||
                                        `Enter the one-time code below for ${company}.`
                                    }
                                    value={syncDm?.intro || ""}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, intro: e.target.value })
                                    }
                                />
                            </div>

                            <div className="field" style={{ margin: 0 }}>
                                <label className="label" style={{ fontSize: "11.5px" }}>
                                    Sync footer note (optional)
                                </label>
                                <input
                                    className="input"
                                    maxLength={220}
                                    placeholder={footerDefault}
                                    value={syncDm?.footerNote || ""}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, footerNote: e.target.value })
                                    }
                                />
                            </div>

                            <label
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "8px",
                                    fontSize: "12px",
                                    cursor: "pointer"
                                }}
                            >
                                <input
                                    type="checkbox"
                                    checked={syncDm?.showCta !== false}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, showCta: e.target.checked })
                                    }
                                />
                                <span>Show CTA button in Sync DM</span>
                            </label>

                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "8px",
                                    marginTop: "2px"
                                }}
                            >
                                <small style={{ fontSize: "11px", opacity: 0.75 }}>
                                    Click <b>Save</b> below to apply.
                                </small>
                                {hasCustomOverrides && (
                                    <button
                                        type="button"
                                        className="btn btn-sm"
                                        style={{ fontSize: "11px", padding: "3px 8px" }}
                                        onClick={() =>
                                            onChangeSyncDm({
                                                theme: "",
                                                kicker: "",
                                                headline: "",
                                                intro: "",
                                                footerNote: "",
                                                showCta: true
                                            })
                                        }
                                    >
                                        Reset to Email defaults
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
