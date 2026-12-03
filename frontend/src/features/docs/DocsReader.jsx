import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    DOCS_URL,
    OTP_DOCS_URL,
    getDocsContent,
    recordDocsDownload
} from "../../services/api";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../components/Toast";
import Icon from "../../components/Icons";
import { Skeleton, ErrorState } from "../../components/ui/Bits";
import logoMark from "../../assets/logo-mark.png";
import "../../styles/code.css";
import "../../styles/DocsReader.css";

// Module-level memory cache so switching Main <-> OTP or revisiting Docs is 0ms instant
const BOOK_CACHE = new Map();

export default function DocsReader({ defaultBook = "main" }) {
    const params = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const { theme, toggle } = useTheme();

    const bookKey = (params.book || defaultBook) === "otp" ? "otp" : "main";
    const [book, setBook] = useState(() => BOOK_CACHE.get(bookKey) || null);
    const [loading, setLoading] = useState(!BOOK_CACHE.has(bookKey));
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [tocOpen, setTocOpen] = useState(false);
    const [activeId, setActiveId] = useState("");
    const contentRef = useRef(null);

    // Fetch book JSON (uses memory cache first for instant paint, refreshes silently)
    useEffect(() => {
        const ctrl = new AbortController();
        const cached = BOOK_CACHE.get(bookKey);
        if (cached) {
            setBook(cached);
            setLoading(false);
            setError("");
        } else {
            setLoading(true);
            setError("");
        }
        window.scrollTo({ top: 0, behavior: "instant" });

        getDocsContent(bookKey, ctrl.signal)
            .then(data => {
                BOOK_CACHE.set(bookKey, data);
                setBook(data);
                setLoading(false);
                setError("");
            })
            .catch(err => {
                if (err?.name === "AbortError") return;
                if (!cached) setError(err?.message || "Could not load documentation");
                setLoading(false);
            });

        // Preload the sibling book quietly in background so switching tabs is 0ms
        const other = bookKey === "otp" ? "main" : "otp";
        if (!BOOK_CACHE.has(other)) {
            getDocsContent(other).then(d => BOOK_CACHE.set(other, d)).catch(() => {});
        }

        return () => ctrl.abort();
    }, [bookKey]);

    // Filter chapters by sidebar search
    const filteredChapters = useMemo(() => {
        const list = book?.chapters || [];
        const q = query.trim().toLowerCase();
        if (!q) return list;
        return list.filter(
            c =>
                c.title.toLowerCase().includes(q) ||
                (c.subs || []).some(s => s.title.toLowerCase().includes(q))
        );
    }, [book, query]);

    // Intercept clicks inside rendered markdown (copy code buttons + internal /docs links)
    useEffect(() => {
        const root = contentRef.current;
        if (!root) return;

        // Add Copy buttons to every <pre> block once
        root.querySelectorAll("pre").forEach(pre => {
            if (pre.dataset.copyReady) return;
            pre.dataset.copyReady = "1";
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dr-copy-btn";
            btn.textContent = "Copy";
            btn.addEventListener("click", async () => {
                const txt = pre.querySelector("code")?.innerText || pre.innerText || "";
                try {
                    await navigator.clipboard.writeText(txt.trim());
                    btn.textContent = "Copied!";
                    setTimeout(() => (btn.textContent = "Copy"), 1500);
                } catch {
                    toast.error("Could not copy code");
                }
            });
            pre.style.position = "relative";
            pre.appendChild(btn);
        });

        const onClick = e => {
            const a = e.target.closest("a");
            if (!a) return;
            const href = a.getAttribute("href") || "";
            if (href === "/docs/otp") {
                e.preventDefault();
                navigate("/guide/otp");
            } else if (href === "/docs") {
                e.preventDefault();
                navigate("/guide");
            } else if (href.startsWith("#")) {
                const target = document.getElementById(href.slice(1));
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    setActiveId(href.slice(1));
                    setTocOpen(false);
                }
            }
        };
        root.addEventListener("click", onClick);
        return () => root.removeEventListener("click", onClick);
    }, [book, navigate, toast]);

    function handleBack() {
        if (window.history.length > 1) navigate(-1);
        else navigate("/users/dashboard");
    }

    function handlePdf() {
        recordDocsDownload();
        window.print();
    }

    const standaloneUrl = bookKey === "otp" ? OTP_DOCS_URL : DOCS_URL;
    const meta = book?.meta || {};

    return (
        <div className="dr-shell">
            {/* Sticky In-App Header */}
            <header className="dr-topbar">
                <div className="dr-top-left">
                    <button
                        type="button"
                        className="btn-icon dr-back-btn"
                        onClick={handleBack}
                        aria-label="Go back"
                        title="Back to app"
                    >
                        <Icon name="chevronLeft" size={18} />
                    </button>
                    <button
                        type="button"
                        className="btn-icon dr-toc-btn"
                        onClick={() => setTocOpen(o => !o)}
                        aria-label="Toggle chapters"
                        title="Chapters"
                    >
                        <Icon name="menu" size={18} />
                    </button>
                    <Link to="/users/dashboard" className="dr-brand">
                        <img src={logoMark} alt="Email Sender" />
                        <span>
                            Email<b>Sender</b>
                        </span>
                    </Link>
                    <nav className="dr-switch" aria-label="Switch documentation book">
                        <Link
                            to="/guide"
                            className={bookKey === "main" ? "on" : ""}
                            replace
                        >
                            Main Docs
                        </Link>
                        <Link
                            to="/guide/otp"
                            className={bookKey === "otp" ? "on" : ""}
                            replace
                        >
                            OTP Guide
                        </Link>
                    </nav>
                </div>

                <div className="dr-top-right">
                    <button
                        type="button"
                        className="btn-icon"
                        onClick={toggle}
                        aria-label="Switch theme"
                        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    >
                        <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary btn-sm dr-pdf-btn"
                        onClick={handlePdf}
                    >
                        <Icon name="download" size={14} />
                        <span>PDF</span>
                    </button>
                    <a
                        href={standaloneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-icon dr-ext-btn"
                        title="Open standalone printable page"
                        aria-label="Open standalone page"
                    >
                        <Icon name="external" size={16} />
                    </a>
                </div>
            </header>

            {tocOpen && <div className="dr-scrim" onClick={() => setTocOpen(false)} />}

            <div className="dr-body">
                {/* Sidebar Chapters */}
                <aside className={`dr-side ${tocOpen ? "open" : ""}`} aria-label="Chapters">
                    <div className="dr-side-head">
                        <h3>{bookKey === "otp" ? "OTP Guide" : "Contents"}</h3>
                        <input
                            type="search"
                            className="input dr-search"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Search chapters..."
                        />
                    </div>
                    <nav className="dr-toc-list">
                        {filteredChapters.map((c, idx) => (
                            <div key={c.id} className="dr-toc-item">
                                <a
                                    href={`#${c.id}`}
                                    className={activeId === c.id ? "on" : ""}
                                    onClick={e => {
                                        e.preventDefault();
                                        const el = document.getElementById(c.id);
                                        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                                        setActiveId(c.id);
                                        setTocOpen(false);
                                    }}
                                >
                                    <span className="dr-toc-n">{String(idx + 1).padStart(2, "0")}</span>
                                    <span>{c.title}</span>
                                </a>
                            </div>
                        ))}
                    </nav>
                </aside>

                {/* Main Book Content */}
                <main className="dr-main" ref={contentRef}>
                    {loading && !book ? (
                        <div className="dr-loading">
                            <Skeleton h={180} />
                            <Skeleton h={260} />
                            <Skeleton h={220} />
                        </div>
                    ) : error && !book ? (
                        <ErrorState
                            message={error}
                            onRetry={() => {
                                BOOK_CACHE.delete(bookKey);
                                setLoading(true);
                                getDocsContent(bookKey)
                                    .then(d => {
                                        BOOK_CACHE.set(bookKey, d);
                                        setBook(d);
                                        setError("");
                                    })
                                    .catch(e => setError(e?.message || "Failed"))
                                    .finally(() => setLoading(false));
                            }}
                        />
                    ) : (
                        <>
                            <section className="dr-cover">
                                <span className="dr-kicker">{meta.kicker || "Documentation"}</span>
                                <h1>{meta.title || "Email Sender"}</h1>
                                <p className="dr-sub">{meta.subtitle}</p>
                                <div className="dr-meta-row">
                                    {meta.edition && <span>{meta.edition}</span>}
                                    {meta.chapters && <span>{meta.chapters} chapters</span>}
                                    {meta.minutes && <span>{meta.minutes} min read</span>}
                                    {meta.updated && <span>Updated {meta.updated}</span>}
                                </div>
                            </section>

                            {book?.frontHtml && (
                                <section
                                    className="dr-sheet dr-prose"
                                    dangerouslySetInnerHTML={{ __html: book.frontHtml }}
                                />
                            )}

                            {(book?.chapters || []).map((c, idx) => (
                                <article key={c.id} id={c.id} className="dr-sheet dr-chapter">
                                    <div className="dr-ch-kicker">
                                        Chapter {String(idx + 1).padStart(2, "0")}
                                    </div>
                                    <h2 className="dr-ch-title">{c.title}</h2>
                                    <div
                                        className="dr-prose"
                                        dangerouslySetInnerHTML={{ __html: c.html }}
                                    />
                                </article>
                            ))}

                            <footer className="dr-foot">
                                <p>
                                    Created by <b>Anubhab Dutta</b> · Live from{" "}
                                    <code>{meta.sourceName || "README.md"}</code>
                                </p>
                            </footer>
                        </>
                    )}
                </main>
            </div>
        </div>
    );
}
