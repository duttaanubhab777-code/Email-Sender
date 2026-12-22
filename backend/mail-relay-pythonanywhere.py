# Email Sender — mail relay (PythonAnywhere + Gmail SMTP).
# ---------------------------------------------------------------------------
# Purpose: The Render Node backend sends an HTTPS POST request to this server (/send),
# which then delivers the email through your Gmail account.
# (The Render free plan blocks SMTP ports, while Gmail SMTP is available from PythonAnywhere.)
#
# 🔐 Secrets: This file contains no secrets and can safely be pushed to GitHub.
#    Store all secrets in a separate `config.py` file on PythonAnywhere (see `config.example.py`).
#    Never commit `config.py` to GitHub; it is already excluded in .gitignore.
#
# ⚙ Setup (PythonAnywhere):
#   1) Open Google Account → Security, enable 2-Step Verification, then generate a 16-character App Password.
#   2) In PythonAnywhere, go to Web → Add a new web app → Flask (Python 3.10+).
#   3) In the Files tab, open your application directory (for example, /home/USERNAME/mysite/):
#        - flask_app.py  ← Paste the complete contents of this file.
#        - config.py     ← Copy config.example.py and enter your own values.
#   4) Click Reload in the Web tab.
#   5) Open https://USERNAME.pythonanywhere.com/health in a browser.
#        → The setup is successful when the response shows "configured": true.
#   6) Test the relay (you can do this in your phone's browser):
#        https://USERNAME.pythonanywhere.com/diag?key=RELAY_SECRET&to=you@gmail.com
#        → The response shows the connection/login diagnostics and whether the test email was delivered.
#   7) In Render's Environment settings, add:
#        MAIL_PROVIDER=relay
#        MAIL_RELAY_URL=https://USERNAME.pythonanywhere.com/send
#        MAIL_RELAY_SECRET=<exact same value as RELAY_SECRET in config.py>
#
# ℹ On a free PythonAnywhere account, extend the web app every three months by clicking
#   "Run until 3 months from today" in the Web tab; otherwise, the app will be disabled.

import hmac
import logging
import os
import re
import smtplib
import socket
import ssl
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid
from html import unescape

from flask import Flask, jsonify, request

try:  # Read secrets from config.py, falling back to environment variables.
    import config  # type: ignore
except ImportError:  # pragma: no cover
    config = None

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 1024 * 1024  # Maximum request size: 1 MB.
log = logging.getLogger("mail-relay")


def _cfg(name, default=""):
    """config.py → environment → default (in this order)."""
    value = getattr(config, name, None) if config else None
    if value in (None, ""):
        value = os.environ.get(name)
    return str(default if value in (None, "") else value).strip()


GMAIL_USER = _cfg("GMAIL_USER")
GMAIL_APP_PASSWORD = _cfg("GMAIL_APP_PASSWORD").replace(" ", "")  # Spaces are accepted when copying the value.
RELAY_SECRET = _cfg("RELAY_SECRET")
SMTP_HOST = _cfg("SMTP_HOST", "smtp.gmail.com")
SMTP_MODE = _cfg("SMTP_MODE", "auto").lower()  # auto | 465 | 587
DEFAULT_FROM_NAME = _cfg("FROM_NAME", "Email Sender")
TIMEOUT = 12  # Max seconds per port (must stay within Node's timeout)

EMAIL_RE = re.compile(r"^[^\s@<>\",;]+@[^\s@<>\",;]+\.[^\s@<>\",;]{2,}$")


# ---------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------
def _safe_equal(a, b):
    """Timing-safe comparison. Converts to bytes so Unicode secrets do not crash."""
    return hmac.compare_digest(str(a).encode("utf-8"), str(b).encode("utf-8"))


def _authorized(given):
    return bool(RELAY_SECRET) and _safe_equal(given or "", RELAY_SECRET)


def _one_line(value, limit):
    return " ".join(str(value or "").split())[:limit]


