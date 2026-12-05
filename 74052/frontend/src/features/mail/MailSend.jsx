import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getApiKeys, getSyncCardThemes, sendMailRaw, updateApiKeyTheme } from "../../services/api";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../components/Toast";
import { useTheme } from "../../context/ThemeContext";
import Icon from "../../components/Icons";
import {
    Callout,
    Empty,
    ErrorState,
    PageHead,
    Skeleton
} from "../../components/ui/Bits";
import { fmtBytes, maskKey } from "../../lib/format";
import PopSelect from "../../components/ui/PopSelect";
import { highlight, TAB_LANG } from "../../lib/highlight";
import {
    SNIPPET_CATALOG,
    buildSnippet,
    endpoint,
    getSnippetMeta,
    previewDoc
} from "../../lib/embedForm";
import { LEAD_THEME_OPTIONS } from "../../lib/popOptions";
import {
    LEAD_THEMES,
    getLeadThemeMeta,
    renderLeadThemeHtml,
    renderLeadThemeHtmlRemote
} from "../../lib/leadEmailThemes";
import MailLanguageSheet from "./MailLanguageSheet";
import { LangBrandIcon } from "../otp/components/OtpBrandIcons";
import "../../styles/OtpStudio.css";
import "../../styles/send-embed.css";

const QUICK_THEME_IDS = [
    "classic",
    "modern",
    "minimal",
    "corporate",
    "dark",
    "tech",
    "chat",
    "aurora",
    "sunset",
    "neon",
    "terminal",
    "brutal"
];

const QUICK_THEMES = QUICK_THEME_IDS.map(id =>
    LEAD_THEMES.find(t => t.id === id)
).filter(Boolean);

const CODE_TYPE_OPTIONS = [
    {
        value: "page",
        label: "Full page",
        tag: "Recommended",
        desc: "A complete file that runs as-is, with full styling and real error handling.",
        icon: "fileText"
    },
    {
        value: "snippet",
        label: "Form only",
        desc: "Just the form markup or component, ready to drop into an existing page.",
        icon: "code"
    }
];

const FORM_COLOUR_OPTIONS = [
    {
        value: "auto",
        label: "Auto",
        tag: "Recommended",
        desc: "Follows each visitor's light or dark device theme.",
        swatch: "auto"
    },
    {
        value: "light",
        label: "Light",
        desc: "White card with a blue-to-orange accent line.",
        swatch: "light"
    },
    {
        value: "dark",
        label: "Dark",
        desc: "Deep navy card with high-contrast inputs.",
        swatch: "dark"
    }
];

// Sliding segmented control (radio group with arrow-key support)
function Segmented({ value, onChange, options, label }) {
    const idx = Math.max(
        0,
        options.findIndex(o => o.value === value)
    );
    function onKey(e) {
        const d =
            e.key === "ArrowRight" || e.key === "ArrowDown"
                ? 1
                : e.key === "ArrowLeft" || e.key === "ArrowUp"
                  ? -1
                  : 0;
        if (!d) return;
        e.preventDefault();
        const next = (idx + d + options.length) % options.length;
        onChange(options[next].value);
        e.currentTarget.querySelectorAll("[role='radio']")[next]?.focus();
    }
    return (
        <div
            className="se-seg"
            role="radiogroup"
            aria-label={label}
            style={{ "--n": options.length, "--i": idx }}
            onKeyDown={onKey}
        >
            <span className="se-seg-thumb" aria-hidden="true" />
            {options.map(o => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={o.value === value}
                    tabIndex={o.value === value ? 0 : -1}
                    className="se-seg-opt"
                    onClick={() => onChange(o.value)}
                >
                    {o.swatch ? (
                        <span className={`se-sw ${o.swatch}`} aria-hidden="true" />
                    ) : (
                        <Icon name={o.icon} size={15} />
                    )}
                    <span>{o.label}</span>
                </button>
            ))}
        </div>
    );
}

