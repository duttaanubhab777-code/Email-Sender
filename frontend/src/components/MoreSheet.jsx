import { useEffect, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import Avatar from "./Avatar";
import Icon from "./Icons";
import { RoleBadge } from "./ui/Bits";
import { NAV } from "../lib/nav";
import { DOCS_URL } from "../services/api";

// Mobile bottom "More" sheet: all pages in one place, large tap targets, swipe down to dismiss.
export default function MoreSheet({
    open,
    onClose,
    user,
    isAdmin,
    pending,
    unread,
    theme,
    onToggleTheme,
    onSearch,
    onLogout,
    canInstall,
    onInstall
}) {
    const [mounted, setMounted] = useState(false);
    const [vis, setVis] = useState(false);
    const sheetRef = useRef(null);
    const drag = useRef({ y: 0, dy: 0, t: 0, on: false });

    useEffect(() => {
        if (open) {
            setMounted(true);
            const r = requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                    const el = sheetRef.current;
                    if (el) {
                        el.style.transform = "";
                        el.style.transition = "";
                    }
                    setVis(true);
                })
            );
            document.documentElement.classList.add("es-lock");
            return () => {
                cancelAnimationFrame(r);
                document.documentElement.classList.remove("es-lock");
            };
        }
        setVis(false);
        const t = setTimeout(() => setMounted(false), 300);
        return () => clearTimeout(t);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const h = e => e.key === "Escape" && onClose();
        window.addEventListener("keydown", h);
        return () => window.removeEventListener("keydown", h);
    }, [open, onClose]);

    // Support swipe-to-close by updating styles directly without triggering React re-renders, avoiding lag.
    function down(e) {
        drag.current = { y: e.clientY, dy: 0, t: performance.now(), on: true };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (sheetRef.current) sheetRef.current.style.transition = "none";
    }
    function move(e) {
        const d = drag.current;
        if (!d.on) return;
        d.dy = Math.max(0, e.clientY - d.y);
        if (sheetRef.current)
            sheetRef.current.style.transform = `translate3d(0,${d.dy}px,0)`;
    }
    function up() {
        const d = drag.current;
        if (!d.on) return;
        d.on = false;
        const speed = d.dy / Math.max(1, performance.now() - d.t);
        const el = sheetRef.current;
        if (d.dy > 110 || speed > 0.6) {
            if (el) {
                el.style.transition = "transform .24s cubic-bezier(.22,1,.36,1)";
                el.style.transform = "translate3d(0,105%,0)";
            }
            onClose();
        } else if (el) {
            el.style.transition = "transform .24s cubic-bezier(.22,1,.36,1)";
            el.style.transform = "";
        }
    }

    if (!mounted) return null;

    const tiles = group =>
        NAV.filter(n => n.group === group).map((n, i) => (
            <NavLink
                key={n.id}
                to={n.to}
                data-tone={n.tone}
                onClick={onClose}
                style={{ "--i": i }}
                className={({ isActive }) =>
                    `sheet-tile ${n.kill ? "kill" : ""} ${isActive ? "active" : ""}`
                }
            >
                <span className="sheet-tile-ic">
                    <Icon name={n.icon} size={21} />
                    {n.notif && unread > 0 && (
                        <span className="sheet-count">{unread > 99 ? "99+" : unread}</span>
                    )}
                    {n.badge && pending > 0 && (
                        <span className="sheet-count">{pending}</span>
                    )}
                </span>
                <span className="sheet-tile-label">{n.label}</span>
            </NavLink>
        ));

    return (
        <div
            className={`sheet-root ${vis ? "vis" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label="All pages"
        >
            <div className="sheet-dim" onClick={onClose} />
            <div className="sheet" ref={sheetRef}>
                <div
                    className="sheet-grab"
                    onPointerDown={down}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    aria-hidden="true"
                >
                    <span />
                </div>

                <div className="sheet-body">
                    <div className="sheet-user">
                        <Avatar src={user?.avatar} name={user?.fullName} size={44} />
                        <div className="sheet-who">
                            <b className="truncate">{user?.fullName}</b>
                            <small className="truncate">{user?.email}</small>
                        </div>
                        <RoleBadge user={user} />
                    </div>

                    <button
                        type="button"
                        className="sheet-search"
                        onClick={() => {
                            onClose();
                            setTimeout(onSearch, 120);
                        }}
                    >
                        <Icon name="search" size={17} />
                        <span>Search pages and actions…</span>
                    </button>

                    {isAdmin && (
                        <div className="adm-sheet-section">
                            <div className="sheet-title adm-sheet-head">
                                <span className="adm-sheet-badge">
                                    <Icon name="shieldCheck" size={14} /> Admin Command Center
                                </span>
                                {pending > 0 && (
                                    <span className="adm-sheet-pill">{pending} pending</span>
                                )}
                            </div>
                            <div className="sheet-grid adm-sheet-grid">{tiles("Administration")}</div>
                        </div>
                    )}

                    <div className="sheet-title">Workspace</div>
                    <div className="sheet-grid">{tiles("Workspace")}</div>

                    <div className="sheet-title">Quick settings</div>
                    <div className="sheet-chips">
                        <button type="button" className="sheet-chip" onClick={onToggleTheme}>
                            <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
                            {theme === "dark" ? "Light mode" : "Dark mode"}
                        </button>
                        <a
                            className="sheet-chip"
                            href={DOCS_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <Icon name="fileText" size={16} /> Docs
                        </a>
                        <NavLink to="/system/status" className="sheet-chip" onClick={onClose}>
                            <Icon name="activity" size={16} /> Status
                        </NavLink>
                        {canInstall && (
                            <button
                                type="button"
                                className="sheet-chip"
                                onClick={() => {
                                    onClose();
                                    onInstall();
                                }}
                            >
                                <Icon name="download" size={16} /> Install app
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        className="sheet-out"
                        onClick={() => {
                            onClose();
                            onLogout();
                        }}
                    >
                        <Icon name="logout" size={17} /> Sign out
                    </button>
                </div>
            </div>
        </div>
    );
}
