import Icon from "./Icons";
import { DOCS_URL } from "../services/api";

// Single shared developer documentation link hosted on Cloudflare Workers.
const extProps = {
    href: DOCS_URL,
    target: "_blank",
    rel: "noopener noreferrer"
};

// Display above Login and Register so users can access the documentation before signing up.
export function DocsPill() {
    return (
        <a {...extProps} className="docs-pill" title="Open the shared developer documentation">
            <Icon name="fileText" size={15} />
            <span>Docs</span>
        </a>
    );
}

// Display in the console top bar; it remains visible on mobile when the sidebar is hidden.
export function DocsIconLink() {
    return (
        <a
            {...extProps}
            className="btn-icon docs-icon-link"
            style={{ width: 38 }}
            aria-label="Open documentation"
            title="Documentation"
        >
            <Icon name="fileText" size={18} />
        </a>
    );
}

// Compact sidebar link
export function DocsSideLink() {
    return (
        <a {...extProps} className="side-link">
            <Icon name="fileText" size={17} />
            <span>Documentation</span>
        </a>
    );
}

// Inside the Account menu
export function DocsMenuItem() {
    return (
        <a {...extProps} className="menu-item" role="menuitem">
            <Icon name="fileText" size={16} /> Documentation
        </a>
    );
}

// Inline below Login / Register
export function DocsFootLink() {
    return (
        <p className="auth-foot docs-foot">
            <a {...extProps} className="link">
                <Icon name="fileText" size={14} /> Read the documentation
            </a>
        </p>
    );
}
