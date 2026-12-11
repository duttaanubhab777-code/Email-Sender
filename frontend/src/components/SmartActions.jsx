import { Link } from "react-router-dom";
import Icon from "./Icons";

// Dashboard "What to do next" card — inspects user data to surface the most relevant step first.
export default function SmartActions({
    keyCount,
    activeKeys,
    totalEmails,
    failed,
    delivering,
    pct,
    onShow
}) {
    const items = [];

    if (!keyCount)
        items.push({
            id: "first-key",
            tone: "info",
            icon: "key",
            title: "Create your first API key",
            sub: "You need one before any form can send emails.",
            to: "/apiKeys/all"
        });
    else if (!activeKeys)
        items.push({
            id: "no-active",
            tone: "warn",
            icon: "key",
            title: "All your keys are turned off",
            sub: "Turn one on to start receiving emails.",
            to: "/apiKeys/all"
        });

    if (keyCount && !totalEmails)
        items.push({
            id: "first-mail",
            tone: "info",
            icon: "send",
            title: "Send your first test email",
            sub: "Copy the ready-made contact form or try a live send.",
            to: "/mail/send"
        });

    if (failed > 0)
        items.push({
            id: "failed",
            tone: "danger",
            icon: "alert",
            title: `${failed} failed in the last 7 days`,
            sub: "Open them to see what went wrong.",
            run: () => onShow("failed")
        });

    if (delivering > 0)
        items.push({
            id: "delivering",
            tone: "warn",
            icon: "clock",
            title: `${delivering} still being delivered`,
            sub: "They are queued and will go out automatically.",
            run: () => onShow("pending")
        });

    if (pct >= 80)
        items.push({
            id: "quota",
            tone: pct >= 100 ? "danger" : "warn",
            icon: "activity",
            title: pct >= 100 ? "Monthly limit reached" : `${pct}% of this month's limit used`,
            sub: "The counter resets at the start of next month.",
            to: "/users/current-user"
        });

    // Default shortcuts when nothing urgent is pending
    const fallback = [
        {
            id: "embed",
            tone: "info",
            icon: "code",
            title: "Embed a contact form",
            sub: "Copy HTML, React or fetch code.",
            to: "/mail/send"
        },
        {
            id: "key",
            tone: "info",
            icon: "plus",
            title: "New API key",
            sub: "One key per website keeps things tidy.",
            to: "/apiKeys/all"
        },
        {
            id: "alerts",
            tone: "info",
            icon: "bell",
            title: "Notifications",
            sub: "See everything that happened.",
            to: "/notifications"
        }
    ];
    const shown = [...items, ...fallback.filter(f => !items.some(i => i.id === f.id))].slice(0, 3);

    return (
        <section className="smart" aria-label="Suggested next steps">
            {shown.map(it => {
                const inner = (
                    <>
                        <span className="smart-ic">
                            <Icon name={it.icon} size={18} />
                        </span>
                        <span className="smart-txt">
                            <b>{it.title}</b>
                            <small>{it.sub}</small>
                        </span>
                        <Icon name="chevronRight" size={16} className="smart-go" />
                    </>
                );
                return it.to ? (
                    <Link key={it.id} to={it.to} className={`smart-card ${it.tone}`}>
                        {inner}
                    </Link>
                ) : (
                    <button
                        key={it.id}
                        type="button"
                        className={`smart-card ${it.tone}`}
                        onClick={it.run}
                    >
                        {inner}
                    </button>
                );
            })}
        </section>
    );
}
