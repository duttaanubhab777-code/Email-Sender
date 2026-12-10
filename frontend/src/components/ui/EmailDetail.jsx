import { useState } from "react";
import Icon from "../Icons";
import Avatar from "../Avatar";
import Drawer from "./Drawer";
import { useToast } from "../Toast";
import { copyToClipboard, fmtBytes, fmtStampFull, timeAgo } from "../../lib/format";
import "../../styles/EmailDetail.css";

// Generate a consistent color from the name so each sender is easy to distinguish.
const hueOf = str => {
    let h = 0;
    for (const ch of String(str || "?")) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
};
// Create a shortened display value such as "localhost:5173/contact"; the full URL is shown separately.
const shortUrl = href => {
    try {
        const u = new URL(href);
        const path = u.pathname === "/" ? "" : u.pathname;
        return `${u.host}${path}`;
    } catch {
        return href;
    }
};
const initialsOf = name =>
    String(name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(w => w[0]?.toUpperCase())
        .join("") || "?";

// Small copy-icon button.
function CopyIcon({ text, label = "Copied" }) {
    const toast = useToast();
    const [done, setDone] = useState(false);
    async function copy(e) {
        e.stopPropagation();
        const ok = await copyToClipboard(String(text ?? ""));
        if (!ok) return toast.error("Couldn't copy. Select the text and copy it manually.");
        setDone(true);
        toast.success(label);
        setTimeout(() => setDone(false), 1500);
    }
    return (
        <button type="button" className="ed-copy" onClick={copy} aria-label="Copy">
            <Icon name={done ? "check" : "copy"} size={14} />
        </button>
    );
}

function Tile({ icon, label, wide, copy, children }) {
    return (
        <div className={`ed-tile ${wide ? "wide" : ""}`}>
            <div className="ed-k">
                <Icon name={icon} size={13} /> {label}
            </div>
            <div className="ed-v">
                <span className="ed-v-text">{children}</span>
                {copy && <CopyIcon text={copy} />}
            </div>
        </div>
    );
}

/**
 * Full email details, using the same design in the user's dashboard and the Admin "Sent emails" view.
 * m = { id, subject, status, createdAt, senderName, senderEmail, receiverEmail,
 *       message, ipAddress, sourceUrl, apiKeyName, owner? }
 */
export default function EmailDetailDrawer({ m, onClose }) {
    const toast = useToast();
    const ok = m?.status === "sent";
    const queued = m?.status === "pending" || m?.status === "sending";

    const summary = m
        ? [
              `Subject: ${m.subject || "(no subject)"}`,
              `Status: ${ok ? "Sent" : queued ? "Delivering" : "Failed"}`,
              `Received: ${fmtStampFull(m.createdAt)}`,
              `From: ${m.senderName} <${m.senderEmail}>`,
              `Delivered to: ${m.receiverEmail}`,
              m.owner ? `Account: ${m.owner.fullName} (@${m.owner.username}) <${m.owner.email}>` : null,
              `API key: ${m.apiKeyName}`,
              `Source page: ${m.sourceUrl || "not recorded"}`,
              `Sender IP: ${m.ipAddress || "unknown"}`,
              "",
              m.message
          ]
              .filter(v => v !== null)
              .join("\n")
        : "";

    async function copyAll() {
        const done = await copyToClipboard(summary);
        if (done) toast.success("Full email details copied");
        else toast.error("Couldn't copy. Select the text and copy it manually.");
    }

    const replyHref = m
        ? `mailto:${encodeURIComponent(m.senderEmail)}?subject=${encodeURIComponent(
              `Re: ${m.subject || "Your message"}`
          )}`
        : "#";

    const words = m ? (m.message.trim().match(/\S+/g) || []).length : 0;
    const bytes = m ? new Blob([m.message]).size : 0;
    const hue = hueOf(m?.senderName || m?.senderEmail);

    return (
        <Drawer
            open={!!m}
            onClose={onClose}
            title="Email details"
            subtitle={m ? timeAgo(m.createdAt) : ""}
            footer={
                m && (
                    <>
                        <button type="button" className="btn btn-secondary" onClick={copyAll}>
                            <Icon name="copy" size={15} /> Copy all
                        </button>
                        <a className="btn btn-primary" href={replyHref}>
                            <Icon name="reply" size={15} /> Reply
                        </a>
                    </>
                )
            }
        >
            {m && (
                <div className="ed">
                    {/* ---- শিরোনাম + অবস্থা ---- */}
                    <section className={`ed-hero ${ok ? "ok" : queued ? "queued" : "failed"}`}>
                        <span className={`ed-status ${ok ? "ok" : queued ? "queued" : "failed"}`}>
                            <Icon name={ok ? "checkDouble" : queued ? "clock" : "xCircle"} size={14} />
                            {ok ? "Delivered" : queued ? "Delivering in background" : "Delivery failed"}
                        </span>
                        <h2 className="ed-subject">{m.subject || "(no subject)"}</h2>
                        <div className="ed-when">
                            <span>
                                <Icon name="clock" size={13} /> {fmtStampFull(m.createdAt)}
                            </span>
                            {m.sourceUrl && (
                                <a
                                    className="ed-src"
                                    href={m.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={m.sourceUrl}
                                >
                                    <Icon name="globe" size={13} />
                                    <span className="truncate">{shortUrl(m.sourceUrl)}</span>
                                </a>
                            )}
                        </div>
                    </section>

                    {/* ---- কে পাঠিয়েছে ---- */}
                    <section className="ed-person">
                        <span
                            className="ed-avatar"
                            style={{ background: `hsl(${hue} 55% 40%)` }}
                            aria-hidden="true"
                        >
                            {initialsOf(m.senderName)}
                        </span>
                        <div className="ed-meta">
                            <small>From</small>
                            <b className="truncate">{m.senderName}</b>
                            <a className="ed-mail truncate" href={`mailto:${m.senderEmail}`}>
                                {m.senderEmail}
                            </a>
                        </div>
                        <CopyIcon text={m.senderEmail} label="Sender email copied" />
                    </section>

                    {/* ---- মেসেজ ---- */}
                    <section className="ed-card">
                        <header className="ed-card-head">
                            <span className="ed-card-title">
                                <Icon name="fileText" size={14} /> Message
                            </span>
                            <CopyIcon text={m.message} label="Message copied" />
                        </header>
                        <div className="ed-msg">{m.message}</div>
                        <footer className="ed-msg-foot">
                            <span>{words.toLocaleString("en-US")} words</span>
                            <span>{m.message.length.toLocaleString("en-US")} characters</span>
                            <span>{fmtBytes(bytes)}</span>
                        </footer>
                    </section>

                    {/* ---- পথ: sender → API key → inbox ---- */}
                    <section>
                        <h4 className="ed-h">How it arrived</h4>
                        <ol className="ed-flow">
                            <li>
                                <span className="ed-dot">
                                    <Icon name="user" size={15} />
                                </span>
                                <div>
                                    <small>Sent by</small>
                                    <b>{m.senderName}</b>
                                    <span className="ed-sub">{m.senderEmail}</span>
                                </div>
                            </li>
                            <li>
                                <span className="ed-dot">
                                    <Icon name="key" size={15} />
                                </span>
                                <div>
                                    <small>Through API key</small>
                                    <b>{m.apiKeyName}</b>
                                    {m.owner && (
                                        <span className="ed-sub">
                                            Owned by {m.owner.fullName} · @{m.owner.username}
                                        </span>
                                    )}
                                </div>
                            </li>
                            <li>
                                <span className={`ed-dot ${ok || queued ? "" : "bad"}`}>
                                    <Icon name={ok ? "inbox" : queued ? "clock" : "alert"} size={15} />
                                </span>
                                <div>
                                    <small>{ok ? "Delivered to" : queued ? "Being delivered to" : "Could not be delivered to"}</small>
                                    <b>{m.receiverEmail}</b>
                                </div>
                            </li>
                        </ol>
                    </section>

                    {/* ---- Account owner (Admin view only). ---- */}
                    {m.owner !== undefined && (
                        <section className="ed-owner">
                            {m.owner ? (
                                <>
                                    <Avatar src={m.owner.avatar} name={m.owner.fullName} size={40} />
                                    <div className="ed-meta">
                                        <small>Account</small>
                                        <b className="truncate">{m.owner.fullName}</b>
                                        <span className="ed-sub truncate">
                                            @{m.owner.username} · {m.owner.email}
                                        </span>
                                    </div>
                                </>
                            ) : (
                                <div className="ed-meta">
                                    <small>Account</small>
                                    <b>Deleted user</b>
                                </div>
                            )}
                        </section>
                    )}

                    {/* ---- টেকনিক্যাল তথ্য ---- */}
                    <section>
                        <h4 className="ed-h">Technical details</h4>
                        <div className="ed-grid">
                            <Tile icon="external" label="Form filled on" wide copy={m.sourceUrl || ""}>
                                {m.sourceUrl ? (
                                    <a
                                        className="ed-link mono"
                                        href={m.sourceUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        {m.sourceUrl}
                                    </a>
                                ) : (
                                    <span className="muted">Not recorded</span>
                                )}
                            </Tile>
                            <Tile icon="globe" label="Sender IP" copy={m.ipAddress || ""}>
                                <span className="mono">{m.ipAddress || "Unknown"}</span>
                            </Tile>
                            <Tile icon="activity" label="Status">
                                {ok ? "Sent" : queued ? "Delivering" : "Failed"}
                            </Tile>
                            <Tile icon="clock" label="Received" wide>
                                {fmtStampFull(m.createdAt)}
                            </Tile>
                            {m.id && (
                                <Tile icon="hash" label="Email ID" wide copy={m.id}>
                                    <span className="mono">{m.id}</span>
                                </Tile>
                            )}
                        </div>
                    </section>
                </div>
            )}
        </Drawer>
    );
}
