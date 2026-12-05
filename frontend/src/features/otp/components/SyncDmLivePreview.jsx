import React, { useMemo, useState } from "react";
import EmailSenderBadge from "../../../components/EmailSenderBadge.jsx";
import logoMark from "../../../assets/logo-mark.png";
import { SYNC_DM_DEFAULT_THEME_ID } from "../../../lib/themeCatalogue.js";

const SYNC_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';


// OTP Studio-র লাইভ Sync DM কার্ড প্রিভিউ + Sync DM কাস্টমাইজার (Sync চ্যাটের OtpCard-এর সাথে হুবহু মিল)
export default function SyncDmLivePreview({
    app,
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

    // Sync DM নিজস্ব Sync থিম ব্যবহার করে (Gmail/Email থিম অনুসরণ করে না)।
    // থিমের ডেটা শুধু vercel-themes ক্যাটালগ থেকে আসে; আসার আগে skeleton দেখানো হয় (ভুল রঙ ফ্ল্যাশ করে না)।
    const catalogue = useMemo(
        () => syncThemes.filter(t => t?.id && t.palette && t.status !== "deleted"),
        [syncThemes]
    );

    const customThemeId = String(syncDm?.theme || "").trim().toLowerCase();
    const effectiveThemeId = customThemeId || SYNC_DM_DEFAULT_THEME_ID;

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
    const layout = matched.layoutVariant || "standard";

    const isBrutal = layout === "brutal";
    const isNotebook = layout === "notebook";
    const isTicket = layout === "ticket";
    const isTerminal = layout === "terminal";
    const isEditorial = layout === "editorial";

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

    const defaultThemeLabel =
        dropdownThemes.find(t => t.value === SYNC_DM_DEFAULT_THEME_ID)?.label || "Classic";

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
            {/* Sync চ্যাট বাবল ফ্রেম */}
            <div
                style={{
                    maxWidth: "360px",
                    width: "100%",
                    margin: "0 auto",
                    borderRadius: isBrutal ? "8px" : "16px",
                    overflow: "hidden",
                    background: pal.cardBg,
                    color: pal.cardText,
                    border: `${isBrutal ? "2.5px" : "1.5px"} solid ${pal.borderColor}`,
                    boxShadow: isBrutal
                        ? `4px 4px 0 0 ${pal.borderColor}`
                        : "0 8px 24px rgba(0,0,0,0.28)",
                    fontFamily: isTerminal
                        ? "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
                        : SYNC_FONT
                }}
            >
                {/* হিরো হেডার */}
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        padding: "10px 12px",
                        background: `linear-gradient(135deg, ${pal.headerBg}, ${pal.headerBg2 || pal.headerBg})`,
                        color: pal.headerText,
                        borderBottom: isBrutal
                            ? `2.5px solid ${pal.borderColor}`
                            : "1px solid rgba(0,0,0,0.12)"
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                        <img
                            src={avatarSrc}
                            alt={company}
                            style={{
                                width: "26px",
                                height: "26px",
                                borderRadius: "50%",
                                objectFit: "cover",
                                flexShrink: 0,
                                background: "rgba(255,255,255,0.15)"
                            }}
                        />
                        <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.2 }}>
                            <span
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    fontWeight: 700,
                                    fontSize: "13px"
                                }}
                            >
                                <span>{company}</span>
                                <EmailSenderBadge size={14} />
                            </span>
                            {!isApproved && (
                                <span style={{ fontSize: "10.5px", opacity: 0.8 }}>
                                    via Email Sender
                                </span>
                            )}
                        </div>
                    </div>
                    <span
                        style={{
                            padding: "3px 8px",
                            borderRadius: "999px",
                            fontSize: "10.5px",
                            fontWeight: 800,
                            background: "rgba(0,0,0,0.26)",
                            color: pal.headerText,
                            border: "1px solid rgba(255,255,255,0.25)"
                        }}
                    >
                        OTP
                    </span>
                </div>

                {/* কার্ড বডি */}
                <div
                    style={{
                        padding: "12px",
                        paddingLeft: isNotebook ? "14px" : "12px",
                        borderLeft: isNotebook ? "3px solid #fca5a5" : "none",
                        display: "flex",
                        flexDirection: "column",
                        gap: "9px"
                    }}
                >
                    {effectiveKicker && (
                        <span
                            style={{
                                alignSelf: "flex-start",
                                padding: "3px 8px",
                                borderRadius: "4px",
                                fontSize: "10px",
                                fontWeight: 800,
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                background: pal.accentColor,
                                color: pal.accentText
                            }}
                        >
                            {effectiveKicker}
                        </span>
                    )}

                    <h4
                        style={{
                            margin: 0,
                            fontSize: "16px",
                            fontWeight: 800,
                            lineHeight: 1.25,
                            textTransform: isBrutal ? "uppercase" : "none",
                            fontFamily:
                                isNotebook || isEditorial
                                    ? 'Georgia, "Times New Roman", serif'
                                    : SYNC_FONT,
                            color: pal.cardText
                        }}
                    >
                        {resolvedHeadline}
                    </h4>

                    <p
                        style={{
                            margin: 0,
                            fontSize: "12.5px",
                            lineHeight: 1.45,
                            color: pal.mutedText
                        }}
                    >
                        {resolvedIntro}
                    </p>

                    {/* কোড বক্স */}
                    <div
                        style={{
                            padding: "10px 12px",
                            borderRadius: isBrutal ? "4px" : "10px",
                            background: pal.codeBoxBg,
                            border: `${isNotebook ? "4px" : isBrutal || isTicket ? "2px" : "1.5px"} ${isTicket ? "dashed" : isEditorial ? "double" : "solid"} ${pal.codeBoxBorder}`,
                            boxShadow: isBrutal
                                ? `3px 3px 0 0 ${pal.codeBoxBorder}`
                                : isNotebook
                                  ? "inset 0 0 14px rgba(0,0,0,0.35)"
                                  : "none",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px"
                        }}
                    >
                        <div
                            style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                letterSpacing: "0.12em",
                                textTransform: "uppercase",
                                color: pal.codeText,
                                opacity: 0.82
                            }}
                        >
                            {codeLabelDefault}
                        </div>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "8px"
                            }}
                        >
                            <code
                                style={{
                                    fontSize: "21px",
                                    fontWeight: 800,
                                    letterSpacing: "0.16em",
                                    color: pal.codeText
                                }}
                            >
                                {sampleOtp}
                            </code>
                            <span
                                style={{
                                    padding: "5px 10px",
                                    borderRadius: "7px",
                                    fontSize: "11.5px",
                                    fontWeight: 700,
                                    background: isNotebook ? "#fef9c3" : pal.accentColor,
                                    color: isNotebook ? "#14532d" : pal.accentText
                                }}
                            >
                                Copy
                            </span>
                        </div>
                    </div>

                    <div style={{ fontSize: "11.5px", color: pal.mutedText }}>
                        Expires in {expiryMinutes}:00 · single use
                    </div>

                    {showCta && resolvedCta && (
                        <div
                            style={{
                                alignSelf: "flex-start",
                                padding: "8px 13px",
                                borderRadius: isBrutal ? "2px" : "8px",
                                fontSize: "11.5px",
                                fontWeight: 800,
                                letterSpacing: "0.04em",
                                textTransform: "uppercase",
                                background: pal.accentColor,
                                color: pal.accentText,
                                boxShadow: isBrutal ? `3px 3px 0 0 ${pal.headerBg}` : "none"
                            }}
                        >
                            {resolvedCta} ↗
                        </div>
                    )}

                    <div
                        style={{
                            padding: "8px 10px",
                            borderRadius: isBrutal ? "4px" : "8px",
                            background: pal.noticeBg,
                            border: `${isBrutal ? "2px" : "1px"} solid ${pal.noticeBorder}`,
                            color: pal.noticeText,
                            fontSize: "11.5px",
                            lineHeight: 1.35
                        }}
                    >
                        <p style={{ margin: 0 }}>
                            <b>Security notice:</b> Never share this code with anyone. No company
                            will ask you to forward it.
                        </p>
                        {effectiveFooter && (
                            <p style={{ margin: "4px 0 0", opacity: 0.9 }}>{effectiveFooter}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Sync DM কাস্টমাইজেশন অপশন */}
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
                                    Sync DM theme
                                </label>
                                <select
                                    className="input"
                                    value={customThemeId}
                                    onChange={e =>
                                        onChangeSyncDm({ ...syncDm, theme: e.target.value })
                                    }
                                >
                                    <option value="">
                                        Sync default ({defaultThemeLabel})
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
                                        Reset to Sync defaults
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
