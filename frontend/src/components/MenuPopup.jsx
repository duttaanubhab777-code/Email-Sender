import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink } from "react-router-dom";
import Icon from "./Icons";
import { NAV, searchItems } from "../lib/nav";
import { DOCS_URL } from "../services/api";

// The "Menu" popup beside the search button brings all pages together with searchable, color-coded icons.
// It appears as a popover below the button on desktop and as a bottom sheet on mobile.
export default function MenuPopup({
    open,
    onClose,
    anchorRef,
    isAdmin,
    pending,
    unread,
    pathname,
    onSearch
}) {
    const [q, setQ] = useState("");
    const [closing, setClosing] = useState(false);
    const [top, setTop] = useState(68);
    const boxRef = useRef(null);

    const close = () => {
        setClosing(true);
        setTimeout(() => {
            setClosing(false);
            setQ("");
            onClose();
        }, 160);
    };

    // Horizontally centered directly below the top bar on desktop
    useLayoutEffect(() => {
        if (!open) return;
        const r = anchorRef?.current?.getBoundingClientRect();
        if (r) {
            setTop(Math.min(Math.max(12, Math.round(r.bottom + 10)), 110));
        }
    }, [open, anchorRef]);

    useEffect(() => {
        if (!open) return;
        const onKey = e => e.key === "Escape" && close();
        window.addEventListener("keydown", onKey);
        document.documentElement.classList.add("es-lock");
        return () => {
            window.removeEventListener("keydown", onKey);
            document.documentElement.classList.remove("es-lock");
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const items = useMemo(
        () => NAV.filter(n => !n.admin || isAdmin),
        [isAdmin]
    );
    const shown = useMemo(() => searchItems(items, q), [items, q]);

    if (!open) return null;

    const groups = ["Workspace", "Administration"]
        .map(g => ({ name: g, list: shown.filter(n => n.group === g) }))
        .filter(g => g.list.length);

    return createPortal(
        <div className={`mp-root ${closing ? "closing" : ""}`}>
            <div className="mp-dim" onClick={close} />
            <div
                ref={boxRef}
                className="mp-box"
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                style={{ "--mp-top": `${top}px` }}
            >
                <div className="mp-grab" aria-hidden="true">
                    <span />
                </div>
                <div className="mp-head">
                    <div className="mp-find">
                        <Icon name="search" size={16} />
                        <input
                            autoFocus
                            value={q}
                            onChange={e => setQ(e.target.value)}
                            placeholder="Find a page…"
                            aria-label="Find a page"
                        />
                    </div>
                    <button
                        type="button"
                        className="btn-icon"
                        onClick={close}
                        aria-label="Close menu"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </div>

                <div className="mp-body">
                    {groups.length === 0 && (
                        <p className="pop-none">No page matches “{q}”.</p>
                    )}
                    {groups.map(g => (
                        <section key={g.name} className="mp-group">
                            <h4>{g.name}</h4>
                            <div className="mp-grid">
                                {g.list.map((n, i) => {
                                    const count = n.notif
                                        ? unread
                                        : n.badge
                                          ? pending
                                          : 0;
                                    return (
                                        <NavLink
                                            key={n.id}
                                            to={n.to}
                                            data-tone={n.tone}
                                            onClick={close}
                                            style={{ "--i": Math.min(i, 8) }}
                                            className={`mp-item ${n.kill ? "kill" : ""} ${pathname === n.to ? "on" : ""}`}
                                        >
                                            <span className="mp-ic">
                                                <Icon name={n.icon} size={19} />
                                            </span>
                                            <span className="mp-txt">
                                                <b>{n.label}</b>
                                                <small>{n.hint}</small>
                                            </span>
                                            {count > 0 && (
                                                <span className="mp-count">
                                                    {count > 99 ? "99+" : count}
                                                </span>
                                            )}
                                            {pathname === n.to && (
                                                <Icon name="check" size={15} strokeWidth={3} className="mp-now" />
                                            )}
                                        </NavLink>
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>

                <div className="mp-foot">
                    <button
                        type="button"
                        onClick={() => {
                            close();
                            setTimeout(onSearch, 180);
                        }}
                    >
                        <Icon name="command" size={15} /> Search actions
                    </button>
                    <NavLink to="/system/status" onClick={close}>
                        <Icon name="activity" size={15} /> System status
                    </NavLink>
                    <button
                        type="button"
                        onClick={() => {
                            window.open(DOCS_URL, "_blank", "noopener,noreferrer");
                            close();
                        }}
                    >
                        <Icon name="fileText" size={15} /> Docs
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}
