import { Link } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    OTP_API_BASE,
    OTP_DOCS_URL,
    autoGenerateOtpTemplate,
    createOtpApp,
    createTestOtpSession,
    deleteOtpApp,
    getOtpAppLogs,
    getOtpApps,
    rotateOtpAppKey,
    testSendOtpApp,
    testVerifyOtpApp,
    updateOtpApp,
    updateOtpTemplate
} from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../components/Toast";
import Icon from "../../components/Icons";
import CountUp from "../../components/CountUp";
import ConfirmModal from "../../components/ui/ConfirmModal";
import Modal from "../../components/ui/Modal";
import PopSelect from "../../components/ui/PopSelect";
import {
    Badge,
    Callout,
    CopyButton,
    Empty,
    ErrorState,
    Skeleton
} from "../../components/ui/Bits";
import { OTP_FLOW_OPTIONS, OTP_SNIPPET_TABS, buildOtpSnippets } from "../../lib/otpSnippets";
import { highlight } from "../../lib/highlight";
import { fmtNum, maskKey, timeAgo } from "../../lib/format";
import logoMark from "../../assets/logo-mark.png";
import { FLOW_META, FROM_NAME_OPTIONS } from "../../lib/otpFlowMeta";
import {
    DELIVERY_POLICY_OPTIONS,
    EXPIRY_OPTIONS,
    OTP_CHANNEL_OPTIONS,
    OTP_DIGIT_OPTIONS,
    THEME_OPTIONS
} from "../../lib/popOptions";
import "../../styles/OtpStudio.css";

const TABS = [
    { id: "template", label: "Template Studio", icon: "sparkles" },
    { id: "code", label: "Code & Playground", icon: "code" },
    { id: "brand", label: "Brand & API Key", icon: "key" },
    { id: "logs", label: "Logs & Stats", icon: "barChart" }
];

const PURPOSES = [
    { id: "register", label: "Sign-up" },
    { id: "login", label: "Login" },
    { id: "reset", label: "Password reset" },
    { id: "verify", label: "Security verify" }
];

const SWATCHES = ["#1a6dff", "#0ea5e9", "#10b981", "#f97316", "#6366f1", "#e11d48"];

const DEFAULT_FLOWS = {
    register: true,
    forgot_password: true,
    login: false,
    verify: true
};

const FLOW_CARDS = [
    { id: "register", label: "Register / Sign-up", sub: "Verify email during new account creation" },
    { id: "forgot_password", label: "Forgot Password", sub: "Verify identity before resetting password" },
    { id: "login", label: "Login / 2FA", sub: "Optional — keep OFF if you use password login", optional: true },
    { id: "verify", label: "Security Verify", sub: "Confirm sensitive actions & custom purposes" }
];




const interp = (str, vars) =>
    String(str || "").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) =>
        k in vars ? String(vars[k]) : ""
    );

export default function OtpStudio() {
    const { user } = useAuth();
    const toast = useToast();
    const { data, loading, error, reload, setData } = useAsync(
        signal => getOtpApps(signal),
        []
    );

    const apps = useMemo(() => (Array.isArray(data) ? data : []), [data]);
    const [selectedId, setSelectedId] = useState(null);
    const [creating, setCreating] = useState(false);
    const [tab, setTab] = useState("template");

    useEffect(() => {
        if (!apps.length) {
            setSelectedId(null);
            return;
        }
        if (!selectedId || !apps.some(a => a._id === selectedId)) {
            setSelectedId(apps[0]._id);
        }
    }, [apps, selectedId]);

    const currentApp = useMemo(
        () => apps.find(a => a._id === selectedId) || null,
        [apps, selectedId]
    );

    const replaceApp = fresh => {
        setData(prev =>
            (Array.isArray(prev) ? prev : []).map(a =>
                a._id === fresh._id ? fresh : a
            )
        );
    };

    if (loading && !data) {
        return (
            <div className="otp-page">
                <Skeleton h={120} />
                <Skeleton h={340} />
            </div>
        );
    }

    if (error && !data) return <ErrorState message={error} onRetry={reload} />;

    return (
        <div className="otp-page">
            {/* Hero Header */}
            <header className="otp-hero">
                <div>
                    <span className="adm-eyebrow">
                        <Icon name="sparkles" size={13} /> Developer OTP Platform
                    </span>
                    <h1>OTP Studio</h1>
                    <p>
                        Create co-branded OTP apps with locked Email Sender trust badges,
                        customizable templates, Sync + Gmail delivery, and dual-mode APIs.
                    </p>
                </div>
                <div className="otp-hero-actions">
                    <Link
                        to="/guide/otp"
                        className="btn btn-secondary"
                        title="Open OTP Studio & Vibe Coder's Guide"
                    >
                        <Icon name="fileText" size={15} /> OTP Docs
                    </Link>
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={reload}
                        disabled={loading}
                    >
                        <Icon name="refresh" size={15} /> Refresh
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setCreating(true)}
                    >
                        <Icon name="plus" size={16} /> New OTP App
                    </button>
                </div>
            </header>

            {/* App Switcher Strip */}
            {apps.length > 0 && !creating && (
                <section className="otp-app-strip" aria-label="Your OTP apps">
                    {apps.map(a => (
                        <button
                            key={a._id}
                            type="button"
                            className={`otp-app-chip ${a._id === selectedId ? "active" : ""}`}
                            onClick={() => setSelectedId(a._id)}
                        >
                            <img src={a.logoUrl} alt="" />
                            <div className="otp-app-chip-txt">
                                <b className="truncate">{a.companyName}</b>
                                <small className="truncate">{a.domain}</small>
                            </div>
                            <span className={`otp-dot ${a.isActive ? "on" : "off"}`} />
                        </button>
                    ))}
                </section>
            )}

            {/* Create Form OR Active App Workspace */}
            {creating || !currentApp ? (
                <CreateAppForm
                    canCancel={apps.length > 0}
                    onCancel={() => setCreating(false)}
                    onCreated={newApp => {
                        setData(prev => [newApp, ...(Array.isArray(prev) ? prev : [])]);
                        setSelectedId(newApp._id);
                        setCreating(false);
                        setTab("template");
                        toast.success(`${newApp.companyName} OTP App created!`);
                    }}
                    toast={toast}
                />
            ) : (
                <>
                    <nav className="otp-tabs" role="tablist" aria-label="OTP Studio sections">
                        {TABS.map(t => (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={tab === t.id}
                                className={`otp-tab ${tab === t.id ? "active" : ""}`}
                                onClick={() => setTab(t.id)}
                            >
                                <Icon name={t.icon} size={15} />
                                <span>{t.label}</span>
                            </button>
                        ))}
                    </nav>

                    {tab === "template" && (
                        <TemplateStudioTab
                            key={currentApp._id}
                            app={currentApp}
                            onUpdated={replaceApp}
                            toast={toast}
                        />
                    )}
                    {tab === "code" && (
                        <CodePlaygroundTab
                            key={currentApp._id}
                            app={currentApp}
                            userEmail={user?.email || ""}
                            onUpdated={replaceApp}
                            toast={toast}
                        />
                    )}
                    {tab === "brand" && (
                        <BrandKeyTab
                            key={currentApp._id}
                            app={currentApp}
                            onUpdated={replaceApp}
                            onDeleted={id => {
                                setData(prev =>
                                    (Array.isArray(prev) ? prev : []).filter(x => x._id !== id)
                                );
                                toast.success("OTP App deleted");
                            }}
                            toast={toast}
                        />
                    )}
                    {tab === "logs" && (
                        <LogsStatsTab key={currentApp._id} app={currentApp} />
                    )}
                </>
            )}
        </div>
    );
}

