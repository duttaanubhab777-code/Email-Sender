import { useEffect } from "react";
import { createPortal } from "react-dom";
import Icon from "../Icons";

// subtitle = Small text below the heading; footer = a row of buttons fixed at the bottom and visible while scrolling.
export default function Drawer({
    open,
    onClose,
    title,
    subtitle,
    footer,
    children
}) {
    useEffect(() => {
        if (!open) return;
        const onKey = e => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden"; // Prevent the page behind the drawer from scrolling.
        return () => {
            window.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [open, onClose]);
    if (!open) return null;
    // Portal: mount the drawer directly under <body>. Otherwise, it would remain trapped inside .shell (z-index: 1)
    // and appear behind the top bar, bottom tab bar, and watermark.
    return createPortal(
        <>
            <div className="drawer-backdrop" onClick={onClose} />
            <aside
                className="drawer"
                role="dialog"
                aria-modal="true"
                aria-label={title}
            >
                <div className="drawer-head">
                    <div className="drawer-title">
                        <h3>{title}</h3>
                        {subtitle && <small>{subtitle}</small>}
                    </div>
                    <button
                        className="btn-icon"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <Icon name="x" size={18} />
                    </button>
                </div>
                <div className="drawer-body">{children}</div>
                {footer && <div className="drawer-foot">{footer}</div>}
            </aside>
        </>,
        document.body
    );
}
