import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../Icons";
import { useToast } from "../Toast";

// =====================================================
// PopSelect — popup picker replacing native <select>
//   • Bottom sheet on mobile (swipe down to dismiss), centered dialog on desktop
//   • Each option supports an icon + short description + tone (danger / green / orange / brand)
//   • Automatically shows a search box when there are more than 8 options
//   • Keyboard: ↑ ↓ Home End Enter Esc
//   • Shows a brief toast on selection (configurable/disableable via the feedback prop)
//
// options = [{ value, label, desc?, icon?, tone?, disabled?, note? }]
// =====================================================
export default function PopSelect({
    value,
    onChange,
    options,
    title = "Choose an option",
    subtitle,
    placeholder = "Select…",
    id,
    className = "",
    size = "md", // md | sm
    disabled = false,
    block = true,
    feedback = true, // true | false | string | (option) => string
    searchable, // undefined = auto (when more than 8 options)
    footer, // ({ close }) => ReactNode — e.g., a "Enter custom name" input box
    triggerLabel, // For rendering custom content inside the trigger button
    triggerNote,
    ariaLabel,
    style
}) {
    const toast = useToast();
    const uid = useId();
    const [open, setOpen] = useState(false);
    const [closing, setClosing] = useState(false);
    const [q, setQ] = useState("");
    const [hi, setHi] = useState(0);
    const triggerRef = useRef(null);
    const listRef = useRef(null);
    const sheetRef = useRef(null);
    const drag = useRef({ y: 0, dy: 0, t: 0, on: false });

    const selected = options.find(o => String(o.value) === String(value));
    const showSearch = searchable ?? options.length > 8;

    const visible = useMemo(() => {
        const s = q.trim().toLowerCase();
        if (!s) return options;
        return options.filter(o =>
            `${o.label} ${o.tag || ""} ${o.desc || ""} ${o.keywords || ""}`.toLowerCase().includes(s)
        );
    }, [options, q]);

    const close = useCallback(() => {
        setClosing(true);
        setTimeout(() => {
            setOpen(false);
            setClosing(false);
            setQ("");
            triggerRef.current?.focus({ preventScroll: true });
        }, 170);
    }, []);

    const openIt = () => {
        if (disabled) return;
        const idx = Math.max(
            0,
            options.findIndex(o => String(o.value) === String(value))
        );
        setHi(idx);
        setOpen(true);
    };

    // Lock background page scroll + Esc to close
    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKey = e => {
            if (e.key === "Escape") {
                e.stopPropagation();
                close();
            }
        };
        window.addEventListener("keydown", onKey, true);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener("keydown", onKey, true);
        };
    }, [open, close]);

    // Scroll the selected option into view
    useEffect(() => {
        if (!open) return;
        requestAnimationFrame(() => {
            listRef.current
                ?.querySelector("[data-hi='true']")
                ?.scrollIntoView({ block: "nearest" });
        });
    }, [open, hi]);

    function pick(o) {
        if (o.disabled) {
            toast.warning(o.note || `${o.label} is not available right now.`);
            return;
        }
        try {
            navigator.vibrate?.(8);
        } catch {
            /* Ignore if vibrate is unsupported */
        }
        onChange?.(o.value, o);
        if (feedback !== false && String(o.value) !== String(value)) {
            const msg =
                typeof feedback === "function"
                    ? feedback(o)
                    : typeof feedback === "string"
                      ? `${feedback}: ${o.label}`
                      : `${title.replace(/^(choose|select|pick)\s+/i, "")}: ${o.label}`;
            toast.tap(msg);
        }
        close();
    }

    function onKeyDown(e) {
        if (!visible.length) return;
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setHi(i => Math.min(visible.length - 1, i + 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi(i => Math.max(0, i - 1));
        } else if (e.key === "Home") {
            e.preventDefault();
            setHi(0);
        } else if (e.key === "End") {
            e.preventDefault();
            setHi(visible.length - 1);
        } else if (e.key === "Enter") {
            e.preventDefault();
            const o = visible[hi];
            if (o) pick(o);
        }
    }

    // Swipe down on the mobile drag handle to dismiss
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
        if (d.dy > 100 || speed > 0.6) {
            close();
        } else if (el) {
            el.style.transition = "transform .22s cubic-bezier(.22,1,.36,1)";
            el.style.transform = "";
        }
    }

    const listId = `${uid}-list`;

    return (
        <>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                className={`pop-trigger ${size === "sm" ? "sm" : ""} ${block ? "block" : ""} ${selected?.tone ? `t-${selected.tone}` : ""} ${open ? "open" : ""} ${className}`}
                onClick={openIt}
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
                style={style}
            >
                {selected?.icon && (
                    <span className="pop-trigger-ic">
                        <Icon name={selected.icon} size={size === "sm" ? 14 : 16} />
                    </span>
                )}
                <span className="pop-trigger-text">
                    <span className="pop-trigger-label">
                        {triggerLabel ?? selected?.label ?? placeholder}
                    </span>
                    {triggerNote && !size.startsWith("sm") && (
                        <small>{triggerNote}</small>
                    )}
                </span>
                <Icon name="chevronDown" size={16} className="pop-chev" />
            </button>

            {open &&
                createPortal(
                    <div
                        className={`pop-root ${closing ? "closing" : ""}`}
                        role="presentation"
                    >
                        <div className="pop-dim" onClick={close} />
                        <div
                            ref={sheetRef}
                            className="pop-sheet"
                            role="dialog"
                            aria-modal="true"
                            aria-label={title}
                            onKeyDown={onKeyDown}
                        >
                            <div
                                className="pop-grab"
                                onPointerDown={down}
                                onPointerMove={move}
                                onPointerUp={up}
                                onPointerCancel={up}
                            >
                                <span />
                            </div>
                            <div className="pop-head">
                                <div className="pop-head-text">
                                    <h3>{title}</h3>
                                    {subtitle && <small>{subtitle}</small>}
                                </div>
                                <button
                                    type="button"
                                    className="btn-icon"
                                    onClick={close}
                                    aria-label="Close"
                                >
                                    <Icon name="x" size={18} />
                                </button>
                            </div>

                            {showSearch && (
                                <div className="pop-search">
                                    <Icon name="search" size={16} />
                                    <input
                                        autoFocus
                                        value={q}
                                        onChange={e => {
                                            setQ(e.target.value);
                                            setHi(0);
                                        }}
                                        placeholder="Search…"
                                        aria-label="Search options"
                                        aria-controls={listId}
                                    />
                                </div>
                            )}

                            <div
                                ref={listRef}
                                id={listId}
                                className="pop-list"
                                role="listbox"
                                aria-label={title}
                            >
                                {visible.length === 0 && (
                                    <p className="pop-none">Nothing matches “{q}”.</p>
                                )}
                                {visible.map((o, i) => {
                                    const on = String(o.value) === String(value);
                                    return (
                                        <button
                                            key={String(o.value)}
                                            type="button"
                                            role="option"
                                            aria-selected={on}
                                            data-hi={i === hi}
                                            className={`pop-opt ${o.tone ? `t-${o.tone}` : ""} ${on ? "on" : ""} ${o.disabled ? "off" : ""} ${i === hi ? "hi" : ""}`}
                                            onMouseEnter={() => setHi(i)}
                                            onClick={() => pick(o)}
                                            style={{ "--i": Math.min(i, 9) }}
                                        >
                                            {o.icon && (
                                                <span className="pop-opt-ic">
                                                    <Icon name={o.icon} size={18} />
                                                </span>
                                            )}
                                            <span className="pop-opt-text">
                                                <span className="pop-opt-head"><b>{o.label}</b>{o.tag && <span className="pop-opt-tag">{o.tag}</span>}</span>
                                                {(o.desc || (o.disabled && o.note)) && (
                                                    <small>
                                                        {o.disabled && o.note ? o.note : o.desc}
                                                    </small>
                                                )}
                                            </span>
                                            <span className="pop-tick" aria-hidden="true">
                                                {on && <Icon name="check" size={16} strokeWidth={3} />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {footer && (
                                <div className="pop-foot">{footer({ close })}</div>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}
