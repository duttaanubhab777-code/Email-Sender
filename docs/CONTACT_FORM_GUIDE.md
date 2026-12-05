# Contact Form & Lead Mailer Guide (Email Sender)

Embed a Contact Form on any static site, portfolio, React app, or backend without running your own mail server. Every submission is escaped against XSS, rendered in your chosen Gmail/Outlook-safe theme (25 themes served from `vercel-themes`), and delivered with `Reply-To` set to the visitor.

## Production Endpoints

| Service | Base URL |
|---|---|
| **Dashboard & API Keys** | `https://email-sender-wy5o.onrender.com` |
| **Mail / Contact Form Receiver** | `https://email-sender-vercel-receiver.vercel.app/api/v1/mail/send` |
| **Dedicated Theme Server** | `THEME_SERVICE_URL` (`POST /api/render-lead`, `GET /api/themes`) |

## Quickstart (`POST /api/v1/mail/send`)

- **Header:** `x-api-key: <YOUR_EMAIL_SENDER_API_KEY>`
- **Body (`application/json`):**
  - `name` (required) — Visitor name
  - `email` (required) — Visitor email (used as `Reply-To`)
  - `subject` (required) — Inquiry subject
  - `message` (required) — Plain-text message body
  - `sourceUrl` (optional) — Page URL where the form was submitted

### HTML + Vanilla JavaScript

```html
<form id="contactForm">
  <input name="name" placeholder="Your name" required />
  <input name="email" type="email" placeholder="Your email" required />
  <input name="subject" placeholder="Subject" required />
  <textarea name="message" placeholder="Message" required></textarea>
  <button type="submit">Send Message</button>
</form>

<script>
document.getElementById("contactForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch("https://email-sender-vercel-receiver.vercel.app/api/v1/mail/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": "YOUR_EMAIL_SENDER_API_KEY"
    },
    body: JSON.stringify({
      name: fd.get("name"),
      email: fd.get("email"),
      subject: fd.get("subject"),
      message: fd.get("message"),
      sourceUrl: window.location.href
    })
  });
  const data = await res.json();
  alert(res.ok ? "Message sent!" : (data.message || "Failed"));
});
</script>
```

### cURL

```bash
curl -X POST https://email-sender-vercel-receiver.vercel.app/api/v1/mail/send \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_EMAIL_SENDER_API_KEY" \
  -d '{
    "name": "Anubhab Dutta",
    "email": "visitor@example.com",
    "subject": "Project Inquiry",
    "message": "Hello from cURL!",
    "sourceUrl": "https://yoursite.com/contact"
  }'
```

## Themes & Live Preview
Choose from 25 themes (`classic`, `modern`, `minimal`, `corporate`, `dark`, `tech`, `chat`, `banking`, `ecommerce`, `education`, `research`, `healthcare`, `gaming`, `crypto`, `food`, `realestate`, `legal`, `terminal`, `editorial`, `aurora`, `sunset`, `neon`, `ticket`, `soft`, `brutal`) inside **Email Sender → Send & Embed**. All HTML templates are served from `vercel-themes` (`THEME_SERVICE_URL`) with automatic safe fallback if unreachable.
