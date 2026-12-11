import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useToast } from "./Toast";
import { getAdminStats, DOCS_URL } from "../services/api";
import useInstall from "../hooks/useInstall";
import Avatar from "./Avatar";
import Icon from "./Icons";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import CommandPalette from "./CommandPalette";
import MoreSheet from "./MoreSheet";
import MenuPopup from "./MenuPopup";
import Watermark from "./Watermark";
import {
    NotificationProvider,
    useNotifications
} from "../context/NotificationContext";
import { PushPrompt } from "./PushControls";
import { InstallMenuItem, InstallPrompt, OfflineBar } from "./InstallApp";
import { Brand, LogoMark } from "./Logo";
import { DocsIconLink, DocsMenuItem, DocsSideLink } from "./DocsLink";
import { RoleBadge } from "./ui/Bits";
import { NAV, TITLES, isAdminPath, pushRecent } from "../lib/nav";

const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");

// Bottom tab bar (mobile): 4 most-used items + "More" (everything else lives there)
const TABS = [
    { to: "/users/dashboard", label: "Home", icon: "home", tone: "brand" },
    { to: "/apiKeys/all", label: "Keys", icon: "key", tone: "orange" },
    { to: "/mail/send", label: "Send", icon: "send", tone: "brand" },
    { to: "/otp-studio", label: "OTP", icon: "sparkles", tone: "green" },
    {
        to: "/notifications",
        label: "Alerts",
        icon: "bell",
        tone: "danger",
        notif: true
    }
];
const tabIndex = p => {
    const i = TABS.findIndex(t => t.to === p);
    return i === -1 ? TABS.length : i; // Highlight "More" on all remaining pages
};

function SideLink({ item, pending, unread }) {
    return (
        <NavLink
            to={item.to}
            data-tone={item.tone}
            className={({ isActive }) =>
                `side-link ${item.kill ? "kill" : ""} ${isActive ? "active" : ""}`
            }
        >
            <Icon name={item.icon} size={17} />
            <span>{item.label}</span>
            {item.badge && pending > 0 && (
                <span className="count">{pending}</span>
            )}
            {item.notif && unread > 0 && (
                <span className="count green">{unread > 99 ? "99+" : unread}</span>
            )}
            {item.keys && !(item.badge && pending > 0) && !(item.notif && unread > 0) && (
                <kbd className="side-k">G {item.keys.toUpperCase()}</kbd>
            )}
        </NavLink>
    );
}

// Notification provider wraps the entire console (bell + sidebar badge + page share the same count)
export default function ConsoleLayout() {
    return (
        <NotificationProvider>
            <ConsoleShell />
        </NotificationProvider>
    );
}

