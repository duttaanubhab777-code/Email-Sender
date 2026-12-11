import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "./Icons";
import { NAV, getRecent, searchItems } from "../lib/nav";

// Opens on Ctrl/⌘ + K or "/" (or tapping the search icon on mobile).
// Search any page or action; shows "what you need now" suggestions when empty.

function Palette({
    onClose,
    isAdmin,
    pending,
    unread,
    pathname,
    actions = []
}) {
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const inputRef = useRef(null);
    const listRef = useRef(null);

    // Lock background scroll while open; restore focus to the previous element on close
    useEffect(() => {
        const prev = document.activeElement;
        document.documentElement.classList.add("es-lock");
        inputRef.current?.focus({ preventScroll: true });
        return () => {
            document.documentElement.classList.remove("es-lock");
            if (prev && document.contains(prev)) prev.focus?.({ preventScroll: true });
        };
    }, []);

    const navItems = useMemo(
        () =>
            NAV.filter(n => !n.admin || isAdmin).map(n => ({
                ...n,
                kind: "nav",
                count: n.notif ? unread : n.badge ? pending : 0
            })),
        [isAdmin, unread, pending]
    );
    const actionItems = useMemo(
        () => actions.map(a => ({ ...a, kind: "action" })),
        [actions]
    );

    // Group results: all matches when searching, smart suggestions when empty
    const groups = useMemo(() => {
        const q = query.trim();
        if (q) {
            const found = searchItems([...navItems, ...actionItems], q);
            return found.length ? [{ title: "Results", items: found }] : [];
        }
        const used = new Set();
        const take = list => {
            list.forEach(i => used.add(i.id));
            return list;
        };
        const out = [];
        const attention = take(navItems.filter(n => n.count > 0));
        if (attention.length)
            out.push({ title: "Needs your attention", items: attention });
        const recent = take(
            getRecent()
                .map(id => navItems.find(n => n.id === id))
                .filter(n => n && !used.has(n.id) && n.to !== pathname)
                .slice(0, 3)
        );
        if (recent.length) out.push({ title: "Recent", items: recent });
        const rest = navItems.filter(n => !used.has(n.id));
        const workspace = rest.filter(n => !n.admin);
        const admin = rest.filter(n => n.admin);
        if (workspace.length) out.push({ title: "Go to", items: workspace });
        if (admin.length) out.push({ title: "Administration", items: admin });
        if (actionItems.length) out.push({ title: "Actions", items: actionItems });
        return out;
    }, [query, navItems, actionItems, pathname]);

    const flat = useMemo(() => groups.flatMap(g => g.items), [groups]);

    useEffect(() => {
        listRef.current
            ?.querySelector(`[data-i="${active}"]`)
            ?.scrollIntoView({ block: "nearest" });
    }, [active]);

    function pick(item) {
        onClose();
        if (item.kind === "nav") navigate(item.to);
        else item.run?.();
    }

    function onKeyDown(e) {
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive(i => (flat.length ? (i + 1) % flat.length : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive(i => (flat.length ? (i - 1 + flat.length) % flat.length : 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (flat[active]) pick(flat[active]);
        } else if (e.key === "Escape") {
            e.preventDefault();
            onClose();
        }
    }

    let idx = -1;
    return (
        <div
            className="cmdk-overlay"
            onMouseDown={e => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                className="cmdk"
                role="dialog"
                aria-modal="true"
                aria-label="Search pages and actions"
            >
                <div className="cmdk-input">
                    <Icon name="search" size={18} />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={e => {
                            setQuery(e.target.value);
                            setActive(0);
                        }}
                        onKeyDown={onKeyDown}
                        placeholder="Search pages and actions…"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls="cmdk-list"
                        aria-activedescendant={flat.length ? `cmdk-${active}` : undefined}
                        autoComplete="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint="go"
                    />
                    <button
                        type="button"
                        className="cmdk-close"
                        onClick={onClose}
                        aria-label="Close search"
                    >
                        <Icon name="x" size={16} />
                    </button>
                </div>

                <div className="cmdk-list" id="cmdk-list" role="listbox" ref={listRef}>
                    {groups.map(g => (
                        <div className="cmdk-group" key={g.title}>
                            <div className="cmdk-title">{g.title}</div>
                            {g.items.map(item => {
                                idx += 1;
                                const i = idx;
                                return (
                                    <button
                                        type="button"
                                        key={`${item.kind}-${item.id}`}
                                        id={`cmdk-${i}`}
                                        data-i={i}
                                        role="option"
                                        aria-selected={i === active}
                                        className={`cmdk-item ${i === active ? "on" : ""} ${item.kill ? "kill" : ""}`}
                                        onMouseMove={() => setActive(i)}
                                        onClick={() => pick(item)}
                                    >
                                        <span className="cmdk-ic">
                                            <Icon name={item.icon} size={17} />
                                        </span>
                                        <span className="cmdk-txt">
                                            <b>{item.label}</b>
                                            {item.hint && <small>{item.hint}</small>}
                                        </span>
                                        {item.count > 0 && (
                                            <span className={`cmdk-count ${item.notif ? "green" : ""}`}>
                                                {item.count > 99 ? "99+" : item.count}
                                            </span>
                                        )}
                                        {item.keys && (
                                            <kbd className="cmdk-k">G {item.keys.toUpperCase()}</kbd>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                    {!flat.length && (
                        <div className="cmdk-empty">
                            <Icon name="search" size={22} />
                            <b>Nothing matches “{query.trim()}”</b>
                            <small>Try “key”, “form”, “password”, “dark” or “users”.</small>
                        </div>
                    )}
                </div>

                <div className="cmdk-foot">
                    <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
                    <span><kbd>↵</kbd> open</span>
                    <span><kbd>G</kbd> then a letter jumps anywhere</span>
                </div>
            </div>
        </div>
    );
}

export default function CommandPalette({ open, ...rest }) {
    // Renders nothing while closed (starts fresh on open so previous search doesn't stick)
    return open ? <Palette {...rest} /> : null;
}
