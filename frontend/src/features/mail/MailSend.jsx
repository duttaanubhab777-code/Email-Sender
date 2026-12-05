import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getApiKeys, sendMailRaw } from "../../services/api";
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
import MailLanguageSheet from "./MailLanguageSheet";
import { LangBrandIcon } from "../otp/components/OtpBrandIcons";
import "../../styles/OtpStudio.css";

const CODE_TYPE_OPTIONS = [
    {
        value: "page",
        label: "Full page",
        tag: "Recommended",
        desc: "Complete ready-to-run file with full styled design & real error handling",
        icon: "fileText",
        tone: "green"
    },
    {
        value: "snippet",
        label: "Form only",
        desc: "Compact form component/markup to embed inside an existing page",
        icon: "code",
        tone: "brand"
    }
];

const FORM_COLOUR_OPTIONS = [
    {
        value: "auto",
        label: "Auto",
        tag: "Recommended",
        desc: "Matches your visitor's light or dark device theme automatically",
        icon: "sparkles",
        tone: "brand"
    },
    {
        value: "light",
        label: "Light",
        desc: "Clean white card with blue-orange gradient top accent",
        icon: "sun",
        tone: "orange"
    },
    {
        value: "dark",
        label: "Dark",
        desc: "Deep navy card with high-contrast slate inputs",
        icon: "moon",
        tone: "brand"
    }
];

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

    useEffect(() => {
        if (keys.length && !keys.some(k => k._id === keyId))
            setKeyId(keys[0]._id);
    }, [keys, keyId]);

    const active = keys.find(k => k._id === keyId);
    const meta = getSnippetMeta(tab);
    const isFrontend = category === "frontend";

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
        const r = await sendMailRaw(active.key, form);
        setResult(r);
        setSending(false);
        if (r.ok) toast.success("Test email sent. Check your inbox.");
        else
            toast.error(
                r.body?.message ||
                    (r.status === 0
                        ? "Couldn't reach the server"
                        : `Request failed (${r.status})`)
            );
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

    return (
        <>
            <PageHead
                title="Send & embed"
                sub="Pick Frontend/App Form or Backend API, choose your framework, preview it live, and download the ready-to-use file."
            >
                <div className="field" style={{ minWidth: 220 }}>
                    <PopSelect
                        value={keyId}
                        onChange={setKeyId}
                        options={keys.map(k => ({
                            value: k._id,
                            label: k.name,
                            desc: "Use this key in the downloaded file and test",
                            icon: "key",
                            tone: "orange"
                        }))}
                        title="Choose an API key"
                        subtitle="The downloaded file and test request will use this key"
                        placeholder="No API keys yet"
                        feedback={o => `Using key: ${o.label}`}
                        ariaLabel="API key"
                    />
                </div>
            </PageHead>

            <div className="split">
                <section className="card">
                    <div className="card-body col" style={{ gap: 14 }}>
                        {/* Step 1: Two Clear Mode Cards (Frontend/App Form vs Backend API) */}
                        <div className="otp-mode-grid" role="radiogroup" aria-label="Integration type">
                            <button
                                type="button"
                                role="radio"
                                aria-checked={isFrontend}
                                className={`otp-mode-card ${isFrontend ? "active" : ""}`}
                                onClick={() => selectCategory("frontend")}
                            >
                                <div className="otp-mode-top">
                                    <span className="otp-mode-ic">
                                        <Icon name="layers" size={18} />
                                    </span>
                                    <span className="otp-mode-badge">
                                        {frontCount} frameworks
                                    </span>
                                </div>
                                <b>Frontend / App Form</b>
                                <small>
                                    Styled UI form (HTML, Tailwind, React, Vue, Svelte, Flutter, WordPress, Django/Flask)
                                </small>
                            </button>

                            <button
                                type="button"
                                role="radio"
                                aria-checked={!isFrontend}
                                className={`otp-mode-card ${!isFrontend ? "active" : ""}`}
                                onClick={() => selectCategory("backend")}
                            >
                                <div className="otp-mode-top">
                                    <span className="otp-mode-ic">
                                        <Icon name="terminal" size={18} />
                                    </span>
                                    <span className="otp-mode-badge">
                                        {backCount} languages
                                    </span>
                                </div>
                                <b>Backend / Server API</b>
                                <small>
                                    Server-side POST (Node, Bun, Flask, Django, FastAPI, Rust, Go, Kotlin, Elixir)
                                </small>
                            </button>
                        </div>

                        {/* Step 2: Language Popup Picker (Official SVG Icons) */}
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

                        {/* Step 3 (Frontend only): Code Type Popup + Form Colours Popup */}
                        {isFrontend && (
                            <div className="two" style={{ gap: 10 }}>
                                <PopSelect
                                    value={mode}
                                    onChange={setMode}
                                    options={CODE_TYPE_OPTIONS}
                                    title="Code type"
                                    subtitle="Full page is recommended for instant plug-and-play"
                                    feedback={o => `Code type: ${o.label}`}
                                    ariaLabel="Code type"
                                />
                                <PopSelect
                                    value={formTheme}
                                    onChange={setFormTheme}
                                    options={FORM_COLOUR_OPTIONS}
                                    title="Form colours"
                                    subtitle="Applies to the form design and live preview"
                                    feedback={o => `Form colours: ${o.label}`}
                                    ariaLabel="Form colours"
                                />
                            </div>
                        )}

                        {/* Code Viewer with Download File Button (no Copy Code) */}
                        <div className={`code ${expanded ? "expanded" : ""}`}>
                            <div className="code-bar">
                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 8,
                                        minWidth: 0
                                    }}
                                >
                                    <LangBrandIcon id={meta.id} size={17} />
                                    <b className="truncate">{meta.label}</b>
                                    <small className="code-meta">
                                        {lineCount} lines · {fmtBytes(realSnippet.length)}
                                    </small>
                                </span>
                                <span className="code-actions">
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm"
                                        onClick={downloadFile}
                                    >
                                        <Icon name="download" size={14} /> Download{" "}
                                        {meta.file}
                                    </button>
                                </span>
                            </div>
                            <pre className="code-pre" data-lang={lang}>
                                <code
                                    dangerouslySetInnerHTML={{
                                        __html: shownHtml
                                    }}
                                />
                            </pre>
                            {lineCount > 28 && (
                                <button
                                    type="button"
                                    className={`code-more ${expanded ? "open" : ""}`}
                                    onClick={() => setExpanded(v => !v)}
                                >
                                    <Icon name="chevronDown" size={15} />{" "}
                                    {expanded
                                        ? "Show less"
                                        : `Show all ${lineCount} lines`}
                                </button>
                            )}
                        </div>

                        <p className="help">
                            Your API key is masked on screen. Clicking{" "}
                            <b>Download {meta.file}</b> saves the complete file
                            with your real key—and waits naturally for the real
                            server response with full error reporting (no fake
                            early success).
                        </p>

                        <div className="callout">
                            <Icon name="info" size={18} />
                            <div>
                                Endpoint:{" "}
                                <span className="inline-code">
                                    POST {endpoint()}
                                </span>
                                <br />
                                <span className="muted">
                                    Send the key as{" "}
                                    <span className="inline-code">
                                        access_key
                                    </span>{" "}
                                    in the form or an{" "}
                                    <span className="inline-code">
                                        x-api-key
                                    </span>{" "}
                                    header.
                                </span>
                            </div>
                        </div>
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
        </>
    );
}