function ConsoleShell() {
    const { user, logout } = useAuth();
    const { unread } = useNotifications();
    const { theme, toggle: toggleTheme } = useTheme();
    const install = useInstall();
    const toast = useToast();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const isAdmin = user?.role === "admin";
    const [pending, setPending] = useState(0);
    const [menuOpen, setMenuOpen] = useState(false);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [navOpen, setNavOpen] = useState(false);
    const navBtnRef = useRef(null);
    const menuRef = useRef(null);
    const gTimer = useRef(0);

    // Pending approval count for Super Admin (red badge in sidebar)
    useEffect(() => {
        if (!user?.isSuperAdmin) return;
        let alive = true;
        const load = () =>
            getAdminStats()
                .then(s => alive && setPending(s.pendingApprovals || 0))
                .catch(() => {});
        load();
        const id = setInterval(load, 60000);
        return () => {
            alive = false;
            clearInterval(id);
        };
    }, [user?.isSuperAdmin, pathname]);

    // On route change: close menu/sheet, record in recent list, center active admin tab
    useEffect(() => {
        setMenuOpen(false);
        setSheetOpen(false);
        setNavOpen(false);
        pushRecent(pathname);
        requestAnimationFrame(() =>
            document
                .querySelector(".admin-tabs .tab-btn.active")
                ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" })
        );
    }, [pathname]);

    useEffect(() => {
        if (!menuOpen) return;
        const h = e => {
            if (menuRef.current && !menuRef.current.contains(e.target))
                setMenuOpen(false);
        };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
    }, [menuOpen]);

    const openPalette = useCallback(() => {
        setMenuOpen(false);
        setSheetOpen(false);
        setPaletteOpen(true);
    }, []);

    // Keyboard shortcuts: Ctrl/⌘+K or "/" opens search; press "g" followed by a key to navigate directly to a page.
    useEffect(() => {
        const onKey = e => {
            const t = e.target;
            const typing =
                t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName || "");

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                setPaletteOpen(o => !o);
                return;
            }
            if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

            if (e.key === "/") {
                e.preventDefault();
                openPalette();
                return;
            }
            const k = e.key.toLowerCase();
            if (gTimer.current && Date.now() - gTimer.current < 1200) {
                gTimer.current = 0;
                const hit = NAV.find(n => n.keys === k && (!n.admin || isAdmin));
                if (hit) {
                    e.preventDefault();
                    navigate(hit.to);
                }
                return;
            }
            if (k === "g") gTimer.current = Date.now();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [isAdmin, navigate, openPalette]);

    const handleLogout = useCallback(async () => {
        try {
            await logout();
        } catch {
            /* Local state has been cleared regardless of the cookie state. */
        }
        toast.success("You have successfully logged out.");
        navigate("/users/login", { replace: true });
    }, [logout, toast, navigate]);

    const actions = useMemo(
        () => [
            {
                id: "theme",
                label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
                icon: theme === "dark" ? "sun" : "moon",
                hint: "Change the look of the app",
                words: "theme dark light mode appearance night day color",
                run: toggleTheme
            },
            {
                id: "docs",
                label: "Open documentation",
                icon: "fileText",
                hint: "The full guide, opens in a new tab",
                words: "docs help guide book readme manual how to",
                run: () => window.open(DOCS_URL, "_blank", "noopener,noreferrer")
            },
            {
                id: "status",
                label: "System status",
                icon: "activity",
                hint: "Is everything running?",
                words: "status health uptime online server down",
                run: () => navigate("/system/status")
            },
            ...(install.canInstall && !install.installed
                ? [
                      {
                          id: "install",
                          label: "Install app",
                          icon: "download",
                          hint: "Add Email Sender to your home screen",
                          words: "install pwa app home screen download",
                          run: () => install.install()
                      }
                  ]
                : []),
            {
                id: "logout",
                label: "Sign out",
                icon: "logout",
                hint: "End this session",
                words: "logout log out exit leave signout",
                run: handleLogout
            }
        ],
        [theme, toggleTheme, navigate, install, handleLogout]
    );

    const title = TITLES[pathname] || "Console";
    const active = tabIndex(pathname);
    const workspace = NAV.filter(n => n.group === "Workspace");
    const adminNav = NAV.filter(n => n.admin);
    const shortcut = isMac ? "⌘K" : "Ctrl K";

    return (
        <div className="shell">
            <div key={pathname} className="route-bar" aria-hidden="true" />

            <aside className="sidebar">
                <NavLink to="/users/dashboard" className="side-brand">
                    <Brand size={32} />
                </NavLink>
                <nav className="side-nav" aria-label="Main">
                    <div className="side-group">Workspace</div>
                    {workspace.map(i => (
                        <SideLink key={i.id} item={i} unread={unread} />
                    ))}
                    {isAdmin && (
                        <>
                            <div className="side-group">Administration</div>
                            {adminNav.map(i => (
                                <SideLink key={i.id} item={i} pending={pending} />
                            ))}
                        </>
                    )}
                </nav>
                <div className="side-foot">
                    <DocsSideLink />
                    <NavLink to="/system/status" className="side-status">
                        <span className="dot" /> System status
                    </NavLink>
                    <NavLink to="/users/current-user" className="side-user">
                        <Avatar src={user?.avatar} name={user?.fullName} size={34} />
                        <span className="who">
                            <b className="truncate">{user?.fullName}</b>
                            <small className="truncate">@{user?.username}</small>
                        </span>
                    </NavLink>
                </div>
            </aside>

            <div className="main">
                <header className="topbar">
                    <NavLink to="/users/dashboard" className="top-brand">
                        <LogoMark size={30} />
                    </NavLink>
                    <div className="crumbs">
                        <span>Email Sender</span>
                        <Icon name="chevronRight" size={14} />
                        <b>{title}</b>
                    </div>
                    <h1 className="top-title truncate">{title}</h1>

                    <button
                        type="button"
                        ref={navBtnRef}
                        className={`menu-pill ${navOpen ? "open" : ""}`}
                        onClick={() => setNavOpen(o => !o)}
                        aria-haspopup="dialog"
                        aria-expanded={navOpen}
                        aria-label="Open menu"
                        title="Menu"
                    >
                        <Icon name="grid" size={17} />
                        <span className="mp-label">Menu</span>
                        {unread + pending > 0 && <i className="mp-dot" />}
                    </button>

                    <button
                        type="button"
                        className="search-pill"
                        onClick={openPalette}
                        aria-label="Search pages and actions"
                        title={`Search (${shortcut})`}
                    >
                        <Icon name="search" size={16} />
                        <span className="sp-text">Search pages and actions…</span>
                        <kbd>{shortcut}</kbd>
                    </button>

                    <div className="top-actions">
                        <span className="hide-m">
                            <DocsIconLink />
                        </span>
                        <span className="hide-m">
                            <NotificationBell />
                        </span>
                        <ThemeToggle />
                        <div className="menu-wrap" ref={menuRef}>
                            <button
                                className="btn-icon"
                                style={{ width: 38 }}
                                onClick={() => setMenuOpen(o => !o)}
                                aria-label="Account menu"
                                aria-expanded={menuOpen}
                            >
                                <Avatar src={user?.avatar} name={user?.fullName} size={30} />
                            </button>
                            {menuOpen && (
                                <div className="menu" role="menu">
                                    <div className="menu-head">
                                        <Avatar src={user?.avatar} name={user?.fullName} size={38} />
                                        <div style={{ minWidth: 0 }}>
                                            <b className="truncate">{user?.fullName}</b>
                                            <small className="truncate" style={{ display: "block" }}>
                                                {user?.email}
                                            </small>
                                        </div>
                                    </div>
                                    <div style={{ padding: "2px 10px 8px" }}>
                                        <RoleBadge user={user} />
                                    </div>
                                    <NavLink to="/users/current-user" className="menu-item">
                                        <Icon name="user" size={16} /> Account
                                    </NavLink>
                                    <NavLink to="/system/status" className="menu-item">
                                        <Icon name="activity" size={16} /> System status
                                    </NavLink>
                                    <DocsMenuItem />
                                    <InstallMenuItem onDone={() => setMenuOpen(false)} />
                                    <button className="menu-item danger" onClick={handleLogout}>
                                        <Icon name="logout" size={16} /> Sign out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className="content">
                    <OfflineBar />
                    <InstallPrompt />
                    <PushPrompt />
                    {isAdmin && isAdminPath(pathname) && (
                        <div className="admin-tabs adm-subnav tabs" role="tablist" aria-label="Admin sections">
                            {adminNav.map(i => (
                                <NavLink
                                    key={i.id}
                                    to={i.to}
                                    data-tone={i.tone}
                                    className={({ isActive }) =>
                                        `tab-btn adm-subtab ${i.kill ? "kill" : ""} ${isActive ? "active" : ""}`
                                    }
                                >
                                    <span className="adm-subtab-ic">
                                        <Icon name={i.icon} size={15} />
                                    </span>
                                    <span>{i.label}</span>
                                    {i.badge && pending > 0 && (
                                        <span className="badge red">{pending}</span>
                                    )}
                                </NavLink>
                            ))}
                        </div>
                    )}
                    <div key={pathname} className="page-anim">
                        <Outlet />
                    </div>
                    <Watermark />
                </main>
            </div>

            <nav
                className="tabbar"
                data-tone={TABS[active]?.tone || (isAdmin ? "green" : "brand")}
                style={{ "--n": TABS.length + 1, "--i": active }}
                aria-label="Primary"
            >
                <span className="tab-ind" aria-hidden="true" />
                {TABS.map((t, i) => (
                    <NavLink
                        key={t.to}
                        to={t.to}
                        data-tone={t.tone}
                        className={active === i ? "active" : ""}
                    >
                        <span className="tab-ic">
                            <Icon name={t.icon} size={22} />
                            {t.notif && unread > 0 && (
                                <span className="badge-dot">{unread > 99 ? "99+" : unread}</span>
                            )}
                        </span>
                        <span>{t.label}</span>
                    </NavLink>
                ))}
                <button
                    type="button"
                    className={`${isAdmin ? "tab-admin-btn" : ""} ${active === TABS.length || sheetOpen ? "active" : ""}`.trim()}
                    onClick={() => setSheetOpen(true)}
                    aria-haspopup="dialog"
                    aria-expanded={sheetOpen}
                    aria-label={isAdmin ? "Admin menu" : "More pages"}
                >
                    <span className="tab-ic">
                        <Icon name={isAdmin ? "shieldCheck" : "grid"} size={22} />
                        {isAdmin && pending > 0 && <span className="badge-dot">{pending}</span>}
                    </span>
                    <span>{isAdmin ? "Admin" : "More"}</span>
                </button>
            </nav>

            <MoreSheet
                open={sheetOpen}
                onClose={() => setSheetOpen(false)}
                user={user}
                isAdmin={isAdmin}
                pending={pending}
                unread={unread}
                theme={theme}
                onToggleTheme={toggleTheme}
                onSearch={openPalette}
                onLogout={handleLogout}
                canInstall={install.canInstall && !install.installed}
                onInstall={install.install}
            />

            <MenuPopup
                open={navOpen}
                onClose={() => setNavOpen(false)}
                anchorRef={navBtnRef}
                isAdmin={isAdmin}
                pending={pending}
                unread={unread}
                pathname={pathname}
                onSearch={openPalette}
            />

            <CommandPalette
                open={paletteOpen}
                onClose={() => setPaletteOpen(false)}
                isAdmin={isAdmin}
                pending={pending}
                unread={unread}
                pathname={pathname}
                actions={actions}
            />
        </div>
    );
}
