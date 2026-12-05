import { useMemo, useState } from "react";
import Icon from "../../components/Icons";
import { SNIPPET_CATALOG } from "../../lib/embedForm";
import { LangBrandIcon } from "../otp/components/OtpBrandIcons";
import OtpSheetModal from "../otp/components/OtpSheetModal";

// Framework / language picker — a trigger button + a searchable popup with a
// tile grid grouped by ecosystem. Styles live in styles/send-embed.css (.se-*).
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
    const isFront = category === "frontend";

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

    return (
        <>
            <button
                type="button"
                className={`pop-trigger block se-pick otp-tap-target ${isFront ? "" : "back"} ${isOpen ? "open" : ""}`}
                onClick={() => {
                    setQuery("");
                    setOpen(true);
                }}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                aria-label={`${isFront ? "Form framework" : "Backend language"}: ${activeLang.label}`}
            >
                <span className="se-pick-ic" aria-hidden="true">
                    <LangBrandIcon id={activeLang.id} size={24} />
                </span>
                <span className="pop-trigger-text">
                    <span className="pop-trigger-label">{activeLang.label}</span>
                    <small>{activeLang.file}</small>
                </span>
                <Icon name="chevronDown" size={16} className="pop-chev" />
            </button>

            <OtpSheetModal
                open={isOpen}
                onClose={close}
                title={isFront ? "Choose a framework" : "Choose a language"}
                subtitle={
                    isFront
                        ? "A styled contact form that matches your Email Sender design"
                        : "Server-side POST — your API key never reaches the browser"
                }
                icon="code"
                tone={isFront ? "brand" : "orange"}
            >
                <div className="se-sheet" data-cat={category}>
                    <label className="se-search">
                        <Icon name="search" size={16} />
                        <input
                            data-autofocus="true"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder={
                                isFront
                                    ? "Search React, Vue, Flutter, WordPress…"
                                    : "Search Node, Flask, Go, Rust, Kotlin…"
                            }
                            aria-label="Search frameworks"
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
                    </label>

                    <div role="listbox" aria-label="Frameworks" className="se-groups">
                        {grouped.length === 0 && (
                            <p className="se-none">Nothing matches “{query}”. Try another name.</p>
                        )}
                        {grouped.map(group => (
                            <div key={group.id} style={{ marginBottom: 16 }}>
                                <div className="se-group-title">
                                    {group.label}
                                    <span>{group.items.length}</span>
                                </div>
                                <div className="se-grid">
                                    {group.items.map(item => {
                                        const on = item.id === activeLang.id;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                role="option"
                                                aria-selected={on}
                                                title={item.desc}
                                                className={`se-tile ${on ? "on" : ""}`}
                                                onClick={() => pick(item)}
                                            >
                                                <span className="se-tile-ic" aria-hidden="true">
                                                    <LangBrandIcon id={item.id} size={24} />
                                                </span>
                                                <b>{item.label}</b>
                                                <small>{item.file}</small>
                                                {item.badge && (
                                                    <span className="se-tile-badge">{item.badge}</span>
                                                )}
                                                {on && (
                                                    <span className="se-tile-check" aria-hidden="true">
                                                        <Icon name="check" size={12} strokeWidth={3} />
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </OtpSheetModal>
        </>
    );
}
