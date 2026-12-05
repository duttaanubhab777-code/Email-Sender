import React, { useEffect, useState } from "react";
import {
    getSyncVerificationStatus,
    requestSyncVerification,
    updateOtpApp,
    verifySyncAppDomain
} from "../../../services/api";
import EmailSenderBadge from "../../../components/EmailSenderBadge.jsx";
import Icon from "../../../components/Icons";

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
    const [msg, setMsgRaw] = useState("");
    const [msgTone, setMsgTone] = useState("");
    const setMsg = (text, tone = "") => {
        setMsgRaw(text);
        setMsgTone(tone);
    };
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
            setMsg(err?.message || "Could not update Sync delivery preference", "err");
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
            setMsg("Verification requested! Upload the .well-known file below to verify your domain.", "ok");
        } catch (err) {
            setMsg(err?.message || "Could not request verification", "err");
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
                    : data?.checkResult?.reason || "Token not found yet at /.well-known/sync-verify.txt",
                data?.domainVerified ? "ok" : "err"
            );
        } catch (err) {
            setMsg(err?.message || "Domain verification failed", "err");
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

    const wellKnownPath = (() => {
        try {
            return new URL(wellKnownUrl).pathname;
        } catch {
            return "/.well-known/sync-verify.txt";
        }
    })();

    return (
        <div className="svc">
            <div className="svc-head">
                <div className="svc-title">
                    <EmailSenderBadge size={18} />
                    <span>Sync Identity &amp; Verification</span>
                </div>
                <span className="svc-pill" style={{ background: meta.bg, color: meta.color }}>
                    {loading ? "Checking..." : meta.label}
                </span>
            </div>

            <p className="svc-desc">
                {status === "approved"
                    ? "Verified on Sync. When dedicated chat is enabled, OTPs arrive in your own verified chat with your logo and Sync badge. Changing name, logo, or domain triggers re-review."
                    : "Unverified apps deliver inside the Email Sender chat without custom logos. Request verification to get your own verified Sync sender."}
            </p>

            <label className={`svc-opt ${busy ? "is-disabled" : ""}`}>
                <input
                    type="checkbox"
                    checked={optIn}
                    disabled={Boolean(busy)}
                    onChange={e => handleToggleOptIn(e.target.checked)}
                />
                <span>Use dedicated Sync chat once approved (opt-in)</span>
            </label>

            {info?.reviewNote && <p className="svc-note">Note: {info.reviewNote}</p>}

            {(token || domainVerified) && (
                <div className={`svc-domain ${domainVerified ? "is-ok" : ""}`}>
                    <div className="svc-domain-head">
                        <span className="svc-domain-ico">
                            <Icon name={domainVerified ? "check" : "globe"} size={16} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                            <b>{domainVerified ? "Domain verified" : "Verify your domain"}</b>
                            <small>
                                {domainVerified
                                    ? app.domain
                                    : "Prove you own this domain with a small text file"}
                            </small>
                        </div>
                    </div>

                    {!domainVerified && (
                        <ol className="svc-steps">
                            <li className="svc-step">
                                <span className="svc-num">1</span>
                                <div className="svc-step-body">
                                    <b>Create this file on your website</b>
                                    <div className="svc-code">
                                        <code>{wellKnownPath}</code>
                                    </div>
                                </div>
                            </li>
                            <li className="svc-step">
                                <span className="svc-num">2</span>
                                <div className="svc-step-body">
                                    <b>Paste this token as the only content</b>
                                    <div className="svc-code">
                                        <code>{token}</code>
                                        <button type="button" className="btn btn-sm" onClick={copyToken}>
                                            <Icon name={copied ? "check" : "copy"} size={13} />{" "}
                                            {copied ? "Copied" : "Copy"}
                                        </button>
                                    </div>
                                </div>
                            </li>
                            <li className="svc-step">
                                <span className="svc-num">3</span>
                                <div className="svc-step-body">
                                    <b>Check that it works</b>
                                    <span>
                                        We will look for it at <code>{wellKnownUrl}</code>
                                    </span>
                                    <div className="svc-actions">
                                        <button
                                            type="button"
                                            className="btn btn-primary btn-sm"
                                            disabled={Boolean(busy)}
                                            onClick={handleVerifyDomain}
                                        >
                                            {busy === "domain" ? (
                                                <>
                                                    <span className="spin" /> Checking...
                                                </>
                                            ) : (
                                                <>
                                                    <Icon name="shieldCheck" size={14} /> Verify Domain Now
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </li>
                        </ol>
                    )}
                </div>
            )}

            {showRequestBtn && (
                <div className="svc-actions">
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={Boolean(busy)}
                        onClick={handleRequest}
                    >
                        {busy === "request" ? "Submitting..." : "Request Sync Verification"}
                    </button>
                </div>
            )}

            {msg && (
                <p className={`svc-msg ${msgTone === "ok" ? "is-ok" : msgTone === "err" ? "is-err" : ""}`}>
                    {msg}
                </p>
            )}
        </div>
    );
}