// =========================================================================
// 1. Create New OTP App Form (All Brand Fields + Logo Strictly Required)
// =========================================================================
function CreateAppForm({ canCancel, onCancel, onCreated, toast }) {
    const fileRef = useRef(null);
    const [companyName, setCompanyName] = useState("");
    const [description, setDescription] = useState("");
    const [domain, setDomain] = useState("");
    const [websiteUrl, setWebsiteUrl] = useState("");
    const [deliveryPolicy, setDeliveryPolicy] = useState("auto");
    const [strictDomain, setStrictDomain] = useState(false);
    const [enabledFlows, setEnabledFlows] = useState({ ...DEFAULT_FLOWS });
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState("");
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState("");

    useEffect(
        () => () => {
            if (logoPreview) URL.revokeObjectURL(logoPreview);
        },
        [logoPreview]
    );

    function onPickLogo(e) {
        const f = e.target.files?.[0];
        if (!f) return;
        if (!f.type.startsWith("image/")) {
            return toast.error("Please select an image file (PNG, JPG, WebP)");
        }
        if (f.size > 5 * 1024 * 1024) {
            return toast.error("Logo image must be 5 MB or smaller");
        }
        setLogoFile(f);
        setLogoPreview(URL.createObjectURL(f));
    }

    const ready =
        companyName.trim().length >= 2 &&
        description.trim().length >= 10 &&
        domain.trim().includes(".") &&
        /^https?:\/\//i.test(websiteUrl.trim()) &&
        Boolean(logoFile);

    async function submit(e) {
        e.preventDefault();
        if (!ready) return;
        setErr("");
        setBusy(true);
        try {
            const fd = new FormData();
            fd.append("companyName", companyName.trim());
            fd.append("description", description.trim());
            fd.append("domain", domain.trim());
            fd.append("websiteUrl", websiteUrl.trim());
            fd.append("deliveryPolicy", deliveryPolicy);
            fd.append("strictDomain", String(strictDomain));
            fd.append("enabledFlows", JSON.stringify(enabledFlows));
            fd.append("logo", logoFile);
            const app = await createOtpApp(fd);
            onCreated(app);
        } catch (e2) {
            setErr(e2.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <section className="adm-panel">
            <header className="adm-panel-head">
                <div className="adm-panel-title">
                    <span className="adm-panel-ic blue">
                        <Icon name="shieldCheck" size={17} />
                    </span>
                    <div>
                        <h2>Set up your App Brand Profile</h2>
                        <p>
                            All brand details and your company logo are required so every OTP email
                            displays a verified collaboration header with Email Sender.
                        </p>
                    </div>
                </div>
                {canCancel && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
                        Cancel
                    </button>
                )}
            </header>

            <form className="form" onSubmit={submit}>
                {err && (
                    <Callout tone="danger" icon="alert">
                        {err}
                    </Callout>
                )}

                {/* Required Logo Picker with Collaboration Preview */}
                <div className="otp-logo-upload">
                    <div className="otp-collab-mini">
                        <div className="otp-logo-slot">
                            {logoPreview ? (
                                <img src={logoPreview} alt="Company logo preview" />
                            ) : (
                                <Icon name="camera" size={20} />
                            )}
                        </div>
                        <span className="otp-x">×</span>
                        <div className="otp-logo-slot es">
                            <img src={logoMark} alt="Email Sender" />
                        </div>
                    </div>
                    <div>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => fileRef.current?.click()}
                        >
                            <Icon name="camera" size={14} />{" "}
                            {logoPreview ? "Change company logo" : "Upload company logo *"}
                        </button>
                        <div className="help" style={{ marginTop: 4 }}>
                            Required · Square PNG/JPG/WebP up to 5 MB · Appears beside Email Sender
                        </div>
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={onPickLogo}
                        />
                    </div>
                </div>

                <div className="two">
                    <div className="field">
                        <label className="label" htmlFor="otp-cname">
                            Company / App Name *
                        </label>
                        <input
                            id="otp-cname"
                            className="input"
                            value={companyName}
                            onChange={e => setCompanyName(e.target.value)}
                            placeholder="e.g. AA News"
                            maxLength={80}
                            required
                        />
                    </div>
                    <div className="field">
                        <label className="label" htmlFor="otp-dom">
                            Domain *
                        </label>
                        <input
                            id="otp-dom"
                            className="input"
                            value={domain}
                            onChange={e => setDomain(e.target.value)}
                            placeholder="e.g. aanews.in"
                            maxLength={120}
                            required
                        />
                    </div>
                </div>

                <div className="field">
                    <label className="label" htmlFor="otp-web">
                        Website URL *
                    </label>
                    <input
                        id="otp-web"
                        type="url"
                        className="input"
                        value={websiteUrl}
                        onChange={e => setWebsiteUrl(e.target.value)}
                        placeholder="https://aanews.in"
                        maxLength={250}
                        required
                    />
                </div>

                <div className="field">
                    <label className="label" htmlFor="otp-desc">
                        Short Description * <small>(min 10 chars — used for Auto-Generate)</small>
                    </label>
                    <textarea
                        id="otp-desc"
                        className="textarea"
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        placeholder="Briefly describe what your app or platform does…"
                        maxLength={300}
                        required
                    />
                </div>

                <div className="two">
                    <div className="field">
                        <label className="label" htmlFor="otp-pol">
                            Default Delivery Policy
                        </label>
                        <PopSelect
                            id="otp-pol"
                            value={deliveryPolicy}
                            onChange={setDeliveryPolicy}
                            options={DELIVERY_POLICY_OPTIONS}
                            title="Delivery policy"
                            subtitle="How the code reaches your users"
                            feedback={o => `Delivery policy: ${o.label}`}
                        />
                    </div>
                    <div className="field">
                        <label className="label">Domain Lock (Optional)</label>
                        <label className="otp-check-row">
                            <input
                                type="checkbox"
                                checked={strictDomain}
                                onChange={e => setStrictDomain(e.target.checked)}
                            />
                            <span>Only allow browser requests from {domain || "your domain"}</span>
                        </label>
                    </div>
                </div>

                <div className="field">
                    <label className="label">
                        Enabled OTP Flows <small>(Login OTP is optional &amp; OFF by default)</small>
                    </label>
                    <div className="adm-choice-grid">
                        {FLOW_CARDS.map(fc => {
                            const on = Boolean(enabledFlows[fc.id]);
                            return (
                                <button
                                    key={fc.id}
                                    type="button"
                                    className={`adm-choice-card ${on ? "active" : ""}`}
                                    onClick={() =>
                                        setEnabledFlows(f => ({ ...f, [fc.id]: !f[fc.id] }))
                                    }
                                >
                                    <div className="adm-choice-txt">
                                        <b>
                                            {fc.label}{" "}
                                            {fc.optional && (
                                                <span className="otp-opt-badge">Optional</span>
                                            )}
                                        </b>
                                        <small>{fc.sub}</small>
                                    </div>
                                    <span className="adm-choice-check">
                                        {on && <Icon name="check" size={13} strokeWidth={3} />}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="row" style={{ justifyContent: "flex-end" }}>
                    <button type="submit" className="btn btn-primary" disabled={busy || !ready}>
                        {busy ? (
                            <span className="spin" />
                        ) : (
                            <>
                                <Icon name="sparkles" size={16} /> Create OTP App & Generate Key
                            </>
                        )}
                    </button>
                </div>
            </form>
        </section>
    );
}

// =========================================================================
// 2. Template Studio Tab (Auto-Generate + Custom Editor + Locked Live Preview)
// =========================================================================
// Sender name popup এর নিচের "নিজের নাম লিখুন" বক্স (popup বন্ধ হলে state হারায়, তাই আলাদা কম্পোনেন্ট)
function CustomFromName({ initial, onUse }) {
    const [text, setText] = useState(initial);
    const ok = text.trim().length > 0;
    return (
        <div>
            <label htmlFor="from-custom">Or type your own name</label>
            <div className="pop-foot-row">
                <input
                    id="from-custom"
                    className="input"
                    value={text}
                    onChange={e => setText(e.target.value.slice(0, 60))}
                    onKeyDown={e => {
                        if (e.key === "Enter" && ok) {
                            e.preventDefault();
                            onUse(text.trim());
                        }
                    }}
                    placeholder="e.g. {{companyName}} Support"
                    maxLength={60}
                />
                <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!ok}
                    onClick={() => onUse(text.trim())}
                >
                    Use
                </button>
            </div>
            <small>
                Tip: <code>{"{{companyName}}"}</code> is replaced with your company name.
            </small>
        </div>
    );
}

function TemplateStudioTab({ app, onUpdated, toast }) {
    const t0 = app.template || {};
    const [theme, setTheme] = useState(t0.theme || "modern");
    const [accentColor, setAccentColor] = useState(t0.accentColor || "#1a6dff");
    const dflt = {
        subject: t0.subject || "{{otp}} is your {{companyName}} verification code",
        headline: t0.headline || "Verify your identity",
        bodyText:
            t0.bodyText || "Enter the verification code below to continue to {{companyName}}.",
        ctaLabel: t0.ctaLabel || ""
    };
    const savedCopies = t0.purposes || {};
    // one editable copy per flow; null = not loaded yet (the server renders an auto preset for it)
    const [copies, setCopies] = useState({
        register: savedCopies.register || dflt,
        login: savedCopies.login || null,
        reset: savedCopies.reset || null,
        verify: savedCopies.verify || null
    });
    const [purpose, setPurpose] = useState("register");
    const [fromName, setFromName] = useState(t0.fromName || "{{companyName}} via Email Sender");
    const [supportEmail, setSupportEmail] = useState(t0.supportEmail || "");
    const [otpLength, setOtpLength] = useState(t0.otpLength || 6);
    const [expiryMinutes, setExpiryMinutes] = useState(t0.expiryMinutes || 5);
    const [previewMode, setPreviewMode] = useState("email"); // email | sync
    const [previewOpen, setPreviewOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [genBusy, setGenBusy] = useState(false);
    const genCount = useRef({ register: 0, login: 0, reset: 0, verify: 0 });

    const cur = copies[purpose] || { subject: "", headline: "", bodyText: "", ctaLabel: "" };
    const { subject, headline, bodyText, ctaLabel } = cur;
    const setField = (field, value) =>
        setCopies(c => ({ ...c, [purpose]: { ...(c[purpose] || cur), [field]: value } }));
    const meta = FLOW_META[purpose];
    const PRESET_FROM = FROM_NAME_OPTIONS.map(o => o.value);
    const fromIsCustom = !PRESET_FROM.includes(fromName);

    const expiryOptions = EXPIRY_OPTIONS.some(o => o.value === Number(expiryMinutes))
        ? EXPIRY_OPTIONS
        : [
              ...EXPIRY_OPTIONS,
              {
                  value: Number(expiryMinutes),
                  label: `${expiryMinutes} minutes`,
                  desc: "Current value",
                  icon: "clock",
                  tone: "brand"
              }
          ].sort((a, b) => a.value - b.value);

    const sampleOtp = otpLength === 4 ? "4829" : otpLength === 8 ? "48291053" : "482910";
    const vars = {
        otp: sampleOtp,
        companyName: app.companyName,
        domain: app.domain,
        websiteUrl: app.websiteUrl,
        expiry: `${expiryMinutes} minutes`,
        email: "user@example.com"
    };

    // fetch a fresh auto-generated copy for one flow
    async function generateFor(key, variant) {
        const gen = await autoGenerateOtpTemplate(app._id, { purpose: key, theme, variant });
        return {
            subject: gen.subject || "",
            headline: gen.headline || "",
            bodyText: gen.bodyText || "",
            ctaLabel: gen.ctaLabel || ""
        };
    }

    // pick a flow tab; flows that have no saved copy yet get an auto-generated one
    async function selectPurpose(key) {
        setPurpose(key);
        toast.tap(`Editing: ${PURPOSES.find(p => p.id === key)?.label} email`);
        if (copies[key]) return;
        setGenBusy(true);
        try {
            const c = await generateFor(key, 0);
            setCopies(prev => ({ ...prev, [key]: prev[key] || c }));
        } catch (err) {
            toast.error(err.message);
        } finally {
            setGenBusy(false);
        }
    }

    async function handleAutoGen() {
        setGenBusy(true);
        try {
            genCount.current[purpose] += 1; // every click = different wording
            const c = await generateFor(purpose, genCount.current[purpose]);
            setCopies(prev => ({ ...prev, [purpose]: c }));
            toast.success("New copy generated! Review & click Save.");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setGenBusy(false);
        }
    }

    async function handleSave(e) {
        e.preventDefault();
        setSaving(true);
        try {
            const updated = await updateOtpTemplate(app._id, {
                theme,
                accentColor,
                // the Sign-up copy is also the base template (used for custom purposes)
                subject: (copies.register || dflt).subject,
                headline: (copies.register || dflt).headline,
                bodyText: (copies.register || dflt).bodyText,
                ctaLabel: (copies.register || dflt).ctaLabel,
                purposes: Object.fromEntries(Object.entries(copies).filter(([, v]) => v)),
                fromName,
                supportEmail,
                otpLength: Number(otpLength),
                expiryMinutes: Number(expiryMinutes)
            });
            onUpdated(updated);
            toast.success("OTP template saved!");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setSaving(false);
        }
    }

    const isDarkPreview = theme === "dark";
    const headerStyle =
        theme === "modern"
            ? { background: `linear-gradient(135deg, ${accentColor} 0%, #19c3ff 55%, #ff7a1a 100%)`, color: "#fff" }
            : theme === "corporate"
              ? { background: `linear-gradient(135deg, #0f172a 0%, ${accentColor} 100%)`, color: "#fff" }
              : isDarkPreview
                ? { background: "#091529", color: "#fff" }
                : { background: "#f5f9ff", color: "#0b1a33" };

    const previewBody = (
        <>
                <div className="otp-prev-bar">
                    <b>Live Preview</b>
                    <div className="adm-range-seg">
                        <button
                            type="button"
                            className={previewMode === "email" ? "active" : ""}
                            onClick={() => setPreviewMode("email")}
                        >
                            Email
                        </button>
                        <button
                            type="button"
                            className={previewMode === "sync" ? "active" : ""}
                            onClick={() => setPreviewMode("sync")}
                        >
                            Sync DM
                        </button>
                    </div>
                </div>

                {previewMode === "email" ? (
                    <div className={`otp-email-frame ${isDarkPreview ? "is-dark" : ""}`}>
                        <div className="otp-email-meta">
                            <span>
                                <b>Subject:</b> {interp(subject, vars)}
                            </span>
                            <span>
                                <b>From:</b> {interp(fromName, vars) || `${app.companyName} via Email Sender`}
                            </span>
                        </div>

                        <div className="otp-email-card">
                            {/* LOCKED DEFAULT: Co-Branded Header */}
                            <div className="otp-em-head" style={headerStyle}>
                                <span className="otp-lock-tag">
                                    <Icon name="lock" size={11} /> Default Header
                                </span>
                                <div className="otp-collab-logos">
                                    <img src={app.logoUrl} alt={app.companyName} />
                                    <span className="otp-handshake" title="Partnership">
                                        <Icon name="handshake" size={19} />
                                    </span>
                                    <img src={logoMark} alt="Email Sender" />
                                </div>
                                <div className="otp-em-brand">
                                    <b>{app.companyName}</b> <span>&amp; Email Sender</span>
                                </div>
                                <small>Verified domain: {app.domain}</small>
                            </div>

                            {/* Customizable Body */}
                            <div className="otp-em-body">
                                {meta && <span className="otp-em-badge">{meta.badge}</span>}
                                <h3>{interp(headline, vars)}</h3>
                                <p>{interp(bodyText, vars)}</p>

                                {/* LOCKED DEFAULT: Secure OTP Box */}
                                <div
                                    className="otp-em-codebox"
                                    style={{ borderColor: accentColor }}
                                >
                                    <span className="otp-lock-tag subtle">
                                        <Icon name="lock" size={11} /> Default OTP Box
                                    </span>
                                    <small>{(meta?.codeLabel || "One-time verification code").toUpperCase()}</small>
                                    <div
                                        className="otp-em-digits"
                                        style={{ color: accentColor }}
                                    >
                                        {sampleOtp}
                                    </div>
                                    <span>Valid for {expiryMinutes} minutes · Single use</span>
                                </div>

                                {ctaLabel.trim() && (
                                    <div style={{ textAlign: "center", marginTop: 14 }}>
                                        <span
                                            className="otp-em-cta"
                                            style={{ background: accentColor }}
                                        >
                                            {interp(ctaLabel, vars)}
                                        </span>
                                    </div>
                                )}

                                {/* LOCKED DEFAULT: Security Warning */}
                                <div className="otp-em-warn">
                                    <b>Security notice:</b> Never share this code with anyone.
                                    Neither <b>{app.companyName}</b> nor <b>Email Sender</b> will
                                    ever ask for it.
                                    {meta && <span className="otp-em-note">{meta.note}</span>}
                                </div>
                            </div>

                            {/* LOCKED DEFAULT: Verified Footer */}
                            <div className="otp-em-foot">
                                <div>
                                    Delivered securely by <b>Email Sender</b> on behalf of{" "}
                                    <b style={{ color: accentColor }}>{app.companyName}</b> (
                                    {app.domain})
                                </div>
                                {supportEmail && <div>Need help? {supportEmail}</div>}
                                <small>Automated security email · Do not reply</small>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="otp-sync-frame">
                        <div className="otp-sync-bubble">
                            <div className="otp-sync-head">
                                <img src={logoMark} alt="Email Sender" />
                                <div>
                                    <b>Email Sender</b>
                                    <small>Official Bot · for {app.companyName}</small>
                                </div>
                                <Badge tone="blue">OTP</Badge>
                            </div>
                            <div className="otp-sync-code">{sampleOtp}</div>
                            <p>
                                Verification code for <b>{app.companyName}</b> ({app.domain}).
                                Expires in {expiryMinutes} minutes.
                            </p>
                            <small className="muted">
                                Brand logo metadata ({app.companyName}) is also sent in the Sync
                                payload for co-branded Sync card rendering.
                            </small>
                        </div>
                    </div>
                )}
        </>
    );

    return (
        <div className="otp-studio-grid">
            {/* Left: Editor */}
            <form className="adm-panel form otp-form-clean" onSubmit={handleSave}>
                {/* 1) ইমেইলে কী লেখা থাকবে */}
                <section className="otp-block" data-tone="brand">
                    <header>
                        <span className="ob-ic">
                            <Icon name="mail" size={18} />
                        </span>
                        <div>
                            <h4>Email content</h4>
                            <small>Pick a flow, then edit what that email says</small>
                        </div>
                    </header>

                    <div className="otp-purpose-pills" role="tablist" aria-label="Email flow">
                        {PURPOSES.map(p => (
                            <button
                                key={p.id}
                                type="button"
                                role="tab"
                                aria-selected={purpose === p.id}
                                className={purpose === p.id ? "active" : ""}
                                onClick={() => selectPurpose(p.id)}
                            >
                                {p.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={handleAutoGen}
                        disabled={genBusy}
                    >
                        {genBusy ? (
                            <span className="spin" />
                        ) : (
                            <>
                                <Icon name="sparkles" size={14} /> Write the{" "}
                                {PURPOSES.find(p => p.id === purpose)?.label} email for me
                            </>
                        )}
                    </button>

                    <div className="field">
                        <label className="label" htmlFor="tpl-subj">
                            Subject
                        </label>
                        <input
                            id="tpl-subj"
                            className="input"
                            value={subject}
                            onChange={e => setField("subject", e.target.value)}
                            maxLength={140}
                        />
                        <div className="otp-var-chips">
                            {["{{otp}}", "{{companyName}}", "{{expiry}}"].map(v => (
                                <button
                                    key={v}
                                    type="button"
                                    onClick={() => {
                                        setField("subject", `${subject} ${v}`.trim());
                                        toast.tap(`Added ${v} to the subject`);
                                    }}
                                >
                                    + {v}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="tpl-head">
                            Headline
                        </label>
                        <input
                            id="tpl-head"
                            className="input"
                            value={headline}
                            onChange={e => setField("headline", e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="tpl-body">
                            Message
                        </label>
                        <textarea
                            id="tpl-body"
                            className="textarea"
                            value={bodyText}
                            onChange={e => setField("bodyText", e.target.value)}
                            maxLength={500}
                        />
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="tpl-cta">
                            Button text <small>optional</small>
                        </label>
                        <input
                            id="tpl-cta"
                            className="input"
                            value={ctaLabel}
                            onChange={e => setField("ctaLabel", e.target.value)}
                            placeholder="e.g. Open Dashboard"
                            maxLength={40}
                        />
                    </div>
                </section>

                {/* 2) চেহারা */}
                <section className="otp-block" data-tone="orange">
                    <header>
                        <span className="ob-ic">
                            <Icon name="sparkles" size={18} />
                        </span>
                        <div>
                            <h4>Look</h4>
                            <small>Theme and brand colour of the email</small>
                        </div>
                    </header>

                    <div className="field">
                        <label className="label" htmlFor="tpl-theme">
                            Theme
                        </label>
                        <PopSelect
                            id="tpl-theme"
                            value={theme}
                            onChange={setTheme}
                            options={THEME_OPTIONS}
                            title="Email theme"
                            subtitle="Changes the header and background"
                            feedback={o => `Theme: ${o.label} — see it in Preview`}
                        />
                    </div>

                    <div className="field">
                        <label className="label">Brand colour</label>
                        <div className="otp-swatches">
                            {SWATCHES.map(c => (
                                <button
                                    key={c}
                                    type="button"
                                    className={`otp-swatch ${accentColor === c ? "active" : ""}`}
                                    style={{ background: c }}
                                    onClick={() => {
                                        setAccentColor(c);
                                        toast.tap(`Brand colour: ${c} — see it in Preview`);
                                    }}
                                    aria-label={`Colour ${c}`}
                                    aria-pressed={accentColor === c}
                                />
                            ))}
                            <input
                                type="color"
                                value={accentColor}
                                onChange={e => setAccentColor(e.target.value)}
                                className="otp-color-input"
                                aria-label="Custom brand colour"
                            />
                        </div>
                    </div>
                </section>

                {/* 3) প্রেরক ও কোড */}
                <section className="otp-block" data-tone="green">
                    <header>
                        <span className="ob-ic">
                            <Icon name="shieldCheck" size={18} />
                        </span>
                        <div>
                            <h4>Sender & code</h4>
                            <small>Who it comes from and how the code behaves</small>
                        </div>
                    </header>

                    <div className="field">
                        <label className="label" htmlFor="tpl-from">
                            Sender name
                        </label>
                        <PopSelect
                            id="tpl-from"
                            value={fromIsCustom ? "" : fromName}
                            onChange={v => setFromName(v)}
                            options={FROM_NAME_OPTIONS.map(o => ({
                                value: o.value,
                                label: interp(o.value, vars),
                                desc: o.hint,
                                icon: "user",
                                tone: "brand"
                            }))}
                            title="Sender name"
                            subtitle="This is the name people see in their inbox"
                            feedback={o => `Sender name: ${o.label}`}
                            triggerLabel={interp(fromName, vars) || "Choose a sender name"}
                            triggerNote={
                                fromIsCustom
                                    ? "Your own name"
                                    : FROM_NAME_OPTIONS.find(o => o.value === fromName)?.hint
                            }
                            footer={({ close }) => (
                                <CustomFromName
                                    initial={fromIsCustom ? fromName : ""}
                                    onUse={name => {
                                        setFromName(name);
                                        toast.tap(`Sender name: ${interp(name, vars)}`);
                                        close();
                                    }}
                                />
                            )}
                        />
                        <div className="otp-from-now">
                            <Icon name="checkCircle" size={15} />
                            <span>
                                Emails will arrive from <b>{interp(fromName, vars)}</b>
                            </span>
                        </div>
                    </div>

                    <div className="two">
                        <div className="field">
                            <label className="label" htmlFor="tpl-len">
                                Code length
                            </label>
                            <PopSelect
                                id="tpl-len"
                                value={otpLength}
                                onChange={v => setOtpLength(Number(v))}
                                options={OTP_DIGIT_OPTIONS}
                                title="Code length"
                                subtitle="How many digits the OTP has"
                                feedback={o => `Code length: ${o.label}`}
                            />
                        </div>
                        <div className="field">
                            <label className="label" htmlFor="tpl-exp">
                                Valid for
                            </label>
                            <PopSelect
                                id="tpl-exp"
                                value={Number(expiryMinutes)}
                                onChange={v => setExpiryMinutes(Number(v))}
                                options={expiryOptions}
                                title="Code expires after"
                                subtitle="After this time the code stops working"
                                feedback={o => `Code valid for ${o.label}`}
                            />
                        </div>
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="tpl-sup">
                            Support email <small>optional</small>
                        </label>
                        <input
                            id="tpl-sup"
                            type="email"
                            className="input"
                            value={supportEmail}
                            onChange={e => setSupportEmail(e.target.value)}
                            placeholder="support@myapp.com"
                            maxLength={120}
                        />
                    </div>
                </section>

                {/* ডেস্কটপে সেভ বাটন */}
                <div className="row otp-save-row" style={{ justifyContent: "flex-end" }}>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? (
                            <span className="spin" />
                        ) : (
                            <>
                                <Icon name="check" size={16} /> Save template
                            </>
                        )}
                    </button>
                </div>

                {/* মোবাইলে নিচে আটকে থাকা বার */}
                <div className="otp-actionbar">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setPreviewOpen(true)}
                    >
                        <Icon name="eye" size={16} /> Preview
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                        {saving ? (
                            <span className="spin" />
                        ) : (
                            <>
                                <Icon name="check" size={16} /> Save
                            </>
                        )}
                    </button>
                </div>
            </form>

            {/* Right: Live Preview with Locked Default Indicators */}
            <aside className="adm-panel otp-preview-col otp-prev-inline">
                {previewBody}
            </aside>

            {/* মোবাইলে Preview বাটন চাপলে popup এ একই প্রিভিউ */}
            <Modal
                open={previewOpen}
                onClose={() => setPreviewOpen(false)}
                title="Live preview"
                icon="eye"
                tone="ok"
                wide
                footer={
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setPreviewOpen(false)}
                    >
                        Back to editing
                    </button>
                }
            >
                {previewBody}
            </Modal>
        </div>
    );
}

// =========================================================================
// 3. Code Snippets & Live Test Playground Tab
// =========================================================================
function CodePlaygroundTab({ app, userEmail, onUpdated, toast }) {
    const [mode, setMode] = useState("hosted"); // hosted | managed | send_only
    const [hostedTransport, setHostedTransport] = useState("zero_proxy"); // zero_proxy | standard
    const flows = useMemo(
        () => ({ ...DEFAULT_FLOWS, ...(app.enabledFlows || {}) }),
        [app.enabledFlows]
    );
    const firstEnabled =
        ["register", "forgot_password", "verify", "login"].find(k => flows[k]) || "register";

    const [flow, setFlow] = useState(firstEnabled);
    const [lang, setLang] = useState("node");
    const [endpoint, setEndpoint] = useState(OTP_API_BASE);
    const [togglingFlow, setTogglingFlow] = useState(false);

    // Live Playground state
    const [testEmail, setTestEmail] = useState(userEmail);
    const [testPurpose, setTestPurpose] = useState(firstEnabled);

    useEffect(() => {
        if (!flows[testPurpose]) setTestPurpose(firstEnabled);
    }, [flows, testPurpose, firstEnabled]);

    async function toggleFlow(flowKey, nextVal) {
        setTogglingFlow(true);
        try {
            const fresh = await updateOtpApp(app._id, {
                enabledFlows: { ...flows, [flowKey]: nextVal }
            });
            onUpdated?.(fresh);
            toast.success(
                `${flowKey === "login" ? "Login / 2FA" : flowKey} OTP ${nextVal ? "enabled" : "disabled"}`
            );
        } catch (err) {
            toast.error(err.message);
        } finally {
            setTogglingFlow(false);
        }
    }
    const [testChannel, setTestChannel] = useState("auto");
    const [customOtp, setCustomOtp] = useState("");
    const [verifyCode, setVerifyCode] = useState("");
    const [sending, setSending] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [launchingHosted, setLaunchingHosted] = useState(false);
    const [resendLeft, setResendLeft] = useState(0);
    const [lastSendRes, setLastSendRes] = useState(null);
    const [verifyRes, setVerifyRes] = useState(null);

    const [expanded, setExpanded] = useState(false);

    useEffect(() => {
        if (resendLeft <= 0) return;
        const id = setTimeout(() => setResendLeft(s => s - 1), 1000);
        return () => clearTimeout(id);
    }, [resendLeft]);

    const snippets = useMemo(
        () =>
            buildOtpSnippets({
                endpoint,
                companyName: app.companyName,
                domain: app.domain,
                mode,
                hostedTransport,
                flow
            }),
        [endpoint, app.companyName, app.domain, mode, hostedTransport, flow]
    );

    const activeLang = OTP_SNIPPET_TABS.find(l => l.id === lang) || OTP_SNIPPET_TABS[0];
    const activeCode = snippets[activeLang.id] || "";
    const highlightedHtml = useMemo(
        () => highlight(activeCode, activeLang.lang),
        [activeCode, activeLang.lang]
    );


    async function handleLaunchHosted() {
        setLaunchingHosted(true);
        try {
            const res = await createTestOtpSession(app._id, {
                email: testEmail.trim() || userEmail,
                purpose: testPurpose
            });
            const origin = endpoint.replace(/\/api\/v1\/otp\/?$/i, "").replace(/\/+$/, "");
            const url = `${origin}/verify.html?s=${res.sessionId}`;
            window.open(url, "_blank", "noopener,noreferrer");
            toast.success("Hosted Verify Page opened in a new tab!");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLaunchingHosted(false);
        }
    }

    async function handleTestSend(e) {
        e?.preventDefault();
        setSending(true);
        setVerifyRes(null);
        try {
            const res = await testSendOtpApp(app._id, {
                email: testEmail.trim(),
                channel: testChannel,
                otp: mode === "send_only" ? customOtp.trim() || "482910" : undefined,
                purpose: testPurpose
            });
            setLastSendRes(res);
            setResendLeft(res.resendAfterSeconds || 30);
            toast.success(
                res.channel === "sync"
                    ? `Test ${testPurpose} OTP sent via Sync DM!`
                    : `Test ${testPurpose} OTP sent via Email!`
            );
        } catch (err) {
            if (err.retryAfter) setResendLeft(err.retryAfter);
            toast.error(err.message);
        } finally {
            setSending(false);
        }
    }

    async function handleTestVerify(e) {
        e.preventDefault();
        if (!verifyCode.trim()) return;
        setVerifying(true);
        try {
            const res = await testVerifyOtpApp(app._id, {
                email: testEmail.trim(),
                otp: verifyCode.trim(),
                purpose: lastSendRes?.purpose || testPurpose
            });
            setVerifyRes(res);
            setVerifyCode("");
            toast.success("OTP Verified! Ready for production.");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setVerifying(false);
        }
    }

    return (
        <div className="otp-code-stack">
            {/* 3-Step Quick Guide */}
            <section className="otp-guide-grid">
                <div className="otp-guide-step">
                    <span className="otp-step-n">1</span>
                    <div>
                        <b>Pick your mode (3 options)</b>
                        <p>
                            All 3 modes — <b>Hosted Verify</b>, <b>Managed OTP</b>, and{" "}
                            <b>Send-Only</b> — now support <b>Zero-Proxy</b> so they work on
                            PythonAnywhere Free &amp; all hosts with zero outbound calls.
                        </p>
                    </div>
                </div>
                <div className="otp-guide-step">
                    <span className="otp-step-n">2</span>
                    <div>
                        <b>Add your API Key to .env</b>
                        <p>
                            Keep your <code>x-api-key</code> on your server and send{" "}
                            <code>channel: "auto"</code> for automatic Sync → Email fallback.
                        </p>
                    </div>
                </div>
                <div className="otp-guide-step">
                    <span className="otp-step-n">3</span>
                    <div>
                        <b>Show delivery channel to users</b>
                        <p>
                            Read <code>data.channel</code> from the response to tell users whether
                            to check Sync or Email.
                        </p>
                    </div>
                </div>
            </section>

            {/* Mode Switcher + Code Box */}
            <section className="adm-panel">
                <div className="otp-mode-row">
                    <div className="otp-mode-grid-3">
                        <button
                            type="button"
                            className={`adm-choice-card ${mode === "hosted" ? "active" : ""}`}
                            onClick={() => setMode("hosted")}
                        >
                            <span className="adm-kpi-ic tone-green">
                                <Icon name="globe" size={17} />
                            </span>
                            <div className="adm-choice-txt">
                                <div className="otp-mode-head">
                                    <b>Hosted Verify Page</b>
                                    <span className="otp-mode-badge">Free-Host Safe</span>
                                </div>
                                <small>
                                    Zero UI to build · Works on PythonAnywhere Free & all hosts
                                </small>
                            </div>
                        </button>
                        <button
                            type="button"
                            className={`adm-choice-card ${mode === "managed" ? "active" : ""}`}
                            onClick={() => setMode("managed")}
                        >
                            <span className="adm-kpi-ic tone-blue">
                                <Icon name="shieldCheck" size={17} />
                            </span>
                            <div className="adm-choice-txt">
                                <div className="otp-mode-head">
                                    <b>Managed OTP API</b>
                                    <span className="otp-mode-badge">Free-Host Safe</span>
                                </div>
                                <small>Custom UI · Email Sender generates &amp; verifies codes</small>
                            </div>
                        </button>
                        <button
                            type="button"
                            className={`adm-choice-card ${mode === "send_only" ? "active" : ""}`}
                            onClick={() => setMode("send_only")}
                        >
                            <span className="adm-kpi-ic tone-orange">
                                <Icon name="send" size={17} />
                            </span>
                            <div className="adm-choice-txt">
                                <div className="otp-mode-head">
                                    <b>Send-Only API</b>
                                    <span className="otp-mode-badge">Free-Host Safe</span>
                                </div>
                                <small>Bring your own OTP · Encrypted Zero-Proxy or Server API</small>
                            </div>
                        </button>
                    </div>
                </div>

                <div className="otp-transport-bar">
                    <span className="otp-transport-lbl">Connection Type:</span>
                    <div className="otp-transport-pills">
                        <button
                            type="button"
                            className={`otp-transport-btn ${hostedTransport === "zero_proxy" ? "active" : ""}`}
                            onClick={() => setHostedTransport("zero_proxy")}
                        >
                            <Icon name="shieldCheck" size={13} />{" "}
                            {mode === "hosted"
                                ? "Zero-Proxy Signed Redirect (PythonAnywhere Free & All Hosts)"
                                : mode === "send_only"
                                  ? "Zero-Proxy Masked OTP (PythonAnywhere Free & All Hosts)"
                                  : "Zero-Proxy Signed Browser API (PythonAnywhere Free & All Hosts)"}
                        </button>
                        <button
                            type="button"
                            className={`otp-transport-btn ${hostedTransport === "standard" ? "active" : ""}`}
                            onClick={() => setHostedTransport("standard")}
                        >
                            <Icon name="terminal" size={13} /> Standard Server API (Vercel / Render
                            / VPS)
                        </button>
                    </div>
                </div>

                {hostedTransport === "standard" && (
                    <div style={{ marginBottom: 12 }}>
                        <Callout tone="info" icon="info">
                            <div className="row between" style={{ gap: 10, flexWrap: "wrap" }}>
                                <p style={{ margin: 0 }}>
                                    <b>Using PythonAnywhere Free or a restricted free host?</b> Free
                                    servers often block outbound <code>POST</code> requests to{" "}
                                    <code>*.vercel.app</code> (403 ProxyError). Switch this mode to{" "}
                                    <b>Zero-Proxy</b> — works everywhere with zero outbound calls.
                                </p>
                                <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setHostedTransport("zero_proxy")}
                                >
                                    Switch to Zero-Proxy
                                </button>
                            </div>
                        </Callout>
                    </div>
                )}

                <div className="otp-endpoint-row">
                    <label className="label" htmlFor="otp-ep" style={{ margin: 0 }}>
                        OTP Server Endpoint URL
                    </label>
                    <input
                        id="otp-ep"
                        className="input mono"
                        value={endpoint}
                        onChange={e => setEndpoint(e.target.value)}
                        placeholder="https://your-vercel-otp.vercel.app/api/v1/otp"
                    />
                </div>

                <div className="field" style={{ marginBottom: 12 }}>
                    <label className="label" style={{ marginBottom: 6 }}>
                        Use-Case Flow <small>(Login OTP is optional — toggle anytime)</small>
                    </label>
                    <div className="otp-lang-strip" style={{ marginBottom: 0 }}>
                        {OTP_FLOW_OPTIONS.map(f => {
                            const isOff = f.id !== "resend" && !flows[f.apiPurpose];
                            return (
                                <button
                                    key={f.id}
                                    type="button"
                                    className={`otp-lang-pill ${flow === f.id ? "active" : ""} ${isOff ? "is-off" : ""}`}
                                    onClick={() => {
                                        setFlow(f.id);
                                        if (f.id !== "resend" && !isOff) setTestPurpose(f.apiPurpose);
                                    }}
                                >
                                    {f.label}
                                    {isOff ? " (Off)" : f.optional ? " (Optional)" : ""}
                                </button>
                            );
                        })}
                    </div>
                    {flow !== "resend" && !flows[flow] && (
                        <div style={{ marginTop: 10 }}>
                            <Callout tone="warn" icon="info">
                                <div className="row between" style={{ gap: 10, flexWrap: "wrap" }}>
                                    <p style={{ margin: 0 }}>
                                        <b>{OTP_FLOW_OPTIONS.find(x => x.id === flow)?.label}</b> is
                                        currently <b>OFF</b> for {app.companyName} (requests with{" "}
                                        <code>purpose: "{flow}"</code> will be blocked with 403).
                                    </p>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        disabled={togglingFlow}
                                        onClick={() => toggleFlow(flow, true)}
                                    >
                                        {togglingFlow ? <span className="spin" /> : "Enable this flow"}
                                    </button>
                                </div>
                            </Callout>
                        </div>
                    )}
                </div>

                <div className="otp-env-bar">
                    <div className="otp-env-left">
                        <Icon name="lock" size={14} />
                        <span className="mono truncate">
                            EMAIL_SENDER_OTP_KEY={maskKey(app.apiKey)}
                        </span>
                    </div>
                    <CopyButton
                        text={`EMAIL_SENDER_OTP_KEY=${app.apiKey}`}
                        label="Copy .env"
                        successMsg=".env line copied! Paste into your server .env file."
                    />
                </div>

                <div className="otp-lang-strip" role="tablist" aria-label="Code language">
                    {OTP_SNIPPET_TABS.map(l => (
                        <button
                            key={l.id}
                            type="button"
                            role="tab"
                            aria-selected={lang === l.id}
                            className={`otp-lang-pill ${lang === l.id ? "active" : ""}`}
                            onClick={() => setLang(l.id)}
                        >
                            {l.label}
                        </button>
                    ))}
                </div>

                <div className={`code otp-vscode-box ${expanded ? "is-expanded" : ""}`}>
                    <div className="code-bar otp-vscode-bar">
                        <div className="otp-vscode-title">
                            <span className="otp-dots" aria-hidden="true">
                                <i />
                                <i />
                                <i />
                            </span>
                            <span className="mono">{activeLang.file}</span>
                            <span className="otp-lang-tag">{activeLang.lang.toUpperCase()}</span>
                        </div>
                        <div className="row" style={{ gap: 6 }}>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setExpanded(e => !e)}
                            >
                                {expanded ? "Collapse" : "Expand"}
                            </button>
                            <CopyButton
                                text={activeCode}
                                label="Copy code"
                                successMsg="Safe code snippet copied (no secret key hardcoded)!"
                            />
                        </div>
                    </div>
                    <pre
                        className="code-pre"
                        data-lang={activeLang.lang}
                        style={expanded ? { maxHeight: "none" } : undefined}
                    >
                        <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
                    </pre>
                </div>
            </section>

            {/* Hosted Verify Page Card (Stripe Checkout style) */}
            <section className="adm-panel otp-hosted-banner">
                <div className="adm-panel-head" style={{ marginBottom: 0 }}>
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic blue">
                            <Icon name="globe" size={17} />
                        </span>
                        <div>
                            <h2>Hosted Co-Branded Verify Page (Ultra-Fast)</h2>
                            <p>
                                Don't want to build an OTP UI? Redirect via{" "}
                                <code>GET /session/start</code> (Zero-Proxy — works on
                                PythonAnywhere Free & all hosts) or call{" "}
                                <code>POST /session/create</code> for a ready-made{" "}
                                <b>{app.companyName} × Email Sender</b> verify page on Vercel CDN.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={launchingHosted}
                        onClick={handleLaunchHosted}
                    >
                        {launchingHosted ? (
                            <span className="spin" />
                        ) : (
                            <>
                                <Icon name="external" size={14} /> Launch Live Page
                            </>
                        )}
                    </button>
                </div>
            </section>

            {/* Live Test Playground */}
            <section className="adm-panel">
                <header className="adm-panel-head">
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic green">
                            <Icon name="terminal" size={16} />
                        </span>
                        <div>
                            <h2>Live Test Playground</h2>
                            <p>
                                Send a real co-branded OTP to your inbox or Sync DM right now to
                                test your template and verification flow.
                            </p>
                        </div>
                    </div>
                </header>

                <form className="form" onSubmit={handleTestSend}>
                    <div className="two">
                        <div className="field">
                            <label className="label" htmlFor="pg-email">
                                Recipient Email
                            </label>
                            <input
                                id="pg-email"
                                type="email"
                                className="input"
                                value={testEmail}
                                onChange={e => setTestEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="field">
                            <label className="label" htmlFor="pg-purpose">
                                Flow / Purpose
                            </label>
                            <PopSelect
                                id="pg-purpose"
                                value={testPurpose}
                                onChange={setTestPurpose}
                                title="Flow / purpose"
                                subtitle="Which kind of OTP email to test"
                                feedback={o => `Testing: ${o.label}`}
                                options={[
                                    { value: "register", label: "Register / Sign-up", desc: "New account verification", icon: "userPlus", tone: "green", disabled: !flows.register, note: "Turned off — enable it in Brand & API Key" },
                                    { value: "forgot_password", label: "Forgot Password", desc: "Verify before a password reset", icon: "key", tone: "orange", disabled: !flows.forgot_password, note: "Turned off — enable it in Brand & API Key" },
                                    { value: "login", label: "Login / 2FA", desc: "Optional second step at sign-in", icon: "lock", tone: "brand", disabled: !flows.login, note: "Turned off — optional, enable it in Brand & API Key" },
                                    { value: "verify", label: "Security Verify", desc: "Confirm sensitive actions", icon: "shieldCheck", tone: "danger", disabled: !flows.verify, note: "Turned off — enable it in Brand & API Key" }
                                ]}
                            />
                        </div>
                    </div>

                    <div className="field">
                        <label className="label" htmlFor="pg-ch">
                            Delivery Channel
                        </label>
                        <PopSelect
                            id="pg-ch"
                            value={testChannel}
                            onChange={setTestChannel}
                            options={OTP_CHANNEL_OPTIONS}
                            title="Delivery channel"
                            subtitle="Where the test code should be sent"
                            feedback={o => `Channel: ${o.label}`}
                        />
                    </div>

                    {mode === "send_only" && (
                        <div className="field">
                            <label className="label" htmlFor="pg-custom">
                                Custom OTP (Send-Only Mode)
                            </label>
                            <input
                                id="pg-custom"
                                className="input mono"
                                value={customOtp}
                                onChange={e => setCustomOtp(e.target.value)}
                                placeholder="482910"
                                maxLength={12}
                            />
                        </div>
                    )}

                    <div className="row" style={{ justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                        {lastSendRes && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                disabled={sending || resendLeft > 0}
                                onClick={handleTestSend}
                            >
                                <Icon name="refresh" size={14} />{" "}
                                {resendLeft > 0 ? `Resend in ${resendLeft}s` : "Resend OTP"}
                            </button>
                        )}
                        <button type="submit" className="btn btn-primary" disabled={sending || (mode === "managed" && resendLeft > 0)}>
                            {sending ? (
                                <span className="spin" />
                            ) : (
                                <>
                                    <Icon name="send" size={15} /> Send Test OTP
                                </>
                            )}
                        </button>
                    </div>
                </form>

                {lastSendRes && (
                    <div className="otp-pg-result">
                        <Callout tone="ok" icon="checkCircle">
                            <p>
                                Delivered via <b>{lastSendRes.channel.toUpperCase()}</b> (mode:{" "}
                                <b>{lastSendRes.mode}</b>) · Expires in{" "}
                                {lastSendRes.expiresInMinutes} min.
                            </p>
                        </Callout>

                        {lastSendRes.mode === "managed" && (
                            <form className="otp-pg-verify" onSubmit={handleTestVerify}>
                                <input
                                    className="input mono"
                                    value={verifyCode}
                                    onChange={e => setVerifyCode(e.target.value)}
                                    placeholder="Enter received OTP to test /verify"
                                />
                                <button
                                    type="submit"
                                    className="btn btn-secondary"
                                    disabled={verifying || !verifyCode.trim()}
                                >
                                    {verifying ? <span className="spin" /> : "Verify OTP"}
                                </button>
                            </form>
                        )}

                        {verifyRes?.verified && (
                            <Callout tone="ok" icon="shieldCheck">
                                <p>
                                    <b>Verified!</b> <code>{`{ verified: true }`}</code> returned
                                    and OTP consumed.
                                </p>
                            </Callout>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}

// =========================================================================
// 4. Brand Settings & Dedicated API Key Tab
// =========================================================================
function BrandKeyTab({ app, onUpdated, onDeleted, toast }) {
    const fileRef = useRef(null);
    const [showKey, setShowKey] = useState(false);
    const [confirmRotate, setConfirmRotate] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [busy, setBusy] = useState(false);

    const [companyName, setCompanyName] = useState(app.companyName);
    const [description, setDescription] = useState(app.description);
    const [domain, setDomain] = useState(app.domain);
    const [websiteUrl, setWebsiteUrl] = useState(app.websiteUrl);
    const [deliveryPolicy, setDeliveryPolicy] = useState(app.deliveryPolicy || "auto");
    const [strictDomain, setStrictDomain] = useState(Boolean(app.strictDomain));
    const [isActive, setIsActive] = useState(Boolean(app.isActive));
    const [enabledFlows, setEnabledFlows] = useState({
        ...DEFAULT_FLOWS,
        ...(app.enabledFlows || {})
    });
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(app.logoUrl);

    async function saveBrand(e) {
        e.preventDefault();
        setBusy(true);
        try {
            const fd = new FormData();
            fd.append("companyName", companyName.trim());
            fd.append("description", description.trim());
            fd.append("domain", domain.trim());
            fd.append("websiteUrl", websiteUrl.trim());
            fd.append("deliveryPolicy", deliveryPolicy);
            fd.append("strictDomain", String(strictDomain));
            fd.append("enabledFlows", JSON.stringify(enabledFlows));
            fd.append("isActive", String(isActive));
            fd.append("enabledFlows", JSON.stringify(enabledFlows));
            if (logoFile) fd.append("logo", logoFile);
            const fresh = await updateOtpApp(app._id, fd);
            onUpdated(fresh);
            setLogoFile(null);
            toast.success("Brand profile & settings updated");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleRotate() {
        setBusy(true);
        try {
            const fresh = await rotateOtpAppKey(app._id);
            onUpdated(fresh);
            setConfirmRotate(false);
            toast.success("New OTP API key generated");
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    }

    async function handleDelete() {
        setBusy(true);
        try {
            await deleteOtpApp(app._id);
            setConfirmDelete(false);
            onDeleted(app._id);
        } catch (err) {
            toast.error(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="otp-code-stack">
            <section className="adm-panel">
                <header className="adm-panel-head">
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic orange">
                            <Icon name="key" size={16} />
                        </span>
                        <div>
                            <h2>Dedicated OTP API Key</h2>
                            <p>Pass this key in the <code>x-api-key</code> header from your backend.</p>
                        </div>
                    </div>
                    <Badge tone={app.isActive ? "green" : "amber"} dot>
                        {app.isActive ? "Active" : "Paused"}
                    </Badge>
                </header>

                <div className="otp-key-vault">
                    <code className="mono truncate">
                        {showKey ? app.apiKey : maskKey(app.apiKey)}
                    </code>
                    <div className="row" style={{ gap: 6 }}>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setShowKey(s => !s)}
                        >
                            <Icon name={showKey ? "eyeOff" : "eye"} size={14} />
                            {showKey ? "Hide" : "Reveal"}
                        </button>
                        <CopyButton
                            text={app.apiKey}
                            label="Copy"
                            successMsg="OTP API Key copied!"
                        />
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setConfirmRotate(true)}
                        >
                            <Icon name="refresh" size={14} /> Rotate
                        </button>
                    </div>
                </div>
            </section>

            <section className="adm-panel">
                <header className="adm-panel-head">
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic blue">
                            <Icon name="sliders" size={16} />
                        </span>
                        <div>
                            <h2>Brand Profile & Security Policy</h2>
                            <p>Update your logo, domain, or Sync delivery preferences anytime.</p>
                        </div>
                    </div>
                </header>

                <form className="form" onSubmit={saveBrand}>
                    <div className="otp-logo-upload">
                        <div className="otp-logo-slot">
                            <img src={logoPreview} alt={app.companyName} />
                        </div>
                        <div>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => fileRef.current?.click()}
                            >
                                <Icon name="camera" size={14} /> Replace Logo
                            </button>
                            <input
                                ref={fileRef}
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    setLogoFile(f);
                                    setLogoPreview(URL.createObjectURL(f));
                                }}
                            />
                        </div>
                    </div>

                    <div className="two">
                        <div className="field">
                            <label className="label">Company / App Name</label>
                            <input
                                className="input"
                                value={companyName}
                                onChange={e => setCompanyName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="field">
                            <label className="label">Domain</label>
                            <input
                                className="input"
                                value={domain}
                                onChange={e => setDomain(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="field">
                        <label className="label">Website URL</label>
                        <input
                            type="url"
                            className="input"
                            value={websiteUrl}
                            onChange={e => setWebsiteUrl(e.target.value)}
                            required
                        />
                    </div>

                    <div className="field">
                        <label className="label">Description</label>
                        <textarea
                            className="textarea"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            required
                        />
                    </div>

                    <div className="two">
                        <div className="field">
                            <label className="label">Delivery Policy</label>
                            <PopSelect
                                value={deliveryPolicy}
                                onChange={setDeliveryPolicy}
                                options={DELIVERY_POLICY_OPTIONS}
                                title="Delivery policy"
                                subtitle="How the code reaches your users"
                                feedback={o => `Delivery policy: ${o.label}`}
                            />
                        </div>
                        <div className="field">
                            <label className="label">Status & Security</label>
                            <label className="otp-check-row">
                                <input
                                    type="checkbox"
                                    checked={isActive}
                                    onChange={e => setIsActive(e.target.checked)}
                                />
                                <span>App is active (accepting API requests)</span>
                            </label>
                            <label className="otp-check-row" style={{ marginTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={strictDomain}
                                    onChange={e => setStrictDomain(e.target.checked)}
                                />
                                <span>Restrict browser Origin to {domain}</span>
                            </label>
                        </div>
                    </div>

                    <div className="field">
                        <label className="label">
                            Enabled OTP Flows <small>(Turn Login OTP on only if your app needs it)</small>
                        </label>
                        <div className="adm-choice-grid">
                            {FLOW_CARDS.map(fc => {
                                const on = Boolean(enabledFlows[fc.id]);
                                return (
                                    <button
                                        key={fc.id}
                                        type="button"
                                        className={`adm-choice-card ${on ? "active" : ""}`}
                                        onClick={() =>
                                            setEnabledFlows(f => ({ ...f, [fc.id]: !f[fc.id] }))
                                        }
                                    >
                                        <div className="adm-choice-txt">
                                            <b>
                                                {fc.label}{" "}
                                                {fc.optional && (
                                                    <span className="otp-opt-badge">Optional</span>
                                                )}
                                            </b>
                                            <small>{fc.sub}</small>
                                        </div>
                                        <span className="adm-choice-check">
                                            {on && <Icon name="check" size={13} strokeWidth={3} />}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="row between">
                        <button
                            type="button"
                            className="btn btn-danger-outline"
                            onClick={() => setConfirmDelete(true)}
                        >
                            <Icon name="trash" size={15} /> Delete App
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={busy}>
                            {busy ? <span className="spin" /> : "Save Changes"}
                        </button>
                    </div>
                </form>
            </section>

            <ConfirmModal
                open={confirmRotate}
                title="Rotate OTP API Key?"
                confirmLabel="Rotate key"
                busy={busy}
                text="Your old OTP API key will stop working immediately. Update your app's environment variable after rotating."
                onConfirm={handleRotate}
                onCancel={() => setConfirmRotate(false)}
            />

            <ConfirmModal
                open={confirmDelete}
                danger
                title={`Delete ${app.companyName}?`}
                confirmLabel="Delete app"
                busy={busy}
                text="This permanently deletes this OTP app, its API key, template, and OTP logs."
                onConfirm={handleDelete}
                onCancel={() => setConfirmDelete(false)}
            />
        </div>
    );
}

// =========================================================================
// 5. Logs & Analytics Tab
// =========================================================================
function LogsStatsTab({ app }) {
    const { data, loading, error, reload } = useAsync(
        signal => getOtpAppLogs(app._id, signal),
        [app._id]
    );

    const stats = data?.stats || app.stats || {};
    const items = data?.items || [];

    return (
        <div className="otp-code-stack">
            <section className="adm-mini-kpis">
                <div className="adm-mini-kpi">
                    <span className="adm-kpi-ic tone-blue">
                        <Icon name="send" size={17} />
                    </span>
                    <div>
                        <small>Total Sent</small>
                        <b><CountUp value={stats.totalSent || 0} /></b>
                    </div>
                </div>
                <div className="adm-mini-kpi">
                    <span className="adm-kpi-ic tone-green">
                        <Icon name="checkCircle" size={17} />
                    </span>
                    <div>
                        <small>Verified</small>
                        <b><CountUp value={stats.totalVerified || 0} /></b>
                    </div>
                </div>
                <div className="adm-mini-kpi">
                    <span className="adm-kpi-ic tone-cyan">
                        <Icon name="bolt" size={17} />
                    </span>
                    <div>
                        <small>Sync / Email</small>
                        <b>
                            {fmtNum(stats.syncSent || 0)} / {fmtNum(stats.emailSent || 0)}
                        </b>
                    </div>
                </div>
                <div className="adm-mini-kpi">
                    <span className="adm-kpi-ic tone-red">
                        <Icon name="alert" size={17} />
                    </span>
                    <div>
                        <small>Failed</small>
                        <b><CountUp value={stats.totalFailed || 0} /></b>
                    </div>
                </div>
            </section>

            <section className="adm-panel adm-panel-flush">
                <div className="adm-toolbar">
                    <div>
                        <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>Recent OTP Activity</h2>
                        <small className="muted">Latest 40 OTP deliveries and verifications</small>
                    </div>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={reload}
                        disabled={loading}
                    >
                        <Icon name="refresh" size={14} /> Refresh
                    </button>
                </div>

                {loading && !data ? (
                    <div className="card-body col">
                        {[0, 1, 2].map(i => (
                            <Skeleton key={i} h={46} />
                        ))}
                    </div>
                ) : error && !data ? (
                    <ErrorState message={error} onRetry={reload} />
                ) : items.length === 0 ? (
                    <Empty
                        icon="sparkles"
                        title="No OTPs sent yet"
                        text="Use the Test Playground or integrate the API into your app to see live logs here."
                    />
                ) : (
                    <div className="table-wrap">
                        <table className="table stack">
                            <thead>
                                <tr>
                                    <th>Recipient</th>
                                    <th>Mode</th>
                                    <th>Channel</th>
                                    <th>Status</th>
                                    <th>Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map(l => (
                                    <tr key={l._id}>
                                        <td className="cell-main">
                                            <b className="truncate">{l.email}</b>
                                            <small className="muted" style={{ display: "block" }}>
                                                Purpose: {l.purpose}
                                            </small>
                                        </td>
                                        <td data-label="Mode">
                                            <Badge tone="blue">
                                                {l.mode === "managed" ? "Managed" : "Send-Only"}
                                            </Badge>
                                        </td>
                                        <td data-label="Channel">
                                            <Badge tone={l.channel === "sync" ? "green" : ""}>
                                                {l.channel === "sync" ? "Sync DM" : "Email"}
                                            </Badge>
                                        </td>
                                        <td data-label="Status">
                                            <Badge
                                                tone={
                                                    l.status === "verified"
                                                        ? "green"
                                                        : l.status === "failed"
                                                          ? "red"
                                                          : "amber"
                                                }
                                                dot
                                            >
                                                {l.status}
                                            </Badge>
                                        </td>
                                        <td data-label="Time" className="nowrap muted">
                                            {timeAgo(l.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}
