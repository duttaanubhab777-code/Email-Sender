import React, { useEffect, useState } from "react";
import {
    getSyncVerificationStatus,
    requestSyncVerification,
    updateOtpApp,
    verifySyncAppDomain
} from "../../../services/api";
import EmailSenderBadge from "../../../components/EmailSenderBadge.jsx";

const STATUS_META = {
    auto_approved: { label: "Auto Mode (via Email Sender)", bg: "rgba(99,102,241,0.12)", color: "#4f46e5" },
    pending: { label: "Pending Sync Review", bg: "rgba(245,158,11,0.14)", color: "#b45309" },
    approved: { label: "Verified on Sync", bg: "rgba(16,185,129,0.14)", color: "#047857" },
    rejected: { label: "Rejected — Fix & Retry", bg: "rgba(239,68,68,0.14)", color: "#b91c1c" },
    revoked: { label: "Revoked by Admin", bg: "rgba(239,68,68,0.14)", color: "#b91c1c" }
};

// OTP Studio-তে Sync ভেরিফিকেশন রিকোয়েস্ট, অপ্ট-ইন Dedicated Chat টগল ও .well-known ডোমেইন ভেরিফিকেশন কার্ড
export default function SyncVerificationCard({ app }) {
    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState("");
    const [msg, setMsg] = useState("");
    const [copied, setCopied] = useState(false);
    const [optIn, setOptIn] = useState(Boolean(app?.syncIdentity?.syncDeliveryEnabled));

    useEffect(() => {
        if (!app?._id) return;
        let alive = true;
        setOptIn(Boolean(app?.syncIdentity?.syncDeliveryEnabled));
        setLoading(true);
        getSyncVerificationStatus(app._id)
            .then(data => {
                if (alive && data) {
                    setInfo(data);
                    if (data.syncDeliveryEnabled !== undefined) {
                        setOptIn(Boolean(data.syncDeliveryEnabled));
                    }
                }
            })
            .catch(() => {})
            .finally(() => {
                if (alive) setLoading(false);
            });
        return () => {
            alive = false;
        };
    }, [app?._id]);

    if (!app?._id) return null;

    const status = info?.verification || app.syncIdentity?.verification || "auto_approved";
    const meta = STATUS_META[status] || STATUS_META.auto_approved;
    const token = info?.domainVerifyToken || app.syncIdentity?.domainVerifyToken || "";
    const domainVerified = Boolean(info?.domainVerified ?? app.syncIdentity?.domainVerified);
    const wellKnownUrl =
        info?.wellKnownUrl ||
        (app.domain ? `https://${app.domain}/.well-known/sync-verify.txt` : "");

    // ফিক্স: linked না থাকলে বা টোকেন না থাকলে (even in pending mode) সবসময় Request বাটন দেখাবে
    const showRequestBtn =
        !info?.linked || !token || ["auto_approved", "rejected"].includes(status);

    const handleToggleOptIn = async nextVal => {
        setBusy("toggle");
        setMsg("");
        try {
            await updateOtpApp(app._id, { syncDeliveryEnabled: nextVal });
            setOptIn(nextVal);
            setMsg(
                nextVal
                    ? "Dedicated Sync chat enabled (activates once verified by Sync admin)."
                    : "Dedicated Sync chat disabled. Messages will arrive in the Email Sender chat."
            );
        } catch (err) {
            setMsg(err?.message || "Could not update Sync delivery preference");
        } finally {
            setBusy("");
        }
    };

    const handleRequest = async () => {
        setBusy("request");
        setMsg("");
        try {
            const data = await requestSyncVerification(app._id);
            setInfo({ ...data, linked: true });
            setOptIn(true);
            setMsg("Verification requested! Upload the .well-known file below to verify your domain.");
        } catch (err) {
            setMsg(err?.message || "Could not request verification");
        } finally {
            setBusy("");
        }
    };

    const handleVerifyDomain = async () => {
        setBusy("domain");
        setMsg("");
        try {
            const data = await verifySyncAppDomain(app._id, "well_known");
            setInfo({ ...data, linked: true });
            setMsg(
                data?.domainVerified
                    ? "Domain verified! Your app is ready in Sync's admin approval queue."
                    : data?.checkResult?.reason || "Token not found yet at /.well-known/sync-verify.txt"
            );
        } catch (err) {
            setMsg(err?.message || "Domain verification failed");
        } finally {
            setBusy("");
        }
    };

    const copyToken = async () => {
        if (!token) return;
        try {
            await navigator.clipboard.writeText(token);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore
        }
    };

    return (
        <div
            style={{
                marginTop: "14px",
                padding: "14px",
                borderRadius: "14px",
                border: "1px solid rgba(99, 102, 241, 0.25)",
                background: "rgba(99, 102, 241, 0.04)",
                display: "flex",
                flexDirection: "column",
                gap: "10px"
            }}
        >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "7px", fontWeight: 700, fontSize: "13.5px" }}>
                    <EmailSenderBadge size={16} />
                    <span>Sync Identity &amp; Verification</span>
                </div>
                <span
                    style={{
                        padding: "3px 9px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: 700,
                        background: meta.bg,
                        color: meta.color
                    }}
                >
                    {loading ? "Checking..." : meta.label}
                </span>
            </div>

            <p style={{ margin: 0, fontSize: "12px", opacity: 0.82, lineHeight: 1.45 }}>
                {status === "approved"
                    ? "Verified on Sync. When dedicated chat is enabled, OTPs arrive in your own verified chat with your logo and Sync badge. Changing name, logo, or domain triggers re-review."
                    : "Unverified apps deliver inside the Email Sender chat without custom logos. Request verification to get your own verified Sync sender."}
            </p>

            <label
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: busy ? "not-allowed" : "pointer"
                }}
            >
                <input
                    type="checkbox"
                    checked={optIn}
                    disabled={Boolean(busy)}
                    onChange={e => handleToggleOptIn(e.target.checked)}
                />
                <span>Use dedicated Sync chat once approved (opt-in)</span>
            </label>

            {info?.reviewNote && (
                <p style={{ margin: 0, fontSize: "11.5px", color: "#b45309" }}>
                    Note: {info.reviewNote}
                </p>
            )}

            {token && !domainVerified && (
                <div
                    style={{
                        padding: "10px",
                        borderRadius: "10px",
                        border: "1px dashed rgba(99,102,241,0.4)",
                        fontSize: "12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px"
                    }}
                >
                    <div>
                        <b>Domain verification (.well-known):</b> Put this line in{" "}
                        <code style={{ wordBreak: "break-all" }}>{wellKnownUrl}</code>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <code style={{ padding: "4px 8px", borderRadius: "6px", background: "rgba(0,0,0,0.08)", fontSize: "11.5px" }}>
                            {token}
                        </code>
                        <button type="button" className="btn btn-sm" onClick={copyToken}>
                            {copied ? "Copied" : "Copy token"}
                        </button>
                    </div>
                </div>
            )}

            {domainVerified && (
                <div style={{ fontSize: "12px", fontWeight: 600, color: "#047857" }}>
                    Domain verified ({app.domain})
                </div>
            )}

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {showRequestBtn && (
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={Boolean(busy)}
                        onClick={handleRequest}
                    >
                        {busy === "request" ? "Submitting..." : "Request Sync Verification"}
                    </button>
                )}
                {token && !domainVerified && (
                    <button
                        type="button"
                        className="btn btn-sm"
                        disabled={Boolean(busy)}
                        onClick={handleVerifyDomain}
                    >
                        {busy === "domain" ? "Checking..." : "Verify Domain Now"}
                    </button>
                )}
            </div>

            {msg && (
                <p style={{ margin: 0, fontSize: "12px", fontWeight: 500 }}>{msg}</p>
            )}
        </div>
    );
}