def _html_to_text(html):
    """Plain-text fallback from HTML (improves spam score and readability in older mail apps)."""
    text = re.sub(r"(?is)<(script|style|head).*?>.*?</\1>", "", html)
    text = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</tr>|</h[1-6]>", "\n", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = unescape(text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n\s*\n+", "\n\n", text)
    return text.strip() or "Please view this email in an HTML-capable mail app."


def _build_message(to, subject, html, from_name, reply_to):
    msg = EmailMessage()
    msg["From"] = formataddr((_one_line(from_name or DEFAULT_FROM_NAME, 80), GMAIL_USER))
    msg["To"] = to
    msg["Subject"] = subject
    msg["Date"] = formatdate(localtime=False)
    msg["Message-ID"] = make_msgid(domain=GMAIL_USER.split("@")[-1] or None)
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.set_content(_html_to_text(html))
    msg.add_alternative(html, subtype="html")
    return msg


def _port_plan():
    """Which ports to try and in what order."""
    if SMTP_MODE == "465":
        return [(465, "ssl")]
    if SMTP_MODE == "587":
        return [(587, "starttls")]
    return [(465, "ssl"), (587, "starttls")]


def _open(port, mode):
    """Connects and logs in on a port, returning the open connection."""
    ctx = ssl.create_default_context()
    if mode == "ssl":  # 465 → SSL from the start
        server = smtplib.SMTP_SSL(SMTP_HOST, port, timeout=TIMEOUT, context=ctx)
    else:  # 587 → plain connect, then STARTTLS
        server = smtplib.SMTP(SMTP_HOST, port, timeout=TIMEOUT)
        server.ehlo()
        server.starttls(context=ctx)
        server.ehlo()
    try:
        server.login(GMAIL_USER, GMAIL_APP_PASSWORD)
    except Exception:
        try:
            server.close()
        except Exception:
            pass
        raise
    return server


def _explain(exc):
    """Splits errors into a human-readable cause and suggested fix."""
    if isinstance(exc, smtplib.SMTPAuthenticationError):
        return (
            "gmail_auth_failed",
            "Gmail login failed. Is GMAIL_USER correct? Have you enabled 2-Step Verification "
            "and created a new App password? (A regular Gmail password will not work.)",
        )
    if isinstance(exc, smtplib.SMTPRecipientsRefused):
        return "recipient_refused", "Gmail rejected the recipient address"
    if isinstance(exc, smtplib.SMTPSenderRefused):
        return "sender_refused", "Gmail rejected the sender address"
    if isinstance(exc, (socket.timeout, TimeoutError)):
        return "timeout", "Connection to Gmail timed out. It will be retried later"
    if isinstance(exc, smtplib.SMTPException):
        return "smtp_error", "Gmail SMTP error"
    if isinstance(exc, (socket.gaierror, ConnectionError, OSError)):
        return (
            "network_blocked",
            "Could not connect to smtp.gmail.com. PythonAnywhere free accounts "
            "can only reach allow-listed sites; use /diag to see which port works",
        )
    return "error", "Unknown error"


def send_via_gmail(msg, recipient):
    """Tries ports one by one. Stops immediately on auth failure since retrying other ports won't help."""
    last = None
    for port, mode in _port_plan():
        try:
            server = _open(port, mode)
            try:
                server.send_message(msg, from_addr=GMAIL_USER, to_addrs=[recipient])
            finally:
                try:
                    server.quit()
                except Exception:
                    server.close()
            return port
        except smtplib.SMTPAuthenticationError:
            raise
        except Exception as exc:  # connect/timeout/ssl → next port
            log.warning("SMTP %s failed: %s: %s", port, type(exc).__name__, exc)
            last = exc
    if last is None:
        raise RuntimeError("no SMTP port configured")
    raise last


# ---------------------------------------------------------------------------
# routes
# ---------------------------------------------------------------------------
@app.get("/")
def home():
    return "ok"


