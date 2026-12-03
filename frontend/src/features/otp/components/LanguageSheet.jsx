import { useMemo, useState } from "react";
import Icon from "../../../components/Icons";
import { OTP_SNIPPET_TABS } from "../../../lib/otpSnippets";
import OtpSheetModal from "./OtpSheetModal";

const LANG_GROUPS = [
    {
        id: "js",
        label: "JavaScript",
        items: ["node", "next", "nuxt", "fastify", "bun", "react"]
    },
    {
        id: "python",
        label: "Python",
        items: ["fastapi", "flask", "django"]
    },
    {
        id: "php",
        label: "PHP",
        items: ["php", "wordpress"]
    },
    {
        id: "go",
        label: "Go",
        items: ["go"]
    },
    {
        id: "other",
        label: "Other (cURL)",
        items: ["curl"]
    }
];

const LANG_EMOJI = {
    node: "🟢",
    next: "▲",
    nuxt: "💚",
    fastify: "⚡",
    bun: "🥟",
    react: "⚛️",
    fastapi: "🚀",
    flask: "🧪",
    django: "🎸",
    php: "🐘",
    wordpress: "📝",
    go: "🐹",
    curl: "💻"
};

// ১৩টা ল্যাঙ্গুয়েজ পিলের বদলে ১টা বাটন + সার্চেবল গ্রুপড বটম-শীট
export default function LanguageSheet({
    value,
    onChange,
    externalOpen,
    onExternalOpenHandled
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");

    const isOpen = open || externalOpen;

    const activeLang =
        OTP_SNIPPET_TABS.find(l => l.id === value) || OTP_SNIPPET_TABS[0];

    const grouped = useMemo(() => {
        const q = query.trim().toLowerCase();
        return LANG_GROUPS.map(g => {
            const items = g.items
                .map(id => OTP_SNIPPET_TABS.find(t => t.id === id))
                .filter(Boolean)
                .filter(t => {
                    if (!q) return true;
                    return `${t.label} ${t.file} ${g.label} ${t.lang}`
                        .toLowerCase()
                        .includes(q);
                });
            return { ...g, items };
        }).filter(g => g.items.length > 0);
    }, [query]);

    function close() {
        setOpen(false);
        setQuery("");
        onExternalOpenHandled?.();
    }

    function pick(item) {
        onChange?.(item.id);
        close();
    }

    return (
        <>
            <button
                type="button"
                className="pop-trigger block otp-lang-trigger otp-tap-target"
                onClick={() => {
                    setQuery("");
                    setOpen(true);
                }}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
            >
                <span className="otp-lang-emoji" aria-hidden="true">
                    {LANG_EMOJI[activeLang.id] || "📄"}
                </span>
                <span className="pop-trigger-text">
                    <span className="pop-trigger-label">
                        Language: {activeLang.label}
                    </span>
                    <small className="mono">{activeLang.file}</small>
                </span>
                <Icon name="chevronDown" size={16} className="pop-chev" />
            </button>

            <OtpSheetModal
                open={isOpen}
                onClose={close}
                title="Choose your language"
                subtitle="Only the selected language's code is rendered"
                icon="code"
                tone="brand"
            >
                <div className="pop-search otp-host-search">
                    <Icon name="search" size={16} />
                    <input
                        data-autofocus="true"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder="Search Node, Flask, PHP, Go, cURL…"
                        aria-label="Search languages"
                    />
                    {query && (
                        <button
                            type="button"
                            className="btn-icon"
                            onClick={() => setQuery("")}
                            aria-label="Clear search"
                        >
                            <Icon name="x" size={14} />
                        </button>
                    )}
                </div>

                <div className="otp-lang-groups" role="listbox" aria-label="Languages">
                    {grouped.length === 0 && (
                        <p className="pop-none">No language matches “{query}”.</p>
                    )}
                    {grouped.map(group => (
                        <div key={group.id} className="otp-lang-group">
                            <div className="otp-lang-group-title">{group.label}</div>
                            <div className="otp-lang-group-items">
                                {group.items.map(item => {
                                    const active = item.id === activeLang.id;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            role="option"
                                            aria-selected={active}
                                            className={`pop-opt ${active ? "on" : ""}`}
                                            onClick={() => pick(item)}
                                        >
                                            <span
                                                className="otp-lang-opt-emoji"
                                                aria-hidden="true"
                                            >
                                                {LANG_EMOJI[item.id] || "📄"}
                                            </span>
                                            <span className="pop-opt-text">
                                                <b>{item.label}</b>
                                                <small className="mono">{item.file}</small>
                                            </span>
                                            <span className="pop-tick" aria-hidden="true">
                                                {active && (
                                                    <Icon
                                                        name="check"
                                                        size={15}
                                                        strokeWidth={3}
                                                    />
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </OtpSheetModal>
        </>
    );
}
