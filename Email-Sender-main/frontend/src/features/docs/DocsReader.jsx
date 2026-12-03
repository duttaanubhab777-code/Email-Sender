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
    const [activeSub, setActiveSub] = useState("");
    const [progress, setProgress] = useState(0);
    const [showTop, setShowTop] = useState(false);
    const contentRef = useRef(null);
    const sideRef = useRef(null);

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

    // Clicks inside rendered markdown: code "Copy" buttons + internal doc links + #anchors
    useEffect(() => {
        const root = contentRef.current;
        if (!root) return;

        const flash = (btn, text) => {
            const old = btn.dataset.label || btn.textContent;
            btn.dataset.label = old;
            btn.textContent = text;
            btn.classList.add("done");
            clearTimeout(btn._t);
            btn._t = setTimeout(() => {
                btn.textContent = old;
                btn.classList.remove("done");
            }, 1600);
        };

        const onClick = async e => {
            // 1) copy button of a code box (<figure class="code"><figcaption><button class="copy">)
            const copy = e.target.closest("figure.code .copy");
            if (copy) {
                const fig = copy.closest("figure.code");
                const txt = fig?.querySelector("pre")?.innerText || "";
                try {
                    await navigator.clipboard.writeText(txt.replace(/\n$/, ""));
                    flash(copy, "Copied ✓");
                } catch {
                    toast.error("Could not copy code");
                }
                return;
            }

            // 2) links
            const a = e.target.closest("a");
            if (!a) return;
            const href = a.getAttribute("href") || "";
            if (href === "/docs/otp") {
                e.preventDefault();
                navigate("/guide/otp");
            } else if (href === "/docs") {
                e.preventDefault();
                navigate("/guide");
            } else if (href.startsWith("#") && href.length > 1) {
                const target = document.getElementById(decodeURIComponent(href.slice(1)));
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth", block: "start" });
                    setTocOpen(false);
                }
            }
        };
        root.addEventListener("click", onClick);
        return () => root.removeEventListener("click", onClick);
    }, [book, navigate, toast]);

    // Scroll-spy + reading progress + back-to-top (one rAF-throttled listener)
    useEffect(() => {
        if (!book) return;
        let raf = 0;
        const update = () => {
            raf = 0;
            const doc = document.documentElement;
            const max = doc.scrollHeight - window.innerHeight;
            setProgress(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
            setShowTop(window.scrollY > 700);

            let ch = "";
            let sub = "";
            for (const c of book.chapters || []) {
                const el = document.getElementById(c.id);
                if (!el) continue;
                if (el.getBoundingClientRect().top <= 120) {
                    ch = c.id;
                    sub = "";
                    for (const s of c.subs || []) {
                        const se = document.getElementById(s.id);
                        if (se && se.getBoundingClientRect().top <= 120) sub = s.id;
                    }
                } else break;
            }
            setActiveId(ch);
            setActiveSub(sub);
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        update();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, [book]);

    // keep the active chapter visible inside the sidebar (without moving the page)
    useEffect(() => {
        const side = sideRef.current;
        const el = side?.querySelector(".dr-toc-link.on");
        if (!side || !el) return;
        const top = el.offsetTop - side.clientHeight / 2 + el.clientHeight / 2;
        side.scrollTo({ top, behavior: "smooth" });
    }, [activeId]);

    // mobile drawer: Esc closes, page behind does not scroll
    useEffect(() => {
        if (!tocOpen) return;
        const onKey = e => e.key === "Escape" && setTocOpen(false);
        const prev = document.body.style.overflow;
        if (window.matchMedia("(max-width: 960px)").matches) document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener("keydown", onKey);
        };
    }, [tocOpen]);

    const goTo = id => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        setTocOpen(false);
    };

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
    const chapters = book?.chapters || [];
    const tags = (meta.tags || "").split("·").map(t => t.trim()).filter(Boolean);
    const activeIdx = chapters.findIndex(c => c.id === activeId);
    const activeChapter = activeIdx >= 0 ? chapters[activeIdx] : null;
    const searching = query.trim().length > 0;

    return (
        <div className="dr-shell" data-book={bookKey}>
            <div className="dr-progress" aria-hidden="true">
                <i style={{ transform: `scaleX(${progress / 100})` }} />
            </div>

            {/* Sticky top bar */}
            <header className="dr-topbar">
                <div className="dr-top-left">
                    <button
                        type="button"
                        className="dr-ibtn"
                        onClick={handleBack}
                        aria-label="Go back"
                        title="Back to app"
                    >
                        <Icon name="chevronLeft" size={18} />
                    </button>
                    <Link to="/users/dashboard" className="dr-brand" aria-label="Email Sender home">
                        <img src={logoMark} alt="" />
                        <span>
                            Email<b>Sender</b>
                        </span>
                    </Link>
                    <span className="dr-sep" aria-hidden="true" />
                    <nav className="dr-switch" aria-label="Switch documentation book">
                        <Link to="/guide" className={bookKey === "main" ? "on" : ""} replace>
                            <Icon name="fileText" size={13} />
                            <span>Main Docs</span>
                        </Link>
                        <Link to="/guide/otp" className={bookKey === "otp" ? "on" : ""} replace>
                            <Icon name="key" size={13} />
                            <span>OTP Guide</span>
                        </Link>
                    </nav>
                </div>

                <div className="dr-top-right">
                    <button
                        type="button"
                        className="dr-ibtn"
                        onClick={toggle}
                        aria-label="Switch theme"
                        title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                    >
                        <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
                    </button>
                    <a
                        href={standaloneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="dr-ibtn dr-ext-btn"
                        title="Open standalone printable page"
                        aria-label="Open standalone page"
                    >
                        <Icon name="external" size={16} />
                    </a>
                    <button type="button" className="dr-pdf-btn" onClick={handlePdf}>
                        <Icon name="download" size={15} />
                        <span>PDF</span>
                    </button>
                </div>
            </header>

            {tocOpen && <div className="dr-scrim" onClick={() => setTocOpen(false)} />}

            <div className="dr-body">
                {/* Sidebar / mobile drawer */}
                <aside
                    ref={sideRef}
                    className={`dr-side ${tocOpen ? "open" : ""}`}
                    aria-label="Chapters"
                >
                    <div className="dr-side-head">
                        <div className="dr-side-title">
                            <h3>{bookKey === "otp" ? "OTP Guide" : "Contents"}</h3>
                            <button
                                type="button"
                                className="dr-ibtn dr-side-close"
                                onClick={() => setTocOpen(false)}
                                aria-label="Close chapters"
                            >
                                <Icon name="x" size={17} />
                            </button>
                        </div>
                        <label className="dr-search-wrap">
                            <Icon name="search" size={15} />
                            <input
                                type="search"
                                className="dr-search"
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder="Search chapters…"
                                aria-label="Search chapters"
                            />
                        </label>
                    </div>
                    <nav className="dr-toc-list">
                        {filteredChapters.map(c => {
                            const idx = chapters.findIndex(x => x.id === c.id);
                            const on = activeId === c.id;
                            const q = query.trim().toLowerCase();
                            const subs = (c.subs || []).filter(
                                s => !searching || s.title.toLowerCase().includes(q)
                            );
                            return (
                                <div key={c.id} className={`dr-toc-item ${on ? "open" : ""}`}>
                                    <a
                                        href={`#${c.id}`}
                                        className={`dr-toc-link ${on ? "on" : ""}`}
                                        onClick={e => {
                                            e.preventDefault();
                                            goTo(c.id);
                                        }}
                                    >
                                        <span className="dr-toc-n">
                                            {String(idx + 1).padStart(2, "0")}
                                        </span>
                                        <span className="dr-toc-t">{c.title}</span>
                                    </a>
                                    {(on || searching) && subs.length > 0 && (
                                        <div className="dr-subs">
                                            {subs.map(s => (
                                                <a
                                                    key={s.id}
                                                    href={`#${s.id}`}
                                                    className={activeSub === s.id ? "on" : ""}
                                                    onClick={e => {
                                                        e.preventDefault();
                                                        goTo(s.id);
                                                    }}
                                                >
                                                    {s.title}
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {filteredChapters.length === 0 && (
                            <p className="dr-empty">No chapter matches “{query}”.</p>
                        )}
                    </nav>
                </aside>

                {/* Book content */}
                <main className="dr-main" ref={contentRef}>
                    {loading && !book ? (
                        <div className="dr-loading">
                            <Skeleton h={220} />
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
                                <span className="dr-orb dr-orb-a" aria-hidden="true" />
                                <span className="dr-orb dr-orb-b" aria-hidden="true" />
                                <div className="dr-cover-in">
                                    <span className="dr-kicker">
                                        <Icon name="sparkles" size={13} />
                                        {meta.kicker || "Documentation"}
                                    </span>
                                    <h1>{meta.title || "Email Sender"}</h1>
                                    {meta.subtitle && <p className="dr-sub">{meta.subtitle}</p>}

                                    {tags.length > 0 && (
                                        <div className="dr-tags">
                                            {tags.map(t => (
                                                <span key={t}>{t}</span>
                                            ))}
                                        </div>
                                    )}

                                    <div className="dr-stats">
                                        {meta.chapters ? (
                                            <div>
                                                <b>{meta.chapters}</b>
                                                <span>Chapters</span>
                                            </div>
                                        ) : null}
                                        {meta.minutes ? (
                                            <div>
                                                <b>{meta.minutes}</b>
                                                <span>Min read</span>
                                            </div>
                                        ) : null}
                                        {meta.edition && (
                                            <div>
                                                <b>{meta.edition}</b>
                                                <span>Edition</span>
                                            </div>
                                        )}
                                        {meta.updated && (
                                            <div>
                                                <b>{meta.updated}</b>
                                                <span>Updated</span>
                                            </div>
                                        )}
                                    </div>

                                    {chapters[0] && (
                                        <button
                                            type="button"
                                            className="dr-start"
                                            onClick={() => goTo(chapters[0].id)}
                                        >
                                            Start reading <Icon name="arrowRight" size={16} />
                                        </button>
                                    )}
                                </div>
                            </section>

                            {book?.frontHtml && (
                                <section
                                    className="dr-sheet dr-front dr-prose"
                                    dangerouslySetInnerHTML={{ __html: book.frontHtml }}
                                />
                            )}

                            {chapters.map((c, idx) => {
                                const next = chapters[idx + 1];
                                const prev = chapters[idx - 1];
                                return (
                                    <article key={c.id} id={c.id} className="dr-sheet dr-chapter">
                                        <header className="dr-ch-head">
                                            <span className="dr-ch-num">
                                                {String(idx + 1).padStart(2, "0")}
                                            </span>
                                            <div>
                                                <div className="dr-ch-kicker">
                                                    Chapter {idx + 1} of {chapters.length}
                                                </div>
                                                <h2 className="dr-ch-title">{c.title}</h2>
                                            </div>
                                        </header>
                                        <div
                                            className="dr-prose"
                                            dangerouslySetInnerHTML={{ __html: c.html }}
                                        />
                                        <nav className="dr-pager" aria-label="Chapter navigation">
                                            {prev ? (
                                                <button type="button" onClick={() => goTo(prev.id)}>
                                                    <small>
                                                        <Icon name="chevronLeft" size={13} /> Previous
                                                    </small>
                                                    <span>{prev.title}</span>
                                                </button>
                                            ) : (
                                                <i />
                                            )}
                                            {next ? (
                                                <button
                                                    type="button"
                                                    className="next"
                                                    onClick={() => goTo(next.id)}
                                                >
                                                    <small>
                                                        Next <Icon name="chevronRight" size={13} />
                                                    </small>
                                                    <span>{next.title}</span>
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className="next"
                                                    onClick={() =>
                                                        window.scrollTo({ top: 0, behavior: "smooth" })
                                                    }
                                                >
                                                    <small>
                                                        The end <Icon name="check" size={13} />
                                                    </small>
                                                    <span>Back to the top</span>
                                                </button>
                                            )}
                                        </nav>
                                    </article>
                                );
                            })}

                            <footer className="dr-foot">
                                <img src={logoMark} alt="" />
                                <p>
                                    Created by <b>Anubhab Dutta</b> · Live from{" "}
                                    <code>{meta.sourceName || "README.md"}</code>
                                </p>
                            </footer>
                        </>
                    )}
                </main>
            </div>

            {/* Mobile: floating "chapters" pill + back to top */}
            {book && (
                <div className="dr-fabs">
                    <button
                        type="button"
                        className="dr-chapters-pill"
                        onClick={() => setTocOpen(true)}
                        aria-label="Open chapters"
                    >
                        <Icon name="menu" size={16} />
                        <span>
                            {activeChapter
                                ? `${String(activeIdx + 1).padStart(2, "0")} · ${activeChapter.title}`
                                : "Chapters"}
                        </span>
                    </button>
                    <button
                        type="button"
                        className={`dr-top-fab ${showTop ? "show" : ""}`}
                        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                        aria-label="Back to top"
                        tabIndex={showTop ? 0 : -1}
                    >
                        <Icon name="chevronDown" size={18} />
                    </button>
                </div>
            )}
        </div>
    );
}
