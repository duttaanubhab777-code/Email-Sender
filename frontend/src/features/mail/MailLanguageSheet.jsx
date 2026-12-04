import { useMemo, useState } from "react";
import Icon from "../../components/Icons";
import { SNIPPET_CATALOG } from "../../lib/embedForm";
import { LangBrandIcon } from "../otp/components/OtpBrandIcons";
import OtpSheetModal from "../otp/components/OtpSheetModal";

// OTP Studio-এর LanguageSheet-এর মতো সার্চেবল গ্রুপড পপআপ — সব অফিসিয়াল SVG আইকন (কোনো ইমোজি নেই)
export default function MailLanguageSheet({
    category = "frontend", // "frontend" | "backend"
    value,
    onChange,
    externalOpen,
    onExternalOpenHandled
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");

    const isOpen = open || externalOpen;

    const categoryItems = useMemo(
        () => SNIPPET_CATALOG.filter(item => item.category === category),
        [category]
    );

    const activeLang =
        categoryItems.find(l => l.id === value) || categoryItems[0] || SNIPPET_CATALOG[0];

    const grouped = useMemo(() => {
        const q = query.trim().toLowerCase();
        const map = new Map();
        for (const item of categoryItems) {
            if (
                q &&
                !`${item.label} ${item.file} ${item.group} ${item.desc || ""} ${item.badge || ""}`
                    .toLowerCase()
                    .includes(q)
            ) {
                continue;
            }
            if (!map.has(item.group)) map.set(item.group, []);
            map.get(item.group).push(item);
        }
        return [...map.entries()].map(([label, items]) => ({ id: label, label, items }));
    }, [categoryItems, query]);

    function close() {
        setOpen(false);
        setQuery("");
        onExternalOpenHandled?.();
    }

    function pick(item) {
        onChange?.(item.id);
        close();
    }

    const isFront = category === "frontend";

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
                <span className="otp-lang-svg-wrap" aria-hidden="true">
                    <LangBrandIcon id={activeLang.id} size={20} />
                </span>
                <span className="pop-trigger-text">
                    <span className="pop-trigger-label">
                        {isFront ? "Form framework" : "Backend language"}: {activeLang.label}
                    </span>
                    <small className="mono">{activeLang.file}</small>
                </span>
                <Icon name="chevronDown" size={16} className="pop-chev" />
            </button>

            <OtpSheetModal
                open={isOpen}
                onClose={close}
                title={isFront ? "Choose Frontend / App framework" : "Choose Backend language"}
                subtitle={
                    isFront
                        ? "Styled contact form UI matching Email Sender design"
                        : "Server-side HTTP POST with your API key kept secret"
                }
                icon="code"
                tone={isFront ? "brand" : "orange"}
            >
                <div className="pop-search otp-host-search">
                    <Icon name="search" size={16} />
                    <input
                        data-autofocus="true"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        placeholder={
                            isFront
                                ? "Search HTML, React, Vue, Svelte, Tailwind, Flutter, WordPress..."
                                : "Search Node, Bun, Flask, Django, FastAPI, Rust, Kotlin, Elixir..."
                        }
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
                        <p className="pop-none">No language matches &ldquo;{query}&rdquo;.</p>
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
                                            <span className="otp-lang-opt-svg" aria-hidden="true">
                                                <LangBrandIcon id={item.id} size={22} />
                                            </span>
                                            <span className="pop-opt-text">
                                                <span className="pop-opt-head">
                                                    <b>{item.label}</b>
                                                    {item.badge && (
                                                        <span className="pop-opt-tag">
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                </span>
                                                <small>{item.desc}</small>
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