export default function MailSend() {
    const toast = useToast();
    const { theme } = useTheme();
    const [params] = useSearchParams();
    const { data, loading, error, reload } = useAsync(
        signal => getApiKeys(signal),
        []
    );
    const keys = useMemo(() => data || [], [data]);

    const [keyId, setKeyId] = useState(params.get("key") || "");
    const [category, setCategory] = useState("frontend"); // "frontend" | "backend"
    const [tab, setTab] = useState("styled");
    const [langSheetOpen, setLangSheetOpen] = useState(false);
    const [formTheme, setFormTheme] = useState("auto");
    // "page" = Full page (Recommended) · "snippet" = Form only
    const [mode, setMode] = useState("page");
    const [expanded, setExpanded] = useState(false);
    const [form, setForm] = useState({
        name: "",
        email: "",
        subject: "Test from Email Sender",
        message: "This is a test message from my dashboard."
    });
    const [sending, setSending] = useState(false);
    const [result, setResult] = useState(null);

    // Gmail template theme state (persisted per API key — select only, no edit fields)
    const [themeByKey, setThemeByKey] = useState({});
    const [syncLeadThemes, setSyncLeadThemes] = useState([]);
    const [themeServiceUrl, setThemeServiceUrl] = useState(
        () => String(import.meta.env.VITE_THEME_SERVICE_URL || "").trim().replace(/\/+$/, "")
    );
    useEffect(() => {
        let alive = true;
        getSyncCardThemes()
            .then(res => {
                if (!alive) return;
                if (Array.isArray(res?.themes)) setSyncLeadThemes(res.themes);
                if (res?.themeServiceUrl) {
                    setThemeServiceUrl(String(res.themeServiceUrl).trim().replace(/\/+$/, ""));
                }
            })
            .catch(() => {});
        return () => { alive = false; };
    }, []);
    const mergedLeadThemeOptions = useMemo(() => {
        if (!syncLeadThemes.length) return LEAD_THEME_OPTIONS;
        const known = new Set(LEAD_THEME_OPTIONS.map(o => o.value));
        const extra = syncLeadThemes
            .filter(t => t.id && !known.has(t.id) && t.status !== "deleted")
            .map(t => ({
                value: t.id,
                label: t.label || t.id,
                hint: t.desc || t.tag || "Synced from Sync Theme Registry",
                badge: t.tag || "Sync"
            }));
        return extra.length ? [...LEAD_THEME_OPTIONS, ...extra] : LEAD_THEME_OPTIONS;
    }, [syncLeadThemes]);
    const [savingTheme, setSavingTheme] = useState(false);
    const [previewDevice, setPreviewDevice] = useState("desktop"); // "desktop" | "mobile"
    const [mailFrameHeight, setMailFrameHeight] = useState(560);

    useEffect(() => {
        if (keys.length && !keys.some(k => k._id === keyId))
            setKeyId(keys[0]._id);
    }, [keys, keyId]);

    const active = keys.find(k => k._id === keyId);
    const meta = getSnippetMeta(tab);
    const isFrontend = category === "frontend";

    const emailTheme = active
        ? themeByKey[active._id] || active.emailTheme || "classic"
        : "classic";
    const activeThemeMeta = useMemo(
        () => getLeadThemeMeta(emailTheme),
        [emailTheme]
    );

    async function handleEmailThemeChange(nextTheme) {
        if (!active || nextTheme === emailTheme) return;
        const prev = emailTheme;
        const targetId = active._id;
        setThemeByKey(cur => ({ ...cur, [targetId]: nextTheme }));
        setSavingTheme(true);
        try {
            await updateApiKeyTheme(targetId, nextTheme);
        } catch (err) {
            setThemeByKey(cur => ({ ...cur, [targetId]: prev }));
            toast.error(err?.message || "Could not save Gmail template theme");
        } finally {
            setSavingTheme(false);
        }
    }

    function selectCategory(nextCat) {
        setCategory(nextCat);
        const firstInCat = SNIPPET_CATALOG.find(x => x.category === nextCat);
        if (firstInCat && meta.category !== nextCat) {
            setTab(firstInCat.id);
        }
        // Automatically open the language picker popup so user can pick their framework
        setLangSheetOpen(true);
    }

    const realSnippet = useMemo(() => {
        try {
            return buildSnippet(tab, active?.key || "YOUR_API_KEY", formTheme, mode) || "";
        } catch (err) {
            console.error("[MailSend/buildSnippet]", err);
            return `// Could not generate snippet: ${err?.message || "Unknown error"}`;
        }
    }, [tab, active?.key, formTheme, mode]);
    const shownSnippet = useMemo(() => {
        try {
            return (
                buildSnippet(
                    tab,
                    active ? maskKey(active.key) : "YOUR_API_KEY",
                    formTheme,
                    mode
                ) || ""
            );
        } catch (err) {
            return `// Could not generate snippet: ${err?.message || "Unknown error"}`;
        }
    }, [tab, active, formTheme, mode]);
    const lineCount = shownSnippet.split("\n").length;

    // Downloads the complete file (with the real key) directly — no manual copy needed
    function downloadFile() {
        const blob = new Blob([realSnippet], {
            type: `${meta.mime || "text/plain"};charset=utf-8`
        });
        const href = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = href;
        a.download = meta.file || "contact.html";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 1500);
        toast.success(`${meta.file || "File"} downloaded with your real API key`);
    }

    const previewDark =
        formTheme === "dark" || (formTheme === "auto" && theme === "dark");
    const previewHtml = useMemo(() => {
        try {
            return previewDoc(formTheme, previewDark);
        } catch {
            return "";
        }
    }, [formTheme, previewDark]);

    const previewSenderName = form.name.trim() || "John Doe";
    const previewSenderEmail = form.email.trim() || "john@example.com";
    const previewSubject = form.subject.trim() || "Test from Email Sender";
    const previewMessage =
        form.message.trim() || "This is a test message from my dashboard.";

    const leadPreviewOpts = useMemo(
        () => ({
            senderName: previewSenderName,
            senderEmail: previewSenderEmail,
            subject: previewSubject,
            message: previewMessage,
            ipAddress: "203.0.113.42",
            sourceUrl: "https://yourwebsite.com/contact"
        }),
        [previewSenderName, previewSenderEmail, previewSubject, previewMessage]
    );
    const fallbackMailPreviewHtml = useMemo(
        () => renderLeadThemeHtml(emailTheme, leadPreviewOpts),
        [emailTheme, leadPreviewOpts]
    );
    const [remoteMailPreviewHtml, setRemoteMailPreviewHtml] = useState("");
    useEffect(() => {
        if (!themeServiceUrl) {
            setRemoteMailPreviewHtml("");
            return;
        }
        let cancelled = false;
        const timer = setTimeout(() => {
            renderLeadThemeHtmlRemote(emailTheme, leadPreviewOpts, { baseUrl: themeServiceUrl })
                .then(html => {
                    if (!cancelled && html) setRemoteMailPreviewHtml(html);
                })
                .catch(() => {});
        }, 200);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [emailTheme, leadPreviewOpts, themeServiceUrl]);
    const mailPreviewHtml = remoteMailPreviewHtml || fallbackMailPreviewHtml;

    const handleMailFrameLoad = e => {
        try {
            const d = e.currentTarget?.contentDocument;
            const h = d?.documentElement?.scrollHeight || d?.body?.scrollHeight;
            if (h && Number.isFinite(h)) {
                setMailFrameHeight(Math.max(460, Math.min(920, h + 10)));
            }
        } catch {
            /* ignore */
        }
    };

    const lang = TAB_LANG[tab] || "js";
    const shownHtml = useMemo(
        () => highlight(shownSnippet, lang),
        [shownSnippet, lang]
    );

    const respLang = result?.body ? "json" : "text";
    const responseHtml = useMemo(() => {
        if (!result) return "";
        const text = result.body
            ? JSON.stringify(result.body, null, 2)
            : result.raw || "(empty)";
        return highlight(text, respLang);
    }, [result, respLang]);

    async function send(e) {
        e.preventDefault();
        if (!active) return;
        setSending(true);
        setResult(null);
        const r = await sendMailRaw(active.key, { ...form, emailTheme });
        setResult(r);
        setSending(false);
        if (r.ok)
            toast.success(
                `Test email sent with "${activeThemeMeta.label}" theme. Check your inbox.`
            );
        else
            toast.error(
                r.body?.message ||
                    (r.status === 0
                        ? "Couldn't reach the server"
                        : `Request failed (${r.status})`)
            );
    }

    function jumpToTemplates() {
        document
            .getElementById("gmail-template")
            ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    if (loading && !data)
        return (
            <div className="stack">
                <Skeleton h={34} w={240} />
                <Skeleton h={320} />
            </div>
        );
    if (error && !data) return <ErrorState message={error} onRetry={reload} />;

    if (keys.length === 0) {
        return (
            <>
                <PageHead
                    title="Send & embed"
                    sub="Generate a ready-made contact form or backend integration, preview it, and test live."
                />

                <div className="otp-tabs" style={{ marginBottom: 16 }}>
                    <span className="otp-tab active">
                        <Icon name="send" size={15} /> Contact Form &amp; Email
                    </span>
                    <Link
                        to="/otp-studio"
                        className="otp-tab"
                        style={{ textDecoration: "none" }}
                    >
                        <Icon name="sparkles" size={15} /> OTP Studio &amp; Verification API
                    </Link>
                </div>
                <div className="card">
                    <Empty
                        icon="key"
                        title="You need an API key first"
                        text="Create a key, then come back here to download a ready-made form."
                    >
                        <Link to="/apiKeys/all" className="btn btn-primary">
                            <Icon name="plus" size={16} /> Create API key
                        </Link>
                    </Empty>
                </div>
            </>
        );
    }

    const frontCount = SNIPPET_CATALOG.filter(x => x.category === "frontend").length;
    const backCount = SNIPPET_CATALOG.filter(x => x.category === "backend").length;

    const codeOpt = CODE_TYPE_OPTIONS.find(o => o.value === mode);
    const colourOpt = FORM_COLOUR_OPTIONS.find(o => o.value === formTheme);

    return (
        <div className="se">
            <PageHead
                title="Send & embed"
                sub="Pick Frontend/App Form or Backend API, choose a Gmail email template theme, preview live, and test."
            >
                <div className="field" style={{ minWidth: 220 }}>
                    <PopSelect
                        value={keyId}
                        onChange={setKeyId}
                        options={keys.map(k => ({
                            value: k._id,
                            label: k.name,
                            desc: "Use this key in the downloaded file, template & test",
                            icon: "key",
                            tone: "orange"
                        }))}
                        title="Choose an API key"
                        subtitle="The downloaded file, Gmail template, and test request will use this key"
                        placeholder="No API keys yet"
                        feedback={o => `Using key: ${o.label}`}
                        ariaLabel="API key"
                        className="se-key"
                    />
                </div>
            </PageHead>

            <div className="se-sections">
                <div className="split">
                    <section className="card se-card">
                        <div className="card-body se-body">
                            <div className="se-field">
                                <div className="se-label">I'm building a…</div>
                                <div
                                    className="se-modes"
                                    role="radiogroup"
                                    aria-label="Integration type"
                                >
                                    <button
                                        type="button"
                                        role="radio"
                                        aria-checked={isFrontend}
                                        className={`se-mode ${isFrontend ? "on" : ""}`}
                                        onClick={() => selectCategory("frontend")}
                                    >
                                        <span className="se-mode-radio" aria-hidden="true">
                                            <Icon name="check" size={12} strokeWidth={3} />
                                        </span>
                                        <span className="se-mode-ic">
                                            <Icon name="layers" size={20} />
                                        </span>
                                        <b>Frontend form</b>
                                        <small>
                                            A styled contact form for web and mobile apps
                                        </small>
                                        <span className="se-mode-count">
                                            {frontCount} frameworks
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        role="radio"
                                        aria-checked={!isFrontend}
                                        className={`se-mode back ${!isFrontend ? "on" : ""}`}
                                        onClick={() => selectCategory("backend")}
                                    >
                                        <span className="se-mode-radio" aria-hidden="true">
                                            <Icon name="check" size={12} strokeWidth={3} />
                                        </span>
                                        <span className="se-mode-ic">
                                            <Icon name="terminal" size={20} />
                                        </span>
                                        <b>Backend API</b>
                                        <small>
                                            A server-side request that keeps your key private
                                        </small>
                                        <span className="se-mode-count">
                                            {backCount} languages
                                        </span>
                                    </button>
                                </div>
                            </div>

                            <div className="se-field">
                                <div className="se-label">
                                    {isFrontend ? "Framework" : "Language"}
                                </div>
                                <MailLanguageSheet
                                    category={category}
                                    value={tab}
                                    onChange={id => {
                                        setTab(id);
                                        setExpanded(false);
                                    }}
                                    externalOpen={langSheetOpen}
                                    onExternalOpenHandled={() => setLangSheetOpen(false)}
                                />
                            </div>

                            {isFrontend && (
                                <div className="se-opts">
                                    <div className="se-field">
                                        <div className="se-label">Output</div>
                                        <Segmented
                                            value={mode}
                                            onChange={setMode}
                                            options={CODE_TYPE_OPTIONS}
                                            label="Output"
                                        />
                                        <div className="se-hint">
                                            {codeOpt?.tag && (
                                                <span className="se-tag">{codeOpt.tag}</span>
                                            )}
                                            <span>{codeOpt?.desc}</span>
                                        </div>
                                    </div>
                                    <div className="se-field">
                                        <div className="se-label">Form colours</div>
                                        <Segmented
                                            value={formTheme}
                                            onChange={setFormTheme}
                                            options={FORM_COLOUR_OPTIONS}
                                            label="Form colours"
                                        />
                                        <div className="se-hint">
                                            {colourOpt?.tag && (
                                                <span className="se-tag">{colourOpt.tag}</span>
                                            )}
                                            <span>{colourOpt?.desc}</span>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <button type="button" className="se-dl" onClick={downloadFile}>
                                <span className="se-dl-ic">
                                    <Icon name="download" size={20} />
                                </span>
                                <span className="se-dl-text">
                                    <b>Download {meta.file}</b>
                                    <small>Includes your real API key</small>
                                </span>
                                <Icon name="arrowRight" size={18} className="se-dl-arrow" />
                            </button>

                            <div className={`code se-code ${expanded ? "expanded" : ""}`}>
                                <div className="se-code-head">
                                    <span className="se-file">
                                        <LangBrandIcon id={meta.id} size={16} />
                                        <span className="se-file-name">{meta.file}</span>
                                    </span>
                                    <span className="se-chips">
                                        <span className="se-chip">{lineCount} lines</span>
                                        <span className="se-chip">
                                            {fmtBytes(realSnippet.length)}
                                        </span>
                                    </span>
                                </div>
                                <pre className="code-pre" data-lang={lang}>
                                    <code dangerouslySetInnerHTML={{ __html: shownHtml }} />
                                </pre>
                                {lineCount > 28 && (
                                    <button
                                        type="button"
                                        className={`code-more ${expanded ? "open" : ""}`}
                                        onClick={() => setExpanded(v => !v)}
                                    >
                                        <Icon name="chevronDown" size={15} />{" "}
                                        {expanded ? "Show less" : `Show all ${lineCount} lines`}
                                    </button>
                                )}
                            </div>

                            <div className="se-endpoint">
                                <div className="se-endpoint-row">
                                    <span className="se-method">POST</span>
                                    <code className="se-url">{endpoint()}</code>
                                </div>
                                <p>
                                    Send the key as <span className="inline-code">access_key</span>{" "}
                                    in the form, or in an{" "}
                                    <span className="inline-code">x-api-key</span> header.
                                </p>
                            </div>

                            <p className="se-note">
                                <Icon name="lock" size={14} />
                                <span>
                                    The key is masked on screen. The downloaded file has the
                                    real key, so keep it private.
                                </span>
                            </p>
                        </div>
                    </section>

                    <div className="stack">
                        {isFrontend && (
                            <section className="card">
                                <div className="card-head">
                                    <div>
                                        <h2>Live preview</h2>
                                        <p>
                                            Preview of the styled {meta.label} contact
                                            form design ({formTheme} mode). Nothing is
                                            sent from the preview.
                                        </p>
                                    </div>
                                </div>
                                <div className="card-body">
                                    <iframe
                                        title="Form preview"
                                        className="preview-frame"
                                        sandbox="allow-scripts"
                                        srcDoc={previewHtml}
                                    />
                                </div>
                            </section>
                        )}

                        <section className="card">
                            <div className="card-head">
                                <div>
                                    <h2>Send a test request</h2>
                                    <p>
                                        Sends a real email to your account address
                                        using <b>{active?.name}</b>.
                                    </p>
                                </div>
                            </div>
                            <form className="card-body form" onSubmit={send}>
                                <div className="two">
                                    <div className="field">
                                        <label className="label" htmlFor="t-name">
                                            Name
                                        </label>
                                        <input
                                            id="t-name"
                                            className="input"
                                            value={form.name}
                                            onChange={e =>
                                                setForm({
                                                    ...form,
                                                    name: e.target.value
                                                })
                                            }
                                            placeholder="John Doe"
                                            required
                                        />
                                    </div>
                                    <div className="field">
                                        <label className="label" htmlFor="t-email">
                                            Email
                                        </label>
                                        <input
                                            id="t-email"
                                            type="email"
                                            className="input"
                                            value={form.email}
                                            onChange={e =>
                                                setForm({
                                                    ...form,
                                                    email: e.target.value
                                                })
                                            }
                                            placeholder="john@example.com"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="field">
                                    <label className="label" htmlFor="t-sub">
                                        Subject
                                    </label>
                                    <input
                                        id="t-sub"
                                        className="input"
                                        value={form.subject}
                                        onChange={e =>
                                            setForm({
                                                ...form,
                                                subject: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="field">
                                    <label className="label" htmlFor="t-msg">
                                        Message
                                    </label>
                                    <textarea
                                        id="t-msg"
                                        className="textarea"
                                        style={{ minHeight: 90 }}
                                        value={form.message}
                                        onChange={e =>
                                            setForm({
                                                ...form,
                                                message: e.target.value
                                            })
                                        }
                                        required
                                    />
                                </div>

                                <div className="se-test-theme-bar">
                                    <span className="se-test-theme-info">
                                        <Icon name="mail" size={14} />
                                        <span>
                                            Gmail template:{" "}
                                            <b>{activeThemeMeta.label}</b>
                                        </span>
                                    </span>
                                    <button
                                        type="button"
                                        className="se-test-theme-link"
                                        onClick={jumpToTemplates}
                                    >
                                        Change theme
                                    </button>
                                </div>

                                <button
                                    className="btn btn-primary"
                                    disabled={sending}
                                >
                                    {sending ? (
                                        <span className="spin" />
                                    ) : (
                                        <>
                                            <Icon name="send" size={15} /> Send test
                                            email
                                        </>
                                    )}
                                </button>
                                <p className="help">
                                    Counts toward your monthly quota.
                                </p>
                            </form>

                            {result && (
                                <div
                                    className="card-body col fade-in"
                                    style={{ borderTop: "1px solid var(--line)" }}
                                >
                                    <div className="resp-meta">
                                        <span
                                            className={`pill-stat ${result.ok ? "good" : "bad"}`}
                                        >
                                            {result.status || "ERR"}{" "}
                                            {result.statusText}
                                        </span>
                                        <span className="pill-stat">
                                            <Icon name="clock" size={13} />{" "}
                                            {result.ms} ms
                                        </span>
                                        <span className="pill-stat">
                                            <Icon name="database" size={13} />{" "}
                                            {fmtBytes(result.bytes)} ·{" "}
                                            {result.bytes * 8} bits
                                        </span>
                                    </div>
                                    {!result.ok && result.status === 0 && (
                                        <Callout tone="danger" icon="alert">
                                            The server didn't respond. Check that
                                            the backend is running and CORS allows
                                            this site.
                                        </Callout>
                                    )}
                                    <div className="code">
                                        <div className="code-bar">
                                            <span>Response body</span>
                                        </div>
                                        <pre className="code-pre" data-lang={respLang}>
                                            <code
                                                dangerouslySetInnerHTML={{
                                                    __html: responseHtml
                                                }}
                                            />
                                        </pre>
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>
                </div>

                {/* Gmail Email Template Theme Picker + Live Preview (select only — no edit fields) */}
                <section id="gmail-template" className="card se-tpl-card">
                    <div className="card-head se-tpl-head">
                        <div className="se-tpl-head-txt">
                            <div className="se-tpl-title-row">
                                <h2>Gmail email template</h2>
                                <span className="se-tpl-count">
                                    {mergedLeadThemeOptions.length} themes
                                </span>
                            </div>
                            <p>
                                Choose how incoming contact emails look in Gmail for{" "}
                                <b>{active?.name}</b>. Whichever theme you select is
                                saved automatically and used for every email.
                            </p>
                        </div>
                        <span
                            className={`se-tpl-status ${savingTheme ? "saving" : "saved"}`}
                            aria-live="polite"
                        >
                            {savingTheme ? (
                                <>
                                    <span className="spin" /> Saving…
                                </>
                            ) : (
                                <>
                                    <Icon name="checkCircle" size={14} /> Saved for{" "}
                                    {active?.name}
                                </>
                            )}
                        </span>
                    </div>

                    <div className="card-body se-tpl-grid">
                        <div className="se-tpl-picker">
                            <div className="se-field">
                                <div className="se-label">
                                    <span>Template theme</span>
                                    <small>Select only</small>
                                </div>
                                <PopSelect
                                    id="mail-gmail-theme"
                                    value={emailTheme}
                                    onChange={handleEmailThemeChange}
                                    options={mergedLeadThemeOptions}
                                    title="Choose Gmail email template"
                                    subtitle="Every contact email for this API key will arrive in this design"
                                    feedback={o =>
                                        `Gmail template set to ${o.label}`
                                    }
                                    ariaLabel="Gmail email template theme"
                                />
                            </div>

                            <div className="se-tpl-active-card">
                                <span
                                    className={`se-tpl-active-ic tone-${activeThemeMeta.tone || "brand"}`}
                                >
                                    <Icon
                                        name={activeThemeMeta.icon || "mail"}
                                        size={18}
                                    />
                                </span>
                                <div className="se-tpl-active-body">
                                    <div className="se-tpl-active-top">
                                        <b>{activeThemeMeta.label}</b>
                                        <span className="se-tpl-tag">
                                            {activeThemeMeta.tag}
                                        </span>
                                    </div>
                                    <p>{activeThemeMeta.desc}</p>
                                </div>
                            </div>

                            <div className="se-field">
                                <div className="se-label">
                                    <span>Quick switch</span>
                                    <small>Popular themes</small>
                                </div>
                                <div
                                    className="se-tpl-quick"
                                    role="radiogroup"
                                    aria-label="Popular Gmail themes"
                                >
                                    {QUICK_THEMES.map(t => {
                                        const on = t.id === emailTheme;
                                        return (
                                            <button
                                                key={t.id}
                                                type="button"
                                                role="radio"
                                                aria-checked={on}
                                                className={`se-tpl-pill ${on ? "on" : ""}`}
                                                onClick={() =>
                                                    handleEmailThemeChange(t.id)
                                                }
                                            >
                                                <Icon name={t.icon} size={13} />
                                                <span>{t.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <p className="se-note">
                                <Icon name="info" size={14} />
                                <span>
                                    Live preview reflects your test form fields above.
                                    Both live website submissions and test emails will
                                    be delivered in <b>{activeThemeMeta.label}</b>.
                                </span>
                            </p>
                        </div>

                        <div className="se-tpl-preview">
                            <div className="se-tpl-prev-bar">
                                <div className="se-tpl-prev-title">
                                    <Icon name="eye" size={15} />
                                    <b>Live Gmail preview</b>
                                    <span className="se-tpl-prev-chip">
                                        {activeThemeMeta.label}
                                    </span>
                                </div>
                                <div
                                    className="se-tpl-dev-seg"
                                    role="group"
                                    aria-label="Preview viewport width"
                                >
                                    <button
                                        type="button"
                                        className={
                                            previewDevice === "desktop"
                                                ? "active"
                                                : ""
                                        }
                                        onClick={() =>
                                            setPreviewDevice("desktop")
                                        }
                                    >
                                        Desktop
                                    </button>
                                    <button
                                        type="button"
                                        className={
                                            previewDevice === "mobile"
                                                ? "active"
                                                : ""
                                        }
                                        onClick={() =>
                                            setPreviewDevice("mobile")
                                        }
                                    >
                                        Mobile
                                    </button>
                                </div>
                            </div>

                            <div
                                className={`se-mail-frame ${activeThemeMeta.isDark ? "is-dark" : ""} ${previewDevice === "mobile" ? "is-mobile" : ""}`}
                            >
                                <div className="se-mail-meta">
                                    <span>
                                        <b>Subject:</b> 🚀 New Lead:{" "}
                                        {previewSubject}
                                    </span>
                                    <span>
                                        <b>From:</b> {previewSenderName} &lt;
                                        {previewSenderEmail}&gt;
                                    </span>
                                </div>
                                <div className="se-mail-iframe-wrap">
                                    <iframe
                                        title="Live Gmail email template preview"
                                        className="se-mail-iframe"
                                        srcDoc={mailPreviewHtml}
                                        sandbox="allow-same-origin"
                                        onLoad={handleMailFrameLoad}
                                        style={{ height: mailFrameHeight }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
