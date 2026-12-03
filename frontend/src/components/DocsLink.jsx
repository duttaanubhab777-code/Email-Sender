import { Link } from "react-router-dom";
import Icon from "./Icons";

// ইন-অ্যাপ ফাস্ট Docs রাউট (/guide ও /guide/otp) — React Router দিয়ে 0ms-এ অ্যাপের ভেতরেই খোলে!
const props = { to: "/guide" };

// Login / Register এর উপরে: নিবন্ধন না করা ইউজারও দেখতে পায়
export function DocsPill() {
    return (
        <Link {...props} className="docs-pill" title="Open the documentation book">
            <Icon name="fileText" size={15} />
            <span>Docs</span>
        </Link>
    );
}

// Console এর টপবারে (মোবাইলেও দেখা যায়, কারণ sidebar লুকানো থাকে)
export function DocsIconLink() {
    return (
        <Link
            {...props}
            className="btn-icon docs-icon-link"
            style={{ width: 38 }}
            aria-label="Open documentation"
            title="Documentation"
        >
            <Icon name="fileText" size={18} />
        </Link>
    );
}

// Sidebar এর ছোট লিংক
export function DocsSideLink() {
    return (
        <Link {...props} className="side-link">
            <Icon name="fileText" size={17} />
            <span>Documentation</span>
        </Link>
    );
}

// Account মেনুর ভেতরে
export function DocsMenuItem() {
    return (
        <Link {...props} className="menu-item" role="menuitem">
            <Icon name="fileText" size={16} /> Documentation
        </Link>
    );
}

// Login / Register এর নিচে লাইনে
export function DocsFootLink() {
    return (
        <p className="auth-foot docs-foot">
            <Link {...props} className="link">
                <Icon name="fileText" size={14} /> Read the documentation
            </Link>
        </p>
    );
}
