// Ready-to-copy Developer Code Snippets for OTP Studio
// Supports both Mode 1 (Send-Only / Bring Your Own OTP) and Mode 2 (Managed Generate + Verify)

export function buildOtpSnippets({
    endpoint = "https://your-otp.vercel.app/api/v1/otp",
    apiKey = "es_otp_your_key_here",
    companyName = "MyApp",
    mode = "managed" // "managed" | "send_only"
}) {
    const base = String(endpoint || "").replace(/\/+$/, "");

    if (mode === "send_only") {
        return {
            node: `// Mode 1: Send-Only (Use your own OTP generator & verification)
// Just replace your old nodemailer/SMTP call with this single fetch!

export async function sendAppOtp(userEmail, myGeneratedOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY // "${apiKey}"
    },
    body: JSON.stringify({
      email: userEmail,
      otp: String(myGeneratedOtp), // Your own generated OTP
      channel, // "auto" (Sync -> Email fallback) | "sync" | "email"
      expiresInMinutes: 5
    })
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to send OTP");

  // Tell your frontend where the OTP was delivered ("sync" or "email")
  return json.data; // { sent: true, channel: "sync" | "email", deliveredBy: "Email Sender" }
}`,

            react: `// Optional Frontend Snippet: Let users pick Sync or Gmail before sending OTP
import { useState } from "react";

export function OtpChannelStep({ onSend }) {
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState("auto");
  const [syncReady, setSyncReady] = useState(false);

  async function checkChannel(nextEmail) {
    setEmail(nextEmail);
    if (!nextEmail.includes("@")) return setSyncReady(false);
    // Call YOUR backend proxy (keep your x-api-key secret on the server!)
    const r = await fetch("/api/auth/check-otp-channel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: nextEmail })
    });
    const d = await r.json();
    setSyncReady(Boolean(d.syncAvailable));
    setChannel(d.syncAvailable ? "sync" : "email");
  }

  return (
    <div>
      <input value={email} onChange={e => checkChannel(e.target.value)} placeholder="you@example.com" />
      {syncReady && (
        <div>
          <button type="button" onClick={() => setChannel("sync")}>Send via Sync (Instant)</button>
          <button type="button" onClick={() => setChannel("email")}>Send via Gmail</button>
        </div>
      )}
      <button onClick={() => onSend(email, channel)}>Send OTP</button>
    </div>
  );
}`,

            python: `# Mode 1: Send-Only (Python + requests)
import os, requests

def send_app_otp(user_email: str, my_otp: str, channel: str = "auto"):
    res = requests.post(
        "${base}/send",
        headers={
            "Content-Type": "application/json",
            "x-api-key": os.getenv("EMAIL_SENDER_OTP_KEY", "${apiKey}")
        },
        json={
            "email": user_email,
            "otp": str(my_otp),
            "channel": channel, # "auto" | "sync" | "email"
            "expiresInMinutes": 5
        },
        timeout=15
    )
    res.raise_for_status()
    return res.json()["data"]`,

            curl: `# Mode 1: Send-Only (pass your own "otp")
curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${apiKey}" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "channel": "auto",
    "expiresInMinutes": 5
  }'`
        };
    }

    // Mode 2: Managed OTP (Email Sender generates, hashes, delivers & verifies)
    return {
        node: `// Mode 2: Managed OTP (Email Sender generates, sends & verifies OTP for ${companyName})
const OTP_BASE = "${base}";
const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY; // "${apiKey}"

// Step 1: Start registration — Email Sender generates & sends OTP
export async function startRegister(req, res) {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": OTP_KEY },
    body: JSON.stringify({
      email,
      purpose: "register",
      channel // "auto" | "sync" | "email"
    })
  });
  const json = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: json.message });

  // json.data.channel tells frontend if it went to "sync" or "email"
  res.json({ ok: true, channel: json.data.channel, message: json.message });
}

// Step 2: Complete registration — verify OTP via Email Sender
export async function completeRegister(req, res) {
  const { email, otp } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": OTP_KEY },
    body: JSON.stringify({ email, otp, purpose: "register" })
  });
  const json = await r.json();
  if (!r.ok || !json.data?.verified) {
    return res.status(400).json({ error: json.message || "Invalid OTP" });
  }

  // Verified! Now create the user in your database
  res.json({ ok: true, verified: true });
}`,

        react: `// Backend proxy route for checking Sync availability (keeps API key safe)
// POST /api/auth/check-otp-channel
export async function checkChannelHandler(req, res) {
  const r = await fetch("${base}/check-channel", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email: req.body.email })
  });
  const json = await r.json();
  res.status(r.status).json(json.data || { syncAvailable: false });
}

// Frontend: After /send succeeds, show where the code was delivered
// if (res.channel === "sync") toast("Check your Sync app (via Email Sender)");
// else toast("Check your Gmail / Email inbox");`,

        python: `# Mode 2: Managed OTP (Python + requests)
import os, requests

OTP_BASE = "${base}"
HEADERS = {
    "Content-Type": "application/json",
    "x-api-key": os.getenv("EMAIL_SENDER_OTP_KEY", "${apiKey}")
}

# 1. Generate & Send OTP (omit "otp" field)
def send_managed_otp(email: str, purpose: str = "register", channel: str = "auto"):
    r = requests.post(
        f"{OTP_BASE}/send",
        headers=HEADERS,
        json={"email": email, "purpose": purpose, "channel": channel},
        timeout=15
    )
    r.raise_for_status()
    return r.json()["data"]

# 2. Verify OTP before registering user
def verify_managed_otp(email: str, otp: str, purpose: str = "register") -> bool:
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers=HEADERS,
        json={"email": email, "otp": str(otp), "purpose": purpose},
        timeout=15
    )
    return r.ok and bool(r.json().get("data", {}).get("verified"))`,

        curl: `# 1) Generate & Send OTP (Managed Mode — omit "otp")
curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${apiKey}" \\
  -d '{
    "email": "user@example.com",
    "purpose": "register",
    "channel": "auto"
  }'

# 2) Verify the OTP entered by your user
curl -X POST "${base}/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${apiKey}" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "register"
  }'`
    };
}
