import SyncThemeBadge from "./components/SyncThemeBadge.jsx";
import SyncDmLivePreview from "./components/SyncDmLivePreview.jsx";
import { Link } from "react-router-dom";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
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
import { copyToClipboard, fmtNum, maskKey, timeAgo } from "../../lib/format";
import {
    DISMISS_KEYS,
    HOST_STATUS_META,
    HOST_STORAGE_KEY,
    LANG_STORAGE_KEY,
    OTP_MODES,
    getHostProfile,
    getRecommendedTransport,
    readStored,
    writeStored
} from "../../lib/hostProfiles";
import HostPickerSheet from "./components/HostPickerSheet";
import ModeSelector from "./components/ModeSelector";
import LanguageSheet from "./components/LanguageSheet";
import EndpointField from "./components/EndpointField";
import HostTestSheet from "./components/HostTestSheet";
import SmartHelperModals from "./components/SmartHelperModals";
import LivePlaygroundAccordion from "./components/LivePlaygroundAccordion";
import { getCachedThemeCatalogue, loadThemeCatalogue, subscribeThemeCatalogue } from "../../lib/themeCatalogue.js";
import SyncVerificationCard from "./components/SyncVerificationCard.jsx";
import LogoCropModal from "./components/LogoCropModal.jsx";
import logoMark from "../../assets/logo-mark.png";
import { renderThemeHtml, renderThemeHtmlRemote } from "../../lib/emailThemes";
import { FLOW_META, FROM_NAME_OPTIONS } from "../../lib/otpFlowMeta";
import {
    DELIVERY_POLICY_OPTIONS,
    EXPIRY_OPTIONS,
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
    // Pre-fetch theme catalog — preview renders in the right colors immediately when opening the Template tab
    useEffect(() => {
        loadThemeCatalogue();
    }, []);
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
    const [cropRawFile, setCropRawFile] = useState(null);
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
        e.target.value = "";
        if (!f) return;
        if (!f.type.startsWith("image/")) {
            return toast.error("Please select an image file (PNG, JPG, WebP)");
        }
        if (f.size > 5 * 1024 * 1024) {
            return toast.error("Logo image must be 5 MB or smaller");
        }
        setCropRawFile(f);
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

                <LogoCropModal
                    file={cropRawFile}
                    onCancel={() => setCropRawFile(null)}
                    onApply={cropped => {
                        setLogoFile(cropped);
                        setLogoPreview(URL.createObjectURL(cropped));
                        setCropRawFile(null);
                    }}
                />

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
// "Enter custom name" box at the bottom of the Sender name popup (separate component so state isn't lost when popup closes)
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

// Rendered Email preview cache — avoids reloading when switching tabs or returning to the same theme
const remoteHtmlCache = new Map();

function TemplateStudioTab({ app, onUpdated, toast }) {
    const t0 = app.template || {};
    const [theme, setTheme] = useState(t0.theme || "modern");
    const [syncDm, setSyncDm] = useState(() => ({
        theme: t0.syncDm?.theme || "",
        kicker: t0.syncDm?.kicker || "",
        headline: t0.syncDm?.headline || "",
        intro: t0.syncDm?.intro || "",
        footerNote: t0.syncDm?.footerNote || "",
        showCta: t0.syncDm?.showCta !== false
    }));
    // Instant from catalog cache (memory/localStorage); fetches latest version in the background
    const [catalogue, setCatalogue] = useState(() => getCachedThemeCatalogue());
    const [themeUrlReady, setThemeUrlReady] = useState(
        () =>
            Boolean(getCachedThemeCatalogue()?.themeServiceUrl) ||
            Boolean(String(import.meta.env.VITE_THEME_SERVICE_URL || "").trim())
    );
    useEffect(() => {
        let alive = true;
        const unsub = subscribeThemeCatalogue(c => alive && setCatalogue(c));
        loadThemeCatalogue().then(c => {
            if (!alive) return;
            if (c?.themes?.length) setCatalogue(c);
            setThemeUrlReady(true);
        });
        return () => {
            alive = false;
            unsub();
        };
    }, []);
    const syncThemes = catalogue?.themes || [];
    const themeServiceUrl =
        catalogue?.themeServiceUrl ||
        String(import.meta.env.VITE_THEME_SERVICE_URL || "").trim().replace(/\/+$/, "");
    const mergedThemeOptions = useMemo(() => {
        if (!syncThemes.length) return THEME_OPTIONS;
        const known = new Set(THEME_OPTIONS.map(o => o.value));
        const extra = syncThemes
            .filter(t => t.id && !known.has(t.id) && t.status !== "deleted")
            .map(t => ({
                value: t.id,
                label: t.label || t.id,
                hint: t.desc || t.tag || "Synced from Sync Theme Registry",
                badge: t.tag || "Sync"
            }));
        return extra.length ? [...THEME_OPTIONS, ...extra] : THEME_OPTIONS;
    }, [syncThemes]);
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
                syncDm,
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

    const isDarkPreview = ["dark", "neon", "terminal", "aurora", "tech", "gaming", "crypto", "realestate"].includes(theme);
    const [frameHeight, setFrameHeight] = useState(660);
    const previewCtx = useMemo(
        () => ({
            company: app.companyName,
            domain: app.domain,
            website: app.websiteUrl,
            logo: app.logoUrl,
            senderLogo: logoMark,
            join: "/handshake-badge.png",
            accent: accentColor,
            headline: interp(headline, vars),
            body: interp(bodyText, vars),
            cta: ctaLabel.trim() ? interp(ctaLabel, vars) : "",
            codeLabel: meta?.codeLabel || "One-time verification code",
            badge: meta?.badge || "",
            note: meta?.note || "",
            otp: sampleOtp,
            mins: Number(expiryMinutes) || 5,
            support: supportEmail.trim(),
            subject: interp(subject, vars),
            preheader: ""
        }),
        [
            app.companyName,
            app.domain,
            app.websiteUrl,
            app.logoUrl,
            accentColor,
            headline,
            bodyText,
            ctaLabel,
            meta?.codeLabel,
            meta?.badge,
            meta?.note,
            sampleOtp,
            expiryMinutes,
            supportEmail,
            subject
        ]
    );
    const fallbackPreviewHtml = useMemo(
        () => renderThemeHtml(theme, previewCtx),
        [theme, previewCtx]
    );
    // Remote (actual design) HTML — cached by theme+content key; retains previous real preview while loading
    const [remotePreviewHtml, setRemotePreviewHtml] = useState("");
    const [remoteFailed, setRemoteFailed] = useState(false);
    const [remoteLoading, setRemoteLoading] = useState(false);
    useEffect(() => {
        if (!themeUrlReady) return;
        if (!themeServiceUrl) {
            setRemotePreviewHtml("");
            setRemoteFailed(true);
            setRemoteLoading(false);
            return;
        }
        const cacheKey = `${themeServiceUrl}|${theme}|${JSON.stringify(previewCtx)}`;
        const hit = remoteHtmlCache.get(cacheKey);
        if (hit) {
            setRemotePreviewHtml(hit);
            setRemoteFailed(false);
            setRemoteLoading(false);
            return;
        }
        let cancelled = false;
        setRemoteLoading(true);
        // No debounce on initial load (fetches immediately); 200ms debounce while typing
        const timer = setTimeout(
            async () => {
                let html = "";
                for (let attempt = 0; attempt < 2 && !html && !cancelled; attempt++) {
                    html = await renderThemeHtmlRemote(theme, previewCtx, {
                        baseUrl: themeServiceUrl,
                        timeoutMs: 12000,
                        strict: true
                    }).catch(() => "");
                }
                if (cancelled) return;
                if (html) {
                    if (remoteHtmlCache.size > 60) remoteHtmlCache.clear();
                    remoteHtmlCache.set(cacheKey, html);
                    setRemotePreviewHtml(html);
                    setRemoteFailed(false);
                } else {
                    setRemoteFailed(true);
                }
                setRemoteLoading(false);
            },
            remotePreviewHtml ? 200 : 0
        );
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [theme, previewCtx, themeServiceUrl, themeUrlReady]);
    // Do not show the generic fallback while the actual design is loading; use it only after all attempts fail.
    const previewHtml = remotePreviewHtml || (remoteFailed ? fallbackPreviewHtml : "");
    const previewPending = !previewHtml;

    const handleFrameLoad = e => {
        try {
            const doc = e.currentTarget?.contentDocument;
            const h = doc?.documentElement?.scrollHeight || doc?.body?.scrollHeight;
            if (h && Number.isFinite(h)) {
                setFrameHeight(Math.max(520, Math.min(1100, h + 8)));
            }
        } catch {
            /* ignore cross-origin */
        }
    };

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

                        <div className="otp-email-iframe-wrap">
                            {(previewPending || remoteLoading) && (
                                <div className="otp-email-loading" aria-live="polite">
                                    <span className="spin" /> Loading theme preview…
                                </div>
                            )}
                            <iframe
                                title="Live OTP email preview"
                                className="otp-email-iframe"
                                srcDoc={previewHtml || "<!DOCTYPE html><html><body style=\"margin:0;background:transparent\"></body></html>"}
                                sandbox="allow-same-origin"
                                onLoad={handleFrameLoad}
                                style={{ height: frameHeight }}
                            />
                        </div>
                    </div>
                ) : (
                    <SyncDmLivePreview
                        app={app}
                        themeId={theme}
                        syncThemes={syncThemes}
                        sampleOtp={sampleOtp}
                        expiryMinutes={expiryMinutes}
                        headline={headline}
                        bodyText={bodyText}
                        ctaLabel={ctaLabel}
                        kickerDefault={
                            String(meta?.badge || "").replace(/^[^A-Za-z0-9]+/, "").trim() ||
                            "VERIFICATION"
                        }
                        codeLabelDefault={meta?.codeLabel || "VERIFICATION CODE"}
                        footerDefault={meta?.note || ""}
                        syncDm={syncDm}
                        onChangeSyncDm={setSyncDm}
                    />
                )}
        </>
    );

    return (
        <div className="otp-studio-grid">
            {/* Left: Editor */}
            <form className="adm-panel form otp-form-clean" onSubmit={handleSave}>
                {/* 1) Email content */}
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

                {/* 2) Appearance */}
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
                            options={mergedThemeOptions}
                            title="Email theme"
                            subtitle="Changes the header and background"
                            feedback={o => `Theme: ${o.label} — see it in Preview`}
                        />
                        <SyncThemeBadge themeId={theme} />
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

                {/* 3) Sender & code */}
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

                {/* Desktop save button */}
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

                {/* Sticky bottom bar on mobile */}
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

            {/* Same preview in popup when tapping Preview button on mobile */}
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
    const flows = useMemo(
        () => ({ ...DEFAULT_FLOWS, ...(app.enabledFlows || {}) }),
        [app.enabledFlows]
    );
    const firstEnabled =
        ["register", "forgot_password", "verify", "login"].find(k => flows[k]) || "register";

    // Host registry & first-visit popup state
    const [hostId, setHostId] = useState(() => readStored(HOST_STORAGE_KEY, null));
    const hostProfile = useMemo(() => getHostProfile(hostId), [hostId]);
    const [hostPickerOpen, setHostPickerOpen] = useState(
        () => !readStored(HOST_STORAGE_KEY, null)
    );
    const [testSheetOpen, setTestSheetOpen] = useState(false);

    const [mode, setMode] = useState("hosted"); // hosted | managed | send_only
    const [hostedTransport, setHostedTransport] = useState(() =>
        getRecommendedTransport(getHostProfile(readStored(HOST_STORAGE_KEY, null)))
    );
    const [flow, setFlow] = useState(firstEnabled);
    const [lang, setLang] = useState(() => {
        const saved = readStored(LANG_STORAGE_KEY, null);
        if (saved && OTP_SNIPPET_TABS.some(t => t.id === saved)) return saved;
        return getHostProfile(readStored(HOST_STORAGE_KEY, null))?.defaultLang || "node";
    });
    const endpoint = OTP_API_BASE; // Fixed endpoint — cannot be edited
    const [togglingFlow, setTogglingFlow] = useState(false);

    // Smart helper popup & progress header triggers
    const [wrongTransportOpen, setWrongTransportOpen] = useState(false);
    const [flowWarnKey, setFlowWarnKey] = useState(null);
    const [envWarnOpen, setEnvWarnOpen] = useState(false);
    const [openModeTrigger, setOpenModeTrigger] = useState(false);
    const [openLangTrigger, setOpenLangTrigger] = useState(false);
    const codeSectionRef = useRef(null);

    // .env reveal + copy + accordion state
    const [revealEnv, setRevealEnv] = useState(false);
    const [envCopied, setEnvCopied] = useState(false);
    const [copiedOnce, setCopiedOnce] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [hostedOpen, setHostedOpen] = useState(false);

    // Live Playground state
    const [testEmail, setTestEmail] = useState(userEmail);
    const [testPurpose, setTestPurpose] = useState(firstEnabled);
    const effectiveTestPurpose = flows[testPurpose] ? testPurpose : firstEnabled;
    const [testChannel, setTestChannel] = useState("auto");
    const [customOtp, setCustomOtp] = useState("");
    const [verifyCode, setVerifyCode] = useState("");
    const [sending, setSending] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [launchingHosted, setLaunchingHosted] = useState(false);
    const [resendLeft, setResendLeft] = useState(0);
    const [lastSendRes, setLastSendRes] = useState(null);
    const [verifyRes, setVerifyRes] = useState(null);

    useEffect(() => {
        if (resendLeft <= 0) return;
        const id = setTimeout(() => setResendLeft(s => s - 1), 1000);
        return () => clearTimeout(id);
    }, [resendLeft]);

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
            return true;
        } catch (err) {
            toast.error(err.message);
            return false;
        } finally {
            setTogglingFlow(false);
        }
    }

    function handleSelectHost(profile) {
        const isFirstPick = !hostId;
        setHostId(profile.id);
        writeStored(HOST_STORAGE_KEY, profile.id);
        const recTransport = getRecommendedTransport(profile);
        setHostedTransport(recTransport);
        if (isFirstPick || !readStored(LANG_STORAGE_KEY, null)) {
            setLang(profile.defaultLang || "node");
        }
        toast.tap(
            `Hosting: ${profile.name} (${recTransport === "zero_proxy" ? "Zero-Proxy" : "Standard API"})`
        );
    }

    function handleRequestTransportChange(nextTransport) {
        if (
            nextTransport === "standard" &&
            hostProfile?.status === "zero_proxy" &&
            readStored(DISMISS_KEYS.wrongTransport) !== "1"
        ) {
            setWrongTransportOpen(true);
            return;
        }
        setHostedTransport(nextTransport);
        toast.tap(
            nextTransport === "zero_proxy"
                ? "Switched to Zero-Proxy"
                : "Switched to Standard Server API"
        );
    }

    function handleSelectLang(nextLang) {
        setLang(nextLang);
        writeStored(LANG_STORAGE_KEY, nextLang);
        const label = OTP_SNIPPET_TABS.find(t => t.id === nextLang)?.label || nextLang;
        toast.tap(`Language: ${label}`);
    }

    function handleSelectFlow(nextFlow) {
        setFlow(nextFlow);
        const opt = OTP_FLOW_OPTIONS.find(x => x.id === nextFlow);
        const isOff = nextFlow !== "resend" && !flows[opt?.apiPurpose];
        if (!isOff && nextFlow !== "resend" && opt?.apiPurpose) {
            setTestPurpose(opt.apiPurpose);
        }
        if (isOff && readStored(DISMISS_KEYS.flowDisabled) !== "1") {
            setFlowWarnKey(nextFlow);
        }
    }

    async function handleCopyEnv() {
        const ok = await copyToClipboard(`EMAIL_SENDER_OTP_KEY=${app.apiKey}`);
        if (!ok) {
            toast.error("Couldn't copy. Select the key and copy it manually.");
            return;
        }
        setEnvCopied(true);
        setCopiedOnce(true);
        toast.success(".env line copied!");
        setTimeout(() => setEnvCopied(false), 1600);
        if (readStored(DISMISS_KEYS.envCopied) !== "1") setEnvWarnOpen(true);
    }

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
    const deferredCode = useDeferredValue(activeCode);
    const isHighlighting = deferredCode !== activeCode;
    const highlightedHtml = useMemo(
        () => highlight(deferredCode, activeLang.lang),
        [deferredCode, activeLang.lang]
    );

    const flowPopOptions = useMemo(() => {
        const flowIcons = {
            register: { icon: "userPlus", tone: "green" },
            forgot_password: { icon: "key", tone: "orange" },
            login: { icon: "lock", tone: "brand" },
            resend: { icon: "refresh", tone: "brand" },
            verify: { icon: "shieldCheck", tone: "danger" }
        };
        return OTP_FLOW_OPTIONS.map(f => {
            const isOff = f.id !== "resend" && !flows[f.apiPurpose];
            const tag = isOff ? " (Off)" : f.optional ? " (Optional)" : "";
            const meta = flowIcons[f.id] || { icon: "code", tone: "brand" };
            return {
                value: f.id,
                label: `${f.label}${tag}`,
                desc: isOff ? `${f.title} — currently OFF for ${app.companyName}` : f.title,
                icon: meta.icon,
                tone: meta.tone
            };
        });
    }, [flows, app.companyName]);

    const currentModeMeta = OTP_MODES.find(m => m.id === mode) || OTP_MODES[0];
    const hostStatusMeta = hostProfile
        ? HOST_STATUS_META[hostProfile.status] || HOST_STATUS_META.zero_proxy
        : null;

    async function handleLaunchHosted() {
        setLaunchingHosted(true);
        try {
            const res = await createTestOtpSession(app._id, {
                email: testEmail.trim() || userEmail,
                purpose: effectiveTestPurpose
            });
            const origin = endpoint.replace(/\/api\/v1\/otp\/?$/i, "").replace(/\/+$/, "");
            window.open(`${origin}/verify.html?s=${res.sessionId}`, "_blank", "noopener,noreferrer");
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
                purpose: effectiveTestPurpose
            });
            setLastSendRes(res);
            setCopiedOnce(true);
            setResendLeft(res.resendAfterSeconds || 30);
            toast.success(
                res.channel === "sync"
                    ? `Test ${effectiveTestPurpose} OTP sent via Sync DM!`
                    : `Test ${effectiveTestPurpose} OTP sent via Email!`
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
                purpose: lastSendRes?.purpose || effectiveTestPurpose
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
            {/* Hosting chip + self-test button */}
            <div className="otp-host-bar">
                <button
                    type="button"
                    className={`otp-host-chip ${hostStatusMeta ? `t-${hostStatusMeta.tone}` : ""}`}
                    onClick={() => setHostPickerOpen(true)}
                >
                    <span className="otp-host-chip-ic" aria-hidden="true">
                        <Icon name={hostStatusMeta ? hostStatusMeta.icon : "globe"} size={14} />
                    </span>
                    <span className="otp-host-chip-txt truncate">
                        <b>Hosting:</b> {hostProfile ? hostProfile.name : "Not selected"}
                    </span>
                    <span className="otp-host-chip-act">change</span>
                </button>
                <button
                    type="button"
                    className="btn btn-ghost btn-sm otp-tap-target"
                    onClick={() => setTestSheetOpen(true)}
                >
                    <Icon name="radar" size={14} /> Test my host
                </button>
            </div>

            {/* Progress header: 1 Host → 2 Mode → 3 Language → 4 Copy & test */}
            <nav className="otp-progress-bar" aria-label="Setup steps">
                <button
                    type="button"
                    className={`otp-prog-step ${hostProfile ? "is-done" : "is-active"}`}
                    onClick={() => setHostPickerOpen(true)}
                >
                    <span className="otp-prog-num">{hostProfile ? <Icon name="check" size={12} strokeWidth={3} /> : "1"}</span>
                    <span className="otp-prog-txt">
                        <b>Host</b>
                        <small>{hostProfile ? hostProfile.name : "Choose"}</small>
                    </span>
                </button>
                <span className="otp-prog-sep" aria-hidden="true"><Icon name="chevronRight" size={14} /></span>
                <button
                    type="button"
                    className="otp-prog-step is-done"
                    onClick={() => setOpenModeTrigger(true)}
                >
                    <span className="otp-prog-num"><Icon name="check" size={12} strokeWidth={3} /></span>
                    <span className="otp-prog-txt">
                        <b>Mode</b>
                        <small>{currentModeMeta.label}</small>
                    </span>
                </button>
                <span className="otp-prog-sep" aria-hidden="true"><Icon name="chevronRight" size={14} /></span>
                <button
                    type="button"
                    className="otp-prog-step is-done"
                    onClick={() => setOpenLangTrigger(true)}
                >
                    <span className="otp-prog-num"><Icon name="check" size={12} strokeWidth={3} /></span>
                    <span className="otp-prog-txt">
                        <b>Language</b>
                        <small>{activeLang.label}</small>
                    </span>
                </button>
                <span className="otp-prog-sep" aria-hidden="true"><Icon name="chevronRight" size={14} /></span>
                <button
                    type="button"
                    className={`otp-prog-step ${copiedOnce ? "is-done" : ""}`}
                    onClick={() =>
                        codeSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                >
                    <span className="otp-prog-num">{copiedOnce ? <Icon name="check" size={12} strokeWidth={3} /> : "4"}</span>
                    <span className="otp-prog-txt">
                        <b>Copy &amp; test</b>
                        <small>{copiedOnce ? "Ready" : "Snippet"}</small>
                    </span>
                </button>
            </nav>

            {/* Main setup & code panel */}
            <section className="adm-panel otp-code-panel">
                <ModeSelector
                    mode={mode}
                    onChangeMode={setMode}
                    hostedTransport={hostedTransport}
                    onRequestTransportChange={handleRequestTransportChange}
                    externalOpen={openModeTrigger}
                    onExternalOpenHandled={() => setOpenModeTrigger(false)}
                />

                <EndpointField endpoint={endpoint} />

                <div className="otp-picker-row">
                    <div className="field" style={{ margin: 0 }}>
                        <label className="label" style={{ marginBottom: 6 }}>
                            Language / Framework
                        </label>
                        <LanguageSheet
                            value={lang}
                            onChange={handleSelectLang}
                            externalOpen={openLangTrigger}
                            onExternalOpenHandled={() => setOpenLangTrigger(false)}
                        />
                    </div>
                    <div className="field" style={{ margin: 0 }}>
                        <label className="label" htmlFor="otp-flow-select" style={{ marginBottom: 6 }}>
                            Use-Case Flow
                        </label>
                        <PopSelect
                            id="otp-flow-select"
                            value={flow}
                            onChange={handleSelectFlow}
                            options={flowPopOptions}
                            title="Choose use-case flow"
                            subtitle="Login / 2FA is optional — enable or disable anytime"
                            feedback={o => `Flow: ${o.label}`}
                        />
                    </div>
                </div>

                {/* .env bar — masked key, reveal toggle, and Copy .env */}
                <div className="otp-env-bar">
                    <div className="otp-env-left">
                        <Icon name="lock" size={14} />
                        <span className="mono truncate">
                            EMAIL_SENDER_OTP_KEY={revealEnv ? app.apiKey : maskKey(app.apiKey)}
                        </span>
                    </div>
                    <div className="otp-env-actions">
                        <button
                            type="button"
                            className="btn-icon otp-tap-target"
                            onClick={() => setRevealEnv(r => !r)}
                            aria-label={revealEnv ? "Hide API key" : "Reveal API key"}
                            title={revealEnv ? "Hide API key" : "Reveal API key"}
                        >
                            <Icon name={revealEnv ? "eyeOff" : "eye"} size={15} />
                        </button>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm otp-tap-target"
                            onClick={handleCopyEnv}
                        >
                            <Icon name={envCopied ? "check" : "copy"} size={14} />{" "}
                            {envCopied ? "Copied" : "Copy .env"}
                        </button>
                    </div>
                </div>

                {/* Code box for the selected language only */}
                <div
                    ref={codeSectionRef}
                    className={`code otp-vscode-box ${expanded ? "is-expanded" : "is-collapsed"}`}
                >
                    <div className="code-bar otp-vscode-bar">
                        <div className="otp-vscode-title">
                            <span className="otp-dots" aria-hidden="true">
                                <i /><i /><i />
                            </span>
                            <span className="mono truncate">{activeLang.file}</span>
                            <span className="otp-lang-tag">{activeLang.lang.toUpperCase()}</span>
                        </div>
                        <div className="row" style={{ gap: 6 }}>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm otp-tap-target"
                                onClick={() => setExpanded(e => !e)}
                            >
                                {expanded ? "Collapse" : "Expand"}
                            </button>
                            <span onClick={() => setCopiedOnce(true)}>
                                <CopyButton
                                    text={activeCode}
                                    label="Copy code"
                                    successMsg="Safe code snippet copied (no secret key hardcoded)!"
                                />
                            </span>
                        </div>
                    </div>

                    <div className="otp-code-body">
                        {isHighlighting ? (
                            <div className="otp-code-skel" aria-busy="true" aria-label="Highlighting snippet">
                                <Skeleton h={14} w="62%" />
                                <Skeleton h={14} w="88%" />
                                <Skeleton h={14} w="75%" />
                                <Skeleton h={14} w="54%" />
                                <Skeleton h={14} w="82%" />
                            </div>
                        ) : (
                            <pre
                                className="code-pre otp-code-stable"
                                data-lang={activeLang.lang}
                                style={expanded ? { maxHeight: "none" } : undefined}
                            >
                                <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
                            </pre>
                        )}
                        {!expanded && (
                            <div className="otp-code-fade">
                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm otp-tap-target"
                                    onClick={() => setExpanded(true)}
                                >
                                    <Icon name="chevronDown" size={14} /> Show full code
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Hosted Co-Branded Verify Page — collapsed accordion by default */}
            <section className={`adm-panel otp-accordion ${hostedOpen ? "is-open" : ""}`}>
                <button
                    type="button"
                    className="otp-acc-head"
                    aria-expanded={hostedOpen}
                    aria-controls="otp-hosted-acc-body"
                    onClick={() => setHostedOpen(o => !o)}
                >
                    <div className="adm-panel-title">
                        <span className="adm-panel-ic blue">
                            <Icon name="globe" size={17} />
                        </span>
                        <div>
                            <h2>Hosted Co-Branded Verify Page</h2>
                            <p>Try your ready-made {app.companyName} × Email Sender verify page</p>
                        </div>
                    </div>
                    <Icon name="chevronDown" size={18} className="otp-acc-chev" />
                </button>
                {hostedOpen && (
                    <div id="otp-hosted-acc-body" className="otp-acc-body">
                        <p className="otp-acc-copy">
                            Don&apos;t want to build an OTP UI? Redirect via{" "}
                            <code>GET /session/start</code> (Zero-Proxy — works on all hosts) or
                            call <code>POST /session/create</code> for a ready-made{" "}
                            <b>{app.companyName} × Email Sender</b> verify page on Vercel CDN.
                        </p>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm otp-tap-target"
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
                )}
            </section>

            <SyncVerificationCard app={app} defaultLang={lang} onUpdated={onUpdated} />

            {/* Live Test Playground — collapsed accordion by default */}
            <LivePlaygroundAccordion
                mode={mode}
                flows={flows}
                testEmail={testEmail}
                onChangeTestEmail={setTestEmail}
                testPurpose={effectiveTestPurpose}
                onChangeTestPurpose={setTestPurpose}
                testChannel={testChannel}
                onChangeTestChannel={setTestChannel}
                customOtp={customOtp}
                onChangeCustomOtp={setCustomOtp}
                verifyCode={verifyCode}
                onChangeVerifyCode={setVerifyCode}
                sending={sending}
                verifying={verifying}
                resendLeft={resendLeft}
                lastSendRes={lastSendRes}
                verifyRes={verifyRes}
                onSend={handleTestSend}
                onVerify={handleTestVerify}
            />

            {/* Updated 3-Step Quick Guide */}
            <section className="otp-guide-grid">
                <div className="otp-guide-step">
                    <span className="otp-step-n">1</span>
                    <div>
                        <b>Pick your host</b>
                        <p>
                            Free hosts with outbound blocks auto-use <b>Zero-Proxy</b> (signed
                            browser/redirect flow). Render, Railway, Vercel &amp; VPS use Standard API.
                        </p>
                    </div>
                </div>
                <div className="otp-guide-step">
                    <span className="otp-step-n">2</span>
                    <div>
                        <b>Pick mode &amp; language</b>
                        <p>
                            Choose Hosted Verify, Managed OTP, or Send-Only, then select your
                            stack from 13 ready-made snippets.
                        </p>
                    </div>
                </div>
                <div className="otp-guide-step">
                    <span className="otp-step-n">3</span>
                    <div>
                        <b>Copy code &amp; test</b>
                        <p>
                            Save your key in <code>.env</code>, paste the snippet, and verify real
                            Sync or Email delivery in the Live Playground.
                        </p>
                    </div>
                </div>
            </section>

            {/* Popup sheets */}
            <HostPickerSheet
                open={hostPickerOpen}
                onClose={() => setHostPickerOpen(false)}
                selectedHostId={hostId}
                onSelectHost={handleSelectHost}
                onOpenTestSheet={() => setTestSheetOpen(true)}
            />
            <HostTestSheet
                open={testSheetOpen}
                onClose={() => setTestSheetOpen(false)}
                endpoint={endpoint}
                onSwitchZeroProxy={() => {
                    setHostedTransport("zero_proxy");
                    toast.success("Switched to Zero-Proxy — works on all hosts!");
                }}
            />
            <SmartHelperModals
                appName={app.companyName}
                hostProfile={hostProfile}
                wrongTransportOpen={wrongTransportOpen}
                onCloseWrongTransport={() => setWrongTransportOpen(false)}
                onApplyTransport={next => {
                    setHostedTransport(next);
                    toast.tap(
                        next === "zero_proxy" ? "Kept Zero-Proxy" : "Switched to Standard Server API"
                    );
                }}
                flowWarnKey={flowWarnKey}
                onCloseFlowWarn={() => setFlowWarnKey(null)}
                togglingFlow={togglingFlow}
                onEnableFlow={async (key, apiPurpose) => {
                    const ok = await toggleFlow(key, true);
                    if (ok) {
                        if (apiPurpose) setTestPurpose(apiPurpose);
                        setFlowWarnKey(null);
                    }
                }}
                envWarnOpen={envWarnOpen}
                onCloseEnvWarn={() => setEnvWarnOpen(false)}
            />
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
    const [cropRawFile, setCropRawFile] = useState(null);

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
                                    e.target.value = "";
                                    if (!f) return;
                                    if (!f.type.startsWith("image/")) {
                                        return toast.error("Please select an image file (PNG, JPG, WebP)");
                                    }
                                    if (f.size > 5 * 1024 * 1024) {
                                        return toast.error("Logo image must be 5 MB or smaller");
                                    }
                                    setCropRawFile(f);
                                }}
                            />
                        </div>
                    </div>

                    <LogoCropModal
                        file={cropRawFile}
                        onCancel={() => setCropRawFile(null)}
                        onApply={cropped => {
                            setLogoFile(cropped);
                            setLogoPreview(URL.createObjectURL(cropped));
                            setCropRawFile(null);
                        }}
                    />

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
