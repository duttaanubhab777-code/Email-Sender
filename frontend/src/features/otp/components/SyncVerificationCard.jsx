import React, { useEffect, useMemo, useState } from "react";
import {
    getSyncVerificationStatus,
    updateOtpApp,
    verifySyncAppDomain
} from "../../../services/api";
import Icon from "../../../components/Icons";
import OtpSheetModal from "./OtpSheetModal";
import syncLogo from "../../../assets/sync-logo.png";
import { LangBrandIcon } from "./OtpBrandIcons";
import { highlight } from "../../../lib/highlight";
import {
    LANG_TO_STACK,
    VERIFY_STACK_GROUPS,
    buildVerifyStacks,
    getVerifyStack
} from "../../../lib/domainVerifySnippets";

const STACK_KEY = "es_verify_stack";
const readStack = () => {
    try {
        return localStorage.getItem(STACK_KEY) || "";
    } catch {
        return "";
    }
};
const writeStack = id => {
    try {
        localStorage.setItem(STACK_KEY, id);
    } catch {
        // ignore
    }
};

const STATUS_META = {
    auto_approved: { label: "Auto Mode (via Email Sender)", bg: "rgba(99,102,241,0.12)", color: "#4f46e5" },
    pending: { label: "Pending Sync Review", bg: "rgba(245,158,11,0.14)", color: "#b45309" },
    approved: { label: "Verified on Sync", bg: "rgba(16,185,129,0.14)", color: "#047857" },
    rejected: { label: "Rejected — Fix & Retry", bg: "rgba(239,68,68,0.14)", color: "#b91c1c" },
    revoked: { label: "Revoked by Admin", bg: "rgba(239,68,68,0.14)", color: "#b91c1c" }
};