@app.get("/health")
def health():
    """Accessible without secret; only reports whether setup is valid (exposes no values)."""
    return jsonify(
        ok=True,
        configured=bool(GMAIL_USER and GMAIL_APP_PASSWORD and RELAY_SECRET),
        has_gmail_user=bool(GMAIL_USER),
        has_app_password=bool(GMAIL_APP_PASSWORD),
        has_secret=bool(RELAY_SECRET),
        app_password_length=len(GMAIL_APP_PASSWORD),  # Gmail App Password length should be 16
        smtp_mode=SMTP_MODE,
    )


@app.post("/send")
def send():
    data = request.get_json(silent=True) or {}

    if not _authorized(data.get("secret")):
        return jsonify(ok=False, error="forbidden"), 403

    if not (GMAIL_USER and GMAIL_APP_PASSWORD):
        return jsonify(ok=False, error="relay is not configured (set GMAIL_USER / GMAIL_APP_PASSWORD in config.py)"), 500

    to = str(data.get("to") or "").strip()
    subject = _one_line(data.get("subject"), 250)
    html = str(data.get("html") or "")
    reply_to = str(data.get("replyTo") or "").strip()

    if not EMAIL_RE.match(to) or not subject or not html:
        return jsonify(ok=False, error="bad request"), 400
    if len(html) > 300_000:
        return jsonify(ok=False, error="message too large"), 413
    if reply_to and not EMAIL_RE.match(reply_to):
        reply_to = ""  # Do not block the email on an invalid reply-to, just omit it

    try:
        msg = _build_message(to, subject, html, data.get("fromName"), reply_to)
        port = send_via_gmail(msg, to)
        return jsonify(ok=True, port=port)
    except Exception as exc:  # Node's queue sees this error and retries later
        code, hint = _explain(exc)
        log.error("send failed (%s): %s: %s", code, type(exc).__name__, exc)
        return jsonify(ok=False, error=f"{code}: {hint}", detail=str(exc)[:200]), 502


@app.route("/diag", methods=["GET", "POST"])
def diag():
    """For troubleshooting: tests each port individually (connect → login), with an optional test email.
    In mobile browser:  /diag?key=RELAY_SECRET&to=you@gmail.com"""
    body = request.get_json(silent=True) or {}
    key = request.args.get("key") or body.get("secret") or request.headers.get("x-relay-key")
    if not _authorized(key):
        return jsonify(ok=False, error="forbidden"), 403

    report = {"gmail_user": GMAIL_USER, "app_password_length": len(GMAIL_APP_PASSWORD), "ports": []}
    for port, mode in [(465, "ssl"), (587, "starttls")]:
        row = {"port": port, "mode": mode}
        try:
            server = _open(port, mode)
            server.quit()
            row["result"] = "OK: both connection and login succeeded"
        except Exception as exc:
            code, hint = _explain(exc)
            row["result"] = f"FAIL — {code}"
            row["hint"] = hint
            row["detail"] = f"{type(exc).__name__}: {str(exc)[:150]}"
        report["ports"].append(row)

    to = (request.args.get("to") or body.get("to") or "").strip()
    if to:
        if not EMAIL_RE.match(to):
            report["test_mail"] = "The to-address is invalid"
        else:
            try:
                msg = _build_message(
                    to,
                    "Email Sender relay test",
                    "<p>✅ The relay is working correctly. This email was sent from PythonAnywhere.</p>",
                    DEFAULT_FROM_NAME,
                    "",
                )
                report["test_mail"] = f"Sent (port {send_via_gmail(msg, to)})"
            except Exception as exc:
                code, hint = _explain(exc)
                report["test_mail"] = f"FAIL — {code}: {hint}"

    report["ok"] = any(str(p["result"]).startswith("OK") for p in report["ports"])
    return jsonify(report), 200


@app.errorhandler(413)
def too_big(_e):
    return jsonify(ok=False, error="message too large"), 413


if __name__ == "__main__":  # Test locally: python mail-relay-pythonanywhere.py
    app.run(port=5000, debug=False)
