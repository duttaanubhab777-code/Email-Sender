import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../../components/Icons";

const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Displays a centered dialog on desktop and a bottom sheet on mobile, reusing the animations from popups.css.
// Supports focus trapping, Escape-to-close, aria-labelledby, and swipe-to-close on mobile.
export default function OtpSheetModal({
    open,
    onClose,
    title,
    subtitle,
    icon,
    tone = "",
    wide = false,
    busy = false,
    children,
    footer
}) {
    const titleId = useId();
    const [closing, setClosing] = useState(false);
    const sheetRef = useRef(null);
    const prevFocusRef = useRef(null);
    const drag = useRef({ y: 0, dy: 0, t: 0, on: false });

    const requestClose = useCallback(() => {
        if (busy) return;
        setClosing(true);
        setTimeout(() => {
            setClosing(false);
            onClose?.();
        }, 170);
    }, [busy, onClose]);

    // Page scroll lock, focus trap, and Esc handling
    useEffect(() => {
        if (!open) return;
        prevFocusRef.current = document.activeElement;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const focusFirst = requestAnimationFrame(() => {
            const root = sheetRef.current;
            if (!root) return;
            const auto = root.querySelector("[data-autofocus='true']");
            const first = auto || root.querySelector(FOCUSABLE);
            (first || root).focus?.({ preventScroll: true });
        });

        const onKey = e => {
            if (e.key === "Escape") {
                e.stopPropagation();
                requestClose();
                return;
            }
            if (e.key !== "Tab" || !sheetRef.current) return;
            const nodes = Array.from(sheetRef.current.querySelectorAll(FOCUSABLE)).filter(
                el => el.offsetParent !== null
            );
            if (!nodes.length) {
                e.preventDefault();
                return;
            }
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        window.addEventListener("keydown", onKey, true);
        return () => {
            cancelAnimationFrame(focusFirst);
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", onKey, true);
            prevFocusRef.current?.focus?.({ preventScroll: true });
        };
    }, [open, requestClose]);

    // Drag handle down to dismiss on mobile
    function onPointerDown(e) {
        if (busy) return;
        drag.current = { y: e.clientY, dy: 0, t: performance.now(), on: true };
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (sheetRef.current) sheetRef.current.style.transition = "none";
    }
    function onPointerMove(e) {
        const d = drag.current;
        if (!d.on) return;
        d.dy = Math.max(0, e.clientY - d.y);
        if (sheetRef.current) {
            sheetRef.current.style.transform = `translate3d(0,${d.dy}px,0)`;
        }
    }
    function onPointerUp() {
        const d = drag.current;
        if (!d.on) return;
        d.on = false;
        const speed = d.dy / Math.max(1, performance.now() - d.t);
        const el = sheetRef.current;
        if (d.dy > 100 || speed > 0.6) {
            requestClose();
        } else if (el) {
            el.style.transition = "transform .22s cubic-bezier(.22,1,.36,1)";
            el.style.transform = "";
        }
    }

    if (!open) return null;

    return createPortal(
        <div className={`pop-root ${closing ? "closing" : ""}`} role="presentation">
            <div className="pop-dim" onClick={requestClose} />
            <div
                ref={sheetRef}
                tabIndex={-1}
                className={`pop-sheet otp-sheet ${wide ? "otp-sheet-wide" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
            >
                <div
                    className="pop-grab"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                >
                    <span />
                </div>

                <div className="pop-head">
                    {icon && (
                        <span className={`otp-sheet-ic ${tone ? `t-${tone}` : ""}`}>
                            <Icon name={icon} size={19} />
                        </span>
                    )}
                    <div className="pop-head-text">
                        <h3 id={titleId}>{title}</h3>
                        {subtitle && <small>{subtitle}</small>}
                    </div>
                    <button
                        type="button"
                        className="btn-icon otp-tap-target"
                        onClick={requestClose}
                        disabled={busy}
                        aria-label="Close dialog"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </div>

                <div className="otp-sheet-body">{children}</div>

                {footer && <div className="pop-foot otp-sheet-foot">{footer}</div>}
            </div>
        </div>,
        document.body
    );
}