// Sync verification request, opt-in Dedicated Chat toggle, and .well-known domain verification card in OTP Studio
export default function SyncVerificationCard({ app, defaultLang, onUpdated }) {
    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState("");
    const [msg, setMsgRaw] = useState("");
    const [msgTone, setMsgTone] = useState("");
    const setMsg = (text, tone = "") => {
        setMsgRaw(text);
        setMsgTone(tone);
    };
    const [copiedWhat, setCopiedWhat] = useState("");
    const [stackOpen, setStackOpen] = useState(false);
    const [stackQuery, setStackQuery] = useState("");
    const [stackId, setStackId] = useState(() => readStack() || LANG_TO_STACK[defaultLang] || "node");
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

    useEffect(() => {
        if (app?.syncIdentity?.syncDeliveryEnabled !== undefined) {
            setOptIn(Boolean(app.syncIdentity.syncDeliveryEnabled));
        }
    }, [app?.syncIdentity?.syncDeliveryEnabled]);

    const verifyToken = info?.domainVerifyToken || app?.syncIdentity?.domainVerifyToken || "";
    const stackData = useMemo(
        () => buildVerifyStacks({ token: verifyToken, domain: app?.domain }),
        [verifyToken, app?.domain]
    );
    const stack = getVerifyStack(stackData.stacks, stackId);
    const groupedStacks = useMemo(() => {
        const q = stackQuery.trim().toLowerCase();
        return VERIFY_STACK_GROUPS.map(g => ({
            ...g,
            items: g.items
                .map(id => ({ id, st: stackData.stacks[id] }))
                .filter(x => x.st)
                .filter(x => !q || `${x.st.label} ${x.st.file} ${g.label}`.toLowerCase().includes(q))
        })).filter(g => g.items.length > 0);
    }, [stackData, stackQuery]);
    const stackHtml = useMemo(() => highlight(stack.code, stack.lang), [stack]);

    if (!app?._id) return null;

    const status = info?.verification || app.syncIdentity?.verification || "auto_approved";
    const meta = STATUS_META[status] || STATUS_META.auto_approved;
    const token = info?.domainVerifyToken || app.syncIdentity?.domainVerifyToken || "";
    const domainVerified = Boolean(info?.domainVerified ?? app.syncIdentity?.domainVerified);
    const wellKnownUrl =
        info?.wellKnownUrl ||
        (app.domain ? `https://${app.domain}/.well-known/sync-verify.txt` : "");

    // Toggle button itself handles Sync request, pause, and resume after domain verification
    const isRevoked = status === "revoked";
    const toggleDisabled = Boolean(busy) || !domainVerified || isRevoked;

    const handleToggleOptIn = async nextVal => {
        if (!domainVerified || isRevoked) return;
        const prevVal = optIn;
        const prevStatus = status;
        setOptIn(nextVal);
        setBusy("toggle");
        setMsg("");
        try {
            const fresh = await updateOtpApp(app._id, { syncDeliveryEnabled: nextVal });
            const nextStatus = fresh?.syncIdentity?.verification || prevStatus;
            setInfo(prev => ({
                ...(prev || {}),
                linked: true,
                domainVerified: Boolean(fresh?.syncIdentity?.domainVerified ?? domainVerified),
                verification: nextStatus,
                syncDeliveryEnabled: nextVal
            }));
            if (fresh && typeof onUpdated === "function") {
                onUpdated(fresh);
            }
            if (nextVal) {
                if (nextStatus === "approved") {
                    setMsg("Dedicated Sync chat enabled! OTPs will now arrive directly in your verified Sync chat.", "ok");
                } else if (prevStatus === "pending") {
                    setMsg("Dedicated Sync chat enabled. Your verification request is already pending Sync admin review (no duplicate request sent).", "ok");
                } else {
                    setMsg("Sync verification requested! Once Sync admin approves, OTPs will automatically arrive in your own verified chat.", "ok");
                }
            } else {
                setMsg("Dedicated Sync chat disabled. OTPs will arrive in the Email Sender chat until you turn this back on.", "ok");
            }
        } catch (err) {
            setOptIn(prevVal);
            setMsg(err?.message || "Could not update Sync delivery preference", "err");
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
                    ? (["pending", "approved"].includes(data?.verification)
                        ? "Domain verified! Your app is ready in Sync's admin approval queue."
                        : "Domain verified! Turn ON the toggle above to send your Sync verification request.")
                    : data?.checkResult?.reason || "Token not found yet at /.well-known/sync-verify.txt",
                data?.domainVerified ? "ok" : "err"
            );
        } catch (err) {
            setMsg(err?.message || "Domain verification failed", "err");
        } finally {
            setBusy("");
        }
    };

    const copyText = async (text, what) => {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            try {
                const ta = document.createElement("textarea");
                ta.value = text;
                ta.style.position = "fixed";
                ta.style.opacity = "0";
                document.body.appendChild(ta);
                ta.select();
                document.execCommand("copy");
                document.body.removeChild(ta);
            } catch {
                return;
            }
        }
        setCopiedWhat(what);
        setTimeout(() => setCopiedWhat(w => (w === what ? "" : w)), 1800);
    };

    const pickStack = id => {
        setStackId(id);
        writeStack(id);
    };

    const wellKnownPath = (() => {
        try {
            return new URL(wellKnownUrl).pathname;
        } catch {
            return "/.well-known/sync-verify.txt";
        }
    })();

    const isApproved = status === "approved";
    const checkUrl = wellKnownUrl || `https://${app.domain || "yourdomain.com"}${wellKnownPath}`;

    return (
        <div className="svc">
            <div className="svc-head">
                <div className="svc-title">
                    <img className="svc-logo" src={syncLogo} alt="" width={28} height={28} draggable={false} />
                    <span>Sync Identity &amp; Verification</span>
                </div>
                <span className="svc-pill" style={{ background: meta.bg, color: meta.color }}>
                    {isApproved && !loading && <Icon name="verified" size={14} />}
                    {loading ? "Checking..." : meta.label}
                </span>
            </div>

            <p className="svc-desc">
                {isApproved
                    ? "Verified on Sync. When dedicated chat is enabled, OTPs arrive in your own verified chat with your logo and Sync badge. Changing name, logo, or domain triggers re-review."
                    : "Unverified apps deliver inside the Email Sender chat without custom logos. Request verification to get your own verified Sync sender."}
            </p>

            <label
                className={`svc-opt ${toggleDisabled ? "is-disabled" : ""}`}
                title={!domainVerified ? "Verify your domain first to unlock this toggle" : ""}
            >
                <input
                    type="checkbox"
                    checked={domainVerified && !isRevoked && optIn}
                    disabled={toggleDisabled}
                    onChange={e => handleToggleOptIn(e.target.checked)}
                />
                <span>
                    {isApproved
                        ? "Deliver OTPs in your dedicated Sync chat"
                        : "Use dedicated Sync chat (requests Sync approval)"}
                    {!domainVerified && (
                        <small style={{ display: "block", fontWeight: 500, opacity: 0.78, marginTop: 2 }}>
                            Verify your domain below to enable this toggle
                        </small>
                    )}
                    {domainVerified && status === "pending" && (
                        <small style={{ display: "block", fontWeight: 500, opacity: 0.78, marginTop: 2 }}>
                            {optIn
                                ? "Request sent — waiting for Sync admin approval"
                                : "Paused — messages arrive in Email Sender chat (request stays in review)"}
                        </small>
                    )}
                    {domainVerified && (status === "auto_approved" || status === "rejected") && (
                        <small style={{ display: "block", fontWeight: 500, opacity: 0.78, marginTop: 2 }}>
                            Turn ON to send a verification request to Sync admin
                        </small>
                    )}
                </span>
            </label>

            {info?.reviewNote && <p className="svc-note">Note: {info.reviewNote}</p>}

            {domainVerified && (
                <div className="svc-vok">
                    <span className="svc-vok-seal">
                        <Icon name="verified" size={44} />
                    </span>
                    <div className="svc-vok-text">
                        <b>Domain verified</b>
                        <span className="svc-vok-domain">{app.domain}</span>
                        <small>
                            {isApproved
                                ? "Ownership confirmed and verified on Sync."
                                : status === "pending"
                                  ? "Ownership confirmed. Your app is in Sync's admin approval queue."
                                  : "Ownership confirmed! Turn ON the toggle above to request Sync approval."}
                        </small>
                    </div>
                </div>
            )}

            {token && !domainVerified && (
                <div className="svc-vd">
                    <div className="svc-vd-head">
                        <span className="svc-vd-ico">
                            <Icon name="globe" size={20} />
                        </span>
                        <div className="svc-vd-headtext">
                            <b>Verify your domain</b>
                            <small>
                                Prove <span className="mono">{app.domain || "your domain"}</span> is yours.
                                Takes about 2 minutes, no extra file needed for most websites.
                            </small>
                        </div>
                    </div>

                    <ol className="svc-flow">
                        {/* STEP 1 — Select stack */}
                        <li className="svc-st">
                            <span className="svc-st-num">1</span>
                            <div className="svc-st-body">
                                <b className="svc-st-title">What is your website built with?</b>
                                <span className="svc-st-sub">
                                    Tap the menu and pick one. The right code appears below, already filled with your token.
                                </span>
                                <button
                                    type="button"
                                    className="pop-trigger block otp-lang-trigger otp-tap-target svc-stack-trigger"
                                    onClick={() => {
                                        setStackQuery("");
                                        setStackOpen(true);
                                    }}
                                    aria-haspopup="listbox"
                                    aria-expanded={stackOpen}
                                >
                                    <span className="otp-lang-svg-wrap" aria-hidden="true">
                                        {stack.icon === "globe" ? (
                                            <Icon name="globe" size={20} />
                                        ) : (
                                            <LangBrandIcon id={stack.icon} size={20} />
                                        )}
                                    </span>
                                    <span className="pop-trigger-text">
                                        <span className="pop-trigger-label">{stack.label}</span>
                                        <small className="mono">{stack.file}</small>
                                    </span>
                                    <Icon name="chevronDown" size={16} className="pop-chev" />
                                </button>

                                <OtpSheetModal
                                    open={stackOpen}
                                    onClose={() => setStackOpen(false)}
                                    title="Choose your website's language"
                                    subtitle="We will show the exact code for it"
                                    icon="code"
                                    tone="brand"
                                >
                                    <div className="pop-search otp-host-search">
                                        <Icon name="search" size={16} />
                                        <input
                                            data-autofocus="true"
                                            value={stackQuery}
                                            onChange={e => setStackQuery(e.target.value)}
                                            placeholder="Search Node, Flask, PHP, WordPress..."
                                            aria-label="Search languages"
                                        />
                                        {stackQuery && (
                                            <button
                                                type="button"
                                                className="btn-icon"
                                                onClick={() => setStackQuery("")}
                                                aria-label="Clear search"
                                            >
                                                <Icon name="x" size={14} />
                                            </button>
                                        )}
                                    </div>
                                    <div className="otp-lang-groups" role="listbox" aria-label="Languages">
                                        {groupedStacks.length === 0 && (
                                            <p className="pop-none">No match for &ldquo;{stackQuery}&rdquo;.</p>
                                        )}
                                        {groupedStacks.map(g => (
                                            <div key={g.id} className="otp-lang-group">
                                                <div className="otp-lang-group-title">{g.label}</div>
                                                <div className="otp-lang-group-items">
                                                    {g.items.map(({ id, st }) => {
                                                        const on = id === stackId;
                                                        return (
                                                            <button
                                                                key={id}
                                                                type="button"
                                                                role="option"
                                                                aria-selected={on}
                                                                className={`pop-opt ${on ? "on" : ""}`}
                                                                onClick={() => {
                                                                    pickStack(id);
                                                                    setStackOpen(false);
                                                                }}
                                                            >
                                                                <span className="otp-lang-opt-svg" aria-hidden="true">
                                                                    {st.icon === "globe" ? (
                                                                        <Icon name="globe" size={22} />
                                                                    ) : (
                                                                        <LangBrandIcon id={st.icon} size={22} />
                                                                    )}
                                                                </span>
                                                                <span className="pop-opt-text">
                                                                    <b>{st.label}</b>
                                                                    <small className="mono">{st.file}</small>
                                                                </span>
                                                                <span className="pop-tick" aria-hidden="true">
                                                                    {on && <Icon name="check" size={15} strokeWidth={3} />}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </OtpSheetModal>
                            </div>
                        </li>

                        {/* STEP 2 — Copy code */}
                        <li className="svc-st">
                            <span className="svc-st-num">2</span>
                            <div className="svc-st-body">
                                <b className="svc-st-title">
                                    {stack.isFile ? "Create this file and paste the text" : "Copy this code and paste it in your project"}
                                </b>
                                <div className="svc-where">
                                    <span className="svc-where-ico">
                                        <Icon name="info" size={14} />
                                    </span>
                                    <div>
                                        <span className="svc-where-label">Where to paste</span>
                                        <span className="svc-where-file mono">{stack.file}</span>
                                        <p>{stack.where}</p>
                                    </div>
                                </div>

                                <div className="code svc-codebox">
                                    <div className="svc-codebar">
                                        <span className="svc-codebar-name">
                                            {stack.icon === "globe" ? (
                                                <Icon name="globe" size={14} />
                                            ) : (
                                                <LangBrandIcon id={stack.icon} size={14} />
                                            )}
                                            {stack.label}
                                        </span>
                                        <button
                                            type="button"
                                            className={`svc-copy ${copiedWhat === "code" ? "is-done" : ""}`}
                                            onClick={() => copyText(stack.code, "code")}
                                        >
                                            <Icon name={copiedWhat === "code" ? "check" : "copy"} size={13} strokeWidth={copiedWhat === "code" ? 3 : 2} />
                                            {copiedWhat === "code" ? "Copied!" : stack.isFile ? "Copy text" : "Copy code"}
                                        </button>
                                    </div>
                                    <pre className="code-pre svc-pre" data-lang={stack.lang}>
                                        <code dangerouslySetInnerHTML={{ __html: stackHtml }} />
                                    </pre>
                                </div>

                                <div className="svc-token-row">
                                    <span>Just need your token?</span>
                                    <code>{token}</code>
                                    <button
                                        type="button"
                                        className="svc-copy svc-copy-ghost"
                                        onClick={() => copyText(token, "token")}
                                    >
                                        <Icon name={copiedWhat === "token" ? "check" : "copy"} size={12} strokeWidth={copiedWhat === "token" ? 3 : 2} />
                                        {copiedWhat === "token" ? "Copied!" : "Copy"}
                                    </button>
                                </div>
                            </div>
                        </li>

                        {/* STEP 3 — Deploy & verify */}
                        <li className="svc-st">
                            <span className="svc-st-num">3</span>
                            <div className="svc-st-body">
                                <b className="svc-st-title">Save, restart or redeploy, then check</b>
                                <span className="svc-st-sub">
                                    Open this link in a new tab. You should see only your token as plain text, nothing else.
                                </span>
                                <div className="svc-url">
                                    <Icon name="globe" size={14} />
                                    <a href={checkUrl} target="_blank" rel="noopener noreferrer">
                                        {checkUrl}
                                    </a>
                                    <button
                                        type="button"
                                        className="svc-copy svc-copy-ghost"
                                        onClick={() => copyText(checkUrl, "url")}
                                    >
                                        <Icon name={copiedWhat === "url" ? "check" : "copy"} size={12} strokeWidth={copiedWhat === "url" ? 3 : 2} />
                                        {copiedWhat === "url" ? "Copied!" : "Copy"}
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-primary svc-verify-btn"
                                    disabled={Boolean(busy)}
                                    onClick={handleVerifyDomain}
                                >
                                    {busy === "domain" ? (
                                        <>
                                            <span className="spin" /> Checking...
                                        </>
                                    ) : (
                                        <>
                                            <Icon name="shieldCheck" size={16} /> Verify Domain Now
                                        </>
                                    )}
                                </button>

                                <details className="svc-help">
                                    <summary>Not working? Quick fixes</summary>
                                    <ul>
                                        <li>The link must open over <b>https</b> and show only the token (no HTML, no quotes, no extra lines).</li>
                                        <li>You must restart or redeploy after adding the code. On PythonAnywhere, press <b>Reload</b>.</li>
                                        <li>The link must not redirect to another page or ask for a login.</li>
                                        <li>Behind Cloudflare or a CDN? Purge the cache for that URL.</li>
                                        <li>The domain here must match the website you added the code to: <span className="mono">{app.domain || "yourdomain.com"}</span></li>
                                    </ul>
                                </details>
                            </div>
                        </li>
                    </ol>
                </div>
            )}


            {msg && (
                <p className={`svc-msg ${msgTone === "ok" ? "is-ok" : msgTone === "err" ? "is-err" : ""}`}>
                    {msgTone === "ok" && <Icon name="checkCircle" size={16} />}
                    <span>{msg}</span>
                </p>
            )}
        </div>
    );
}
