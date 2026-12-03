// Production-ready Dual-Mode OTP Code Snippets (NO raw API keys in comments or code!)
// Supports all flows: Register, Forgot Password, Login / 2FA, Resend OTP (cooldown), and Action Verify.

export const OTP_SNIPPET_TABS = [
    { id: "node", label: "Node / Express", lang: "js", file: "otp.express.js" },
    { id: "next", label: "Next.js", lang: "js", file: "app/api/otp/route.js" },
    { id: "nuxt", label: "Nuxt.js", lang: "js", file: "server/api/otp.post.ts" },
    { id: "fastify", label: "Fastify", lang: "js", file: "otp.fastify.js" },
    { id: "bun", label: "Bun", lang: "js", file: "otp.bun.ts" },
    { id: "react", label: "React + Sync UI", lang: "jsx", file: "OtpForm.jsx" },
    { id: "fastapi", label: "Python FastAPI", lang: "python", file: "otp_fastapi.py" },
    { id: "flask", label: "Python Flask", lang: "python", file: "otp_flask.py" },
    { id: "django", label: "Python Django", lang: "python", file: "views.py" },
    { id: "php", label: "PHP", lang: "php", file: "otp.php" },
    { id: "wordpress", label: "WordPress", lang: "php", file: "functions-otp.php" },
    { id: "go", label: "Go", lang: "go", file: "otp.go" },
    { id: "curl", label: "cURL", lang: "bash", file: "terminal.sh" }
];

export const OTP_FLOW_OPTIONS = [
    { id: "register", label: "Register", apiPurpose: "register", title: "Sign-up / Register" },
    { id: "forgot_password", label: "Forgot Password", apiPurpose: "forgot_password", title: "Password Reset" },
    { id: "login", label: "Login / 2FA", apiPurpose: "login", title: "Optional Login / 2FA Verification", optional: true },
    { id: "resend", label: "Resend OTP", apiPurpose: "register", title: "Resend OTP (with 30s cooldown)" },
    { id: "verify", label: "Security Verify", apiPurpose: "verify", title: "Sensitive Action Verify" }
];

export function buildOtpSnippets({
    endpoint = "https://email-sender-vercel-otp.vercel.app/api/v1/otp",
    companyName = "MyApp",
    domain = "yourdomain.com",
    mode = "hosted", // "hosted" | "managed" | "send_only"
    hostedTransport = "zero_proxy", // "zero_proxy" | "standard"
    flow = "register" // "register" | "forgot_password" | "login" | "resend" | "verify"
}) {
    const base = String(endpoint || "").replace(/\/+$/, "");
    const cleanDomain = String(domain || "yourdomain.com").trim().toLowerCase().replace(/^www\./, "");
    const callbackUrl = `https://${cleanDomain}/auth/callback`;
    const meta = OTP_FLOW_OPTIONS.find(f => f.id === flow) || OTP_FLOW_OPTIONS[0];
    const p = meta.apiPurpose;
    const isResend = flow === "resend";

    const routeSlug =
        flow === "forgot_password"
            ? "forgot-password"
            : flow === "login"
              ? "login"
              : flow === "resend"
                ? "resend"
                : flow === "verify"
                  ? "verify-action"
                  : "register";

    const afterVerifyComment =
        flow === "forgot_password"
            ? "Verified! Hash & update the user's new password in your DB"
            : flow === "login"
              ? "Verified! Issue JWT / session cookie to log the user in"
              : flow === "verify"
                ? "Verified! Proceed with the sensitive action"
                : "Verified! Create the user account in your database";

    // =========================================================================
    // MODE 1: HOSTED VERIFY PAGE (Zero-Proxy Signed Redirect OR Standard API)
    // =========================================================================
    if (mode === "hosted") {
        const hp = flow === "resend" ? "register" : p;
        const hTitle = flow === "resend" ? "Sign-up / Register (Resend built-in)" : meta.title;

        if (hostedTransport === "zero_proxy") {
            return {
                node: `// Node / Express — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
// Works on ALL hosts (including PythonAnywhere Free, shared & restricted hosts) — ZERO outbound HTTP calls!
// .env -> EMAIL_SENDER_OTP_KEY=your_es_otp_key
import crypto from "crypto";

const OTP_BASE = "${base}";
const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY;
const APP_DOMAIN = "${cleanDomain}";

// Step 1: Build signed URL & redirect browser to Hosted Verify Page
export function startHostedVerify(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const redirectUrl = "${callbackUrl}";
  const exp = Math.floor(Date.now() / 1000) + 300; // 5 min expiry
  const sig = crypto
    .createHmac("sha256", OTP_KEY)
    .update(\`start:\${email}:${hp}:\${redirectUrl}:\${exp}\`)
    .digest("hex");

  const params = new URLSearchParams({
    domain: APP_DOMAIN, email, purpose: "${hp}", redirectUrl, exp: String(exp), sig
  });
  return res.redirect(302, \`\${OTP_BASE}/session/start?\${params.toString()}\`);
}

// Step 2: Verify signed callback locally (zero outbound API calls)
export function handleAuthCallback(req, res) {
  const { token = "", email = "", purpose = "", exp = "0", sig = "" } = req.query;
  if (Number(exp) < Math.floor(Date.now() / 1000)) {
    return res.status(400).send("Verification link expired");
  }
  const expected = crypto
    .createHmac("sha256", OTP_KEY)
    .update(\`verified:\${token}:\${email.toLowerCase()}:\${purpose}:\${exp}\`)
    .digest("hex");
  const ok = expected.length === sig.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  if (!ok) return res.status(401).send("Invalid verification signature");

  // ${afterVerifyComment}
  return res.json({ verified: true, email, purpose });
}`,

                next: `// Next.js App Router — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
// Zero outbound fetch calls — works on every host!
// .env.local -> EMAIL_SENDER_OTP_KEY=your_es_otp_key
import crypto from "crypto";
import { NextResponse } from "next/server";

const OTP_BASE = "${base}";
const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY;

// POST /api/auth/${routeSlug} -> returns signed hosted verifyUrl
export async function POST(req) {
  const { email } = await req.json();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const redirectUrl = "${callbackUrl}";
  const exp = Math.floor(Date.now() / 1000) + 300;
  const sig = crypto.createHmac("sha256", OTP_KEY)
    .update(\`start:\${cleanEmail}:${hp}:\${redirectUrl}:\${exp}\`).digest("hex");

  const qs = new URLSearchParams({
    domain: "${cleanDomain}", email: cleanEmail, purpose: "${hp}", redirectUrl, exp: String(exp), sig
  });
  return NextResponse.json({ verifyUrl: \`\${OTP_BASE}/session/start?\${qs}\` });
}

// GET /auth/callback -> verify HMAC locally
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const token = sp.get("token") || "", email = (sp.get("email") || "").toLowerCase();
  const purpose = sp.get("purpose") || "", exp = sp.get("exp") || "0", sig = sp.get("sig") || "";
  if (Number(exp) < Math.floor(Date.now() / 1000)) return NextResponse.json({ error: "Expired" }, { status: 400 });

  const expected = crypto.createHmac("sha256", OTP_KEY)
    .update(\`verified:\${token}:\${email}:\${purpose}:\${exp}\`).digest("hex");
  const ok = expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
  if (!ok) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });

  // ${afterVerifyComment}
  return NextResponse.json({ verified: true, email, purpose });
}`,

                nuxt: `// Nuxt 3 Server — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
import crypto from "crypto";

export default defineEventHandler(async event => {
  const { email } = await readBody(event);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const key = process.env.EMAIL_SENDER_OTP_KEY!;
  const redirectUrl = "${callbackUrl}";
  const exp = Math.floor(Date.now() / 1000) + 300;
  const sig = crypto.createHmac("sha256", key)
    .update(\`start:\${cleanEmail}:${hp}:\${redirectUrl}:\${exp}\`).digest("hex");

  const qs = new URLSearchParams({
    domain: "${cleanDomain}", email: cleanEmail, purpose: "${hp}", redirectUrl, exp: String(exp), sig
  });
  return { verifyUrl: \`${base}/session/start?\${qs}\` };
});

// In your /auth/callback route: verify HMAC("verified:{token}:{email}:{purpose}:{exp}") locally.`,

                fastify: `// Fastify — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
import crypto from "crypto";

const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY;

fastify.post("/auth/${routeSlug}", async (req, reply) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const redirectUrl = "${callbackUrl}";
  const exp = Math.floor(Date.now() / 1000) + 300;
  const sig = crypto.createHmac("sha256", OTP_KEY)
    .update(\`start:\${email}:${hp}:\${redirectUrl}:\${exp}\`).digest("hex");
  const qs = new URLSearchParams({
    domain: "${cleanDomain}", email, purpose: "${hp}", redirectUrl, exp: String(exp), sig
  });
  return reply.send({ verifyUrl: \`${base}/session/start?\${qs}\` });
});

fastify.get("/auth/callback", async (req, reply) => {
  const { token = "", email = "", purpose = "", exp = "0", sig = "" } = req.query;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return reply.code(400).send({ error: "Expired" });
  const expected = crypto.createHmac("sha256", OTP_KEY)
    .update(\`verified:\${token}:\${email.toLowerCase()}:\${purpose}:\${exp}\`).digest("hex");
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) {
    return reply.code(401).send({ error: "Invalid signature" });
  }
  // ${afterVerifyComment}
  return { verified: true, email, purpose };
});`,

                bun: `// Bun — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
import crypto from "crypto";

const OTP_KEY = Bun.env.EMAIL_SENDER_OTP_KEY!;

export function buildHostedVerifyUrl(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  const redirectUrl = "${callbackUrl}";
  const exp = Math.floor(Date.now() / 1000) + 300;
  const sig = crypto.createHmac("sha256", OTP_KEY)
    .update(\`start:\${cleanEmail}:${hp}:\${redirectUrl}:\${exp}\`).digest("hex");
  const qs = new URLSearchParams({
    domain: "${cleanDomain}", email: cleanEmail, purpose: "${hp}", redirectUrl, exp: String(exp), sig
  });
  return \`${base}/session/start?\${qs}\`;
}

export function verifySignedCallback(params: URLSearchParams) {
  const token = params.get("token") || "", email = (params.get("email") || "").toLowerCase();
  const purpose = params.get("purpose") || "", exp = params.get("exp") || "0", sig = params.get("sig") || "";
  if (Number(exp) < Math.floor(Date.now() / 1000)) return null;
  const expected = crypto.createHmac("sha256", OTP_KEY)
    .update(\`verified:\${token}:\${email}:\${purpose}:\${exp}\`).digest("hex");
  return expected.length === sig.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
    ? { email, purpose, token }
    : null;
}`,

                react: `// React Frontend — ${hTitle} (Hosted Verify · Zero-Proxy Redirect)
// No custom OTP UI needed! Your backend signs the URL, and the browser redirects to Email Sender.
import { useState } from "react";

export function HostedVerifyButton() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleStart(e) {
    e.preventDefault();
    setLoading(true);
    // Call YOUR backend route which returns the HMAC-signed /session/start URL
    const res = await fetch("/api/auth/${routeSlug}", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (data.verifyUrl) {
      window.location.href = data.verifyUrl; // Opens ${companyName} x Email Sender Hosted Page
    } else {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleStart}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <button type="submit" disabled={loading}>
        {loading ? "Redirecting..." : "Continue to Verify OTP"}
      </button>
    </form>
  );
}`,

                fastapi: `# Python FastAPI — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
# Works on PythonAnywhere Free, Render, Railway, VPS — ZERO outbound HTTP requests!
# .env -> EMAIL_SENDER_OTP_KEY=your_es_otp_key
import hashlib, hmac, os, time
from urllib.parse import urlencode
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import RedirectResponse

app = FastAPI()
OTP_BASE = "${base}"
OTP_KEY = os.getenv("EMAIL_SENDER_OTP_KEY", "").strip()
APP_DOMAIN = "${cleanDomain}"

def build_start_url(email: str, redirect_url: str, purpose: str = "${hp}") -> str:
    clean_email = email.strip().lower()
    exp = int(time.time()) + 300
    msg = f"start:{clean_email}:{purpose}:{redirect_url}:{exp}".encode()
    sig = hmac.new(OTP_KEY.encode(), msg, hashlib.sha256).hexdigest()
    qs = urlencode({"domain": APP_DOMAIN, "email": clean_email, "purpose": purpose,
                    "redirectUrl": redirect_url, "exp": str(exp), "sig": sig})
    return f"{OTP_BASE}/session/start?{qs}"

@app.get("/auth/${routeSlug}/start")
def start_verify(email: str):
    return RedirectResponse(build_start_url(email, "${callbackUrl}"), status_code=302)

@app.get("/auth/callback")
def auth_callback(token: str = Query(...), email: str = Query(...),
                  purpose: str = Query(...), exp: int = Query(...), sig: str = Query(...)):
    if exp < int(time.time()):
        raise HTTPException(400, "Verification link expired")
    msg = f"verified:{token}:{email.strip().lower()}:{purpose}:{exp}".encode()
    expected = hmac.new(OTP_KEY.encode(), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig.strip().lower()):
        raise HTTPException(401, "Invalid verification signature")
    # ${afterVerifyComment}
    return {"verified": True, "email": email, "purpose": purpose}`,

                flask: `# Python Flask — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
# 100% PythonAnywhere Free Plan compatible (zero outbound requests, no 403 ProxyError!)
# .env -> EMAIL_SENDER_OTP_KEY=your_es_otp_key
import hashlib, hmac, os, time
from urllib.parse import urlencode
from flask import Flask, request, redirect, jsonify

app = Flask(__name__)
OTP_BASE = "${base}"
OTP_KEY = os.getenv("EMAIL_SENDER_OTP_KEY", "").strip()
APP_DOMAIN = "${cleanDomain}"

@app.route("/auth/${routeSlug}", methods=["POST"])
def start_verify():
    email = (request.form.get("email") or "").strip().lower()
    redirect_url = "${callbackUrl}"
    exp = int(time.time()) + 300
    msg = f"start:{email}:${hp}:{redirect_url}:{exp}".encode("utf-8")
    sig = hmac.new(OTP_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    qs = urlencode({
        "domain": APP_DOMAIN, "email": email, "purpose": "${hp}",
        "redirectUrl": redirect_url, "exp": str(exp), "sig": sig
    })
    return redirect(f"{OTP_BASE}/session/start?{qs}", code=302)

@app.route("/auth/callback")
def auth_callback():
    token = request.args.get("token", "").strip()
    email = request.args.get("email", "").strip().lower()
    purpose = request.args.get("purpose", "").strip()
    exp = int(request.args.get("exp", "0") or 0)
    sig = request.args.get("sig", "").strip().lower()

    if exp < int(time.time()):
        return jsonify({"error": "Verification link expired"}), 400
    msg = f"verified:{token}:{email}:{purpose}:{exp}".encode("utf-8")
    expected = hmac.new(OTP_KEY.encode("utf-8"), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig):
        return jsonify({"error": "Invalid verification signature"}), 401

    # ${afterVerifyComment}
    return jsonify({"verified": True, "email": email, "purpose": purpose})`,

                django: `# Python Django — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
# Works on PythonAnywhere Free & any host with zero outbound HTTP calls!
import hashlib, hmac, os, time
from urllib.parse import urlencode
from django.http import JsonResponse
from django.shortcuts import redirect

OTP_BASE = "${base}"
OTP_KEY = os.getenv("EMAIL_SENDER_OTP_KEY", "").strip()

def start_verify(request):
    email = (request.POST.get("email") or "").strip().lower()
    redirect_url = "${callbackUrl}"
    exp = int(time.time()) + 300
    sig = hmac.new(OTP_KEY.encode(), f"start:{email}:${hp}:{redirect_url}:{exp}".encode(), hashlib.sha256).hexdigest()
    qs = urlencode({"domain": "${cleanDomain}", "email": email, "purpose": "${hp}",
                    "redirectUrl": redirect_url, "exp": str(exp), "sig": sig})
    return redirect(f"{OTP_BASE}/session/start?{qs}")

def auth_callback(request):
    token = request.GET.get("token", "").strip()
    email = request.GET.get("email", "").strip().lower()
    purpose = request.GET.get("purpose", "").strip()
    exp = int(request.GET.get("exp", "0") or 0)
    sig = request.GET.get("sig", "").strip().lower()
    if exp < int(time.time()):
        return JsonResponse({"error": "Expired"}, status=400)
    expected = hmac.new(OTP_KEY.encode(), f"verified:{token}:{email}:{purpose}:{exp}".encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig):
        return JsonResponse({"error": "Invalid signature"}, status=401)
    # ${afterVerifyComment}
    return JsonResponse({"verified": True, "email": email, "purpose": purpose})`,

                php: `<?php
// PHP — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
// Works on InfinityFree, 000webhost, shared cPanel & every PHP host (no cURL needed!)
$OTP_BASE = "${base}";
$OTP_KEY  = trim(getenv("EMAIL_SENDER_OTP_KEY"));

function build_hosted_verify_url($email) {
    global $OTP_BASE, $OTP_KEY;
    $email = strtolower(trim($email));
    $redirectUrl = "${callbackUrl}";
    $exp = time() + 300;
    $sig = hash_hmac("sha256", "start:{$email}:${hp}:{$redirectUrl}:{$exp}", $OTP_KEY);
    return $OTP_BASE . "/session/start?" . http_build_query([
        "domain" => "${cleanDomain}", "email" => $email, "purpose" => "${hp}",
        "redirectUrl" => $redirectUrl, "exp" => $exp, "sig" => $sig
    ]);
}

function verify_hosted_callback() {
    global $OTP_KEY;
    $token = $_GET["token"] ?? "";
    $email = strtolower(trim($_GET["email"] ?? ""));
    $purpose = $_GET["purpose"] ?? "";
    $exp = intval($_GET["exp"] ?? 0);
    $sig = strtolower(trim($_GET["sig"] ?? ""));
    if ($exp < time()) return null;
    $expected = hash_hmac("sha256", "verified:{$token}:{$email}:{$purpose}:{$exp}", $OTP_KEY);
    if (!hash_equals($expected, $sig)) return null;
    // ${afterVerifyComment}
    return ["email" => $email, "purpose" => $purpose, "token" => $token];
}`,

                wordpress: `<?php
// WordPress — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
// define('EMAIL_SENDER_OTP_KEY', 'your_es_otp_key'); in wp-config.php
function es_build_hosted_verify_url($email) {
    $email = strtolower(trim($email));
    $redirect_url = home_url("/auth/callback");
    $exp = time() + 300;
    $sig = hash_hmac("sha256", "start:{$email}:${hp}:{$redirect_url}:{$exp}", EMAIL_SENDER_OTP_KEY);
    return add_query_arg([
        "domain" => "${cleanDomain}", "email" => $email, "purpose" => "${hp}",
        "redirectUrl" => $redirect_url, "exp" => $exp, "sig" => $sig
    ], "${base}/session/start");
}

function es_verify_hosted_callback() {
    $token = sanitize_text_field($_GET["token"] ?? "");
    $email = strtolower(sanitize_email($_GET["email"] ?? ""));
    $purpose = sanitize_text_field($_GET["purpose"] ?? "");
    $exp = intval($_GET["exp"] ?? 0);
    $sig = strtolower(sanitize_text_field($_GET["sig"] ?? ""));
    if ($exp < time()) return false;
    $expected = hash_hmac("sha256", "verified:{$token}:{$email}:{$purpose}:{$exp}", EMAIL_SENDER_OTP_KEY);
    return hash_equals($expected, $sig);
}`,

                go: `// Go — ${hTitle} (Hosted Verify · Zero-Proxy Signed Redirect)
package otp

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/url"
	"os"
	"strings"
	"time"
)

func signHmac(msg string) string {
	mac := hmac.New(sha256.New, []byte(strings.TrimSpace(os.Getenv("EMAIL_SENDER_OTP_KEY"))))
	mac.Write([]byte(msg))
	return hex.EncodeToString(mac.Sum(nil))
}

func BuildHostedVerifyURL(email string) string {
	clean := strings.ToLower(strings.TrimSpace(email))
	redirectURL := "${callbackUrl}"
	exp := time.Now().Unix() + 300
	sig := signHmac(fmt.Sprintf("start:%s:${hp}:%s:%d", clean, redirectURL, exp))
	q := url.Values{
		"domain": {"${cleanDomain}"}, "email": {clean}, "purpose": {"${hp}"},
		"redirectUrl": {redirectURL}, "exp": {fmt.Sprint(exp)}, "sig": {sig},
	}
	return "${base}/session/start?" + q.Encode()
}

func VerifyCallback(token, email, purpose string, exp int64, sig string) bool {
	if exp < time.Now().Unix() {
		return false
	}
	expected := signHmac(fmt.Sprintf("verified:%s:%s:%s:%d", token, strings.ToLower(strings.TrimSpace(email)), purpose, exp))
	return hmac.Equal([]byte(expected), []byte(strings.ToLower(strings.TrimSpace(sig))))
}`,

                curl: `# Terminal Test — Hosted Verify (Zero-Proxy Signed Redirect)
# Generate a signed start URL locally (works on PythonAnywhere Free & any host):
export EMAIL_SENDER_OTP_KEY="your_es_otp_key"
EMAIL="user@example.com"
REDIRECT="${callbackUrl}"
EXP=$(( $(date +%s) + 300 ))
SIG=$(printf "start:%s:${hp}:%s:%s" "$EMAIL" "$REDIRECT" "$EXP" | openssl dgst -sha256 -hmac "$EMAIL_SENDER_OTP_KEY" | awk '{print $2}')

# Open this URL in any browser to test ${companyName} x Email Sender Hosted Page:
echo "${base}/session/start?domain=${cleanDomain}&email=$EMAIL&purpose=${hp}&redirectUrl=$REDIRECT&exp=$EXP&sig=$SIG"`
            };
        }

        // Hosted Verify — Standard Server-to-Server API (/session/create + /session/confirm)
        return {
            node: `// Node / Express — ${hTitle} (Hosted Verify · Standard Server API)
// Best for Vercel, Render, Railway, AWS, VPS (hosts allowing outbound HTTPS)
// .env -> EMAIL_SENDER_OTP_KEY=your_es_otp_key
const OTP_BASE = "${base}";
const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY;

// Step 1: Create Hosted Verify session on your backend
export async function startHostedSession(req, res) {
  const r = await fetch(\`\${OTP_BASE}/session/create\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": OTP_KEY },
    body: JSON.stringify({
      email: req.body.email,
      purpose: "${hp}",
      redirectUrl: "${callbackUrl}"
    })
  });
  const json = await r.json();
  if (!json.success) return res.status(r.status).json(json);
  return res.json({ verifyUrl: json.data.verifyUrl });
}

// Step 2: Confirm one-time token on /auth/callback
export async function confirmHostedCallback(req, res) {
  const r = await fetch(\`\${OTP_BASE}/session/confirm\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": OTP_KEY },
    body: JSON.stringify({ token: req.query.token })
  });
  const json = await r.json();
  if (!json.success || !json.data?.verified) return res.status(401).json(json);
  // ${afterVerifyComment}
  return res.json({ verified: true, email: json.data.email });
}`,

            next: `// Next.js App Router — ${hTitle} (Hosted Verify · Standard Server API)
import { NextResponse } from "next/server";

const OTP_BASE = "${base}";
const OTP_KEY = process.env.EMAIL_SENDER_OTP_KEY;

export async function POST(req) {
  const { step, email, token } = await req.json();
  const path = step === "confirm" ? "/session/confirm" : "/session/create";
  const payload = step === "confirm"
    ? { token }
    : { email, purpose: "${hp}", redirectUrl: "${callbackUrl}" };

  const r = await fetch(\`\${OTP_BASE}\${path}\`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": OTP_KEY },
    body: JSON.stringify(payload)
  });
  return NextResponse.json(await r.json(), { status: r.status });
}`,

            nuxt: `// Nuxt 3 Server — ${hTitle} (Hosted Verify · Standard Server API)
export default defineEventHandler(async event => {
  const { step, email, token } = await readBody(event);
  return await $fetch(\`${base}/\${step === "confirm" ? "session/confirm" : "session/create"}\`, {
    method: "POST",
    headers: { "x-api-key": process.env.EMAIL_SENDER_OTP_KEY! },
    body: step === "confirm" ? { token } : { email, purpose: "${hp}", redirectUrl: "${callbackUrl}" }
  });
});`,

            fastify: `// Fastify — ${hTitle} (Hosted Verify · Standard Server API)
fastify.post("/auth/${routeSlug}", async (req, reply) => {
  const r = await fetch("${base}/session/create", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": process.env.EMAIL_SENDER_OTP_KEY },
    body: JSON.stringify({ email: req.body.email, purpose: "${hp}", redirectUrl: "${callbackUrl}" })
  });
  return reply.code(r.status).send(await r.json());
});`,

            bun: `// Bun — ${hTitle} (Hosted Verify · Standard Server API)
export async function createHostedSession(email: string) {
  const r = await fetch("${base}/session/create", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY! },
    body: JSON.stringify({ email, purpose: "${hp}", redirectUrl: "${callbackUrl}" })
  });
  return r.json();
}
export async function confirmHostedToken(token: string) {
  const r = await fetch("${base}/session/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY! },
    body: JSON.stringify({ token })
  });
  return r.json();
}`,

            react: `// React Frontend — ${hTitle} (Hosted Verify · Standard)
import { useState } from "react";

export function HostedStandardButton() {
  const [email, setEmail] = useState("");
  async function start(e) {
    e.preventDefault();
    const res = await fetch("/api/auth/${routeSlug}", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (data.verifyUrl) window.location.href = data.verifyUrl;
  }
  return (
    <form onSubmit={start}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <button type="submit">Verify with Email Sender</button>
    </form>
  );
}`,

            fastapi: `# Python FastAPI — ${hTitle} (Hosted Verify · Standard Server API)
# Note: On PythonAnywhere Free Plan, switch to "Zero-Proxy Signed Redirect" above!
import os, httpx
from fastapi import FastAPI

app = FastAPI()
HEADERS = {"x-api-key": os.getenv("EMAIL_SENDER_OTP_KEY", "")}

@app.post("/auth/${routeSlug}")
async def create_session(email: str):
    async with httpx.AsyncClient() as client:
        r = await client.post("${base}/session/create", headers=HEADERS,
                              json={"email": email, "purpose": "${hp}", "redirectUrl": "${callbackUrl}"})
        return r.json()

@app.get("/auth/callback")
async def confirm_session(token: str):
    async with httpx.AsyncClient() as client:
        r = await client.post("${base}/session/confirm", headers=HEADERS, json={"token": token})
        return r.json()`,

            flask: `# Python Flask — ${hTitle} (Hosted Verify · Standard Server API)
# Note: On PythonAnywhere Free Plan, switch to "Zero-Proxy Signed Redirect" above!
import os, requests
from flask import Flask, request, redirect, jsonify

app = Flask(__name__)
HEADERS = {"x-api-key": os.getenv("EMAIL_SENDER_OTP_KEY", "")}

@app.route("/auth/${routeSlug}", methods=["POST"])
def create_session():
    r = requests.post("${base}/session/create", headers=HEADERS,
                      json={"email": request.form["email"], "purpose": "${hp}", "redirectUrl": "${callbackUrl}"}, timeout=15)
    data = r.json()
    return redirect(data["data"]["verifyUrl"]) if data.get("success") else (jsonify(data), r.status_code)

@app.route("/auth/callback")
def confirm_session():
    r = requests.post("${base}/session/confirm", headers=HEADERS, json={"token": request.args["token"]}, timeout=15)
    return jsonify(r.json()), r.status_code`,

            django: `# Python Django — ${hTitle} (Hosted Verify · Standard Server API)
# Note: On PythonAnywhere Free Plan, switch to "Zero-Proxy Signed Redirect" above!
import os, requests
from django.http import JsonResponse
from django.shortcuts import redirect

HEADERS = {"x-api-key": os.getenv("EMAIL_SENDER_OTP_KEY", "")}

def create_session(request):
    r = requests.post("${base}/session/create", headers=HEADERS,
                      json={"email": request.POST["email"], "purpose": "${hp}", "redirectUrl": "${callbackUrl}"}, timeout=15)
    data = r.json()
    return redirect(data["data"]["verifyUrl"]) if data.get("success") else JsonResponse(data, status=r.status_code)

def confirm_session(request):
    r = requests.post("${base}/session/confirm", headers=HEADERS, json={"token": request.GET["token"]}, timeout=15)
    return JsonResponse(r.json(), status=r.status_code)`,

            php: `<?php
// PHP — ${hTitle} (Hosted Verify · Standard Server API)
// Note: On free shared PHP hosts blocking cURL, use "Zero-Proxy Signed Redirect" above!
function es_post($path, $payload) {
    $ch = curl_init("${base}" . $path);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ["Content-Type: application/json", "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")],
        CURLOPT_POSTFIELDS => json_encode($payload)
    ]);
    $res = curl_exec($ch);
    curl_close($ch);
    return json_decode($res, true);
}
// Step 1: $session = es_post("/session/create", ["email" => $email, "purpose" => "${hp}", "redirectUrl" => "${callbackUrl}"]);
// Step 2: $check   = es_post("/session/confirm", ["token" => $_GET["token"]]);`,

            wordpress: `<?php
// WordPress — ${hTitle} (Hosted Verify · Standard Server API)
function es_create_hosted_session($email) {
    $res = wp_remote_post("${base}/session/create", [
        "headers" => ["Content-Type" => "application/json", "x-api-key" => EMAIL_SENDER_OTP_KEY],
        "body" => wp_json_encode(["email" => $email, "purpose" => "${hp}", "redirectUrl" => home_url("/auth/callback")])
    ]);
    return json_decode(wp_remote_retrieve_body($res), true);
}`,

            go: `// Go — ${hTitle} (Hosted Verify · Standard Server API)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
)

func CreateHostedSession(email string) (*http.Response, error) {
	body, _ := json.Marshal(map[string]string{
		"email": email, "purpose": "${hp}", "redirectUrl": "${callbackUrl}",
	})
	req, _ := http.NewRequest("POST", "${base}/session/create", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return http.DefaultClient.Do(req)
}`,

            curl: `# cURL — Hosted Verify (Standard Server API)
export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

# 1. Create a Hosted Verify session:
curl -X POST "${base}/session/create" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{"email":"user@example.com","purpose":"${hp}","redirectUrl":"${callbackUrl}"}'

# 2. Confirm the callback token on your server:
curl -X POST "${base}/session/confirm" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{"token":"es_tok_from_callback_query"}'`
        };
    }

    // =========================================================================
    // Special Resend OTP Flow (handles 429 + retryAfter cooldown cleanly)
    // =========================================================================
    if (isResend) {
        return {
            node: `// Express — Resend OTP with 30s Cooldown Handling (works for register / forgot_password / login)
export async function resendOtp(req, res) {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = req.body;

  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });

  const json = await r.json();
  if (r.status === 429) {
    // Cooldown active — show countdown timer on frontend
    return res.status(429).json({
      error: json.message,
      retryAfter: json.retryAfter || 30
    });
  }
  if (!r.ok) return res.status(r.status).json({ error: json.message });

  res.json({
    ok: true,
    channel: json.data.channel,
    resendAfterSeconds: json.data.resendAfterSeconds || 30
  });
}`,

            next: `// Next.js App Router — app/api/otp/resend/route.js
import { NextResponse } from "next/server";

export async function POST(req) {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = await req.json();

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });

  const json = await res.json();
  return NextResponse.json(json, { status: res.status });
}`,

            nuxt: `// Nuxt 3 (Nitro) — server/api/otp/resend.post.ts
export default defineEventHandler(async event => {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = await readBody(event);
  const config = useRuntimeConfig();

  return await $fetch("${base}/send", {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body: { email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} }
  });
});`,

            fastify: `// Fastify — Resend OTP Route (with 429 cooldown forwarding)
fastify.post("/api/otp/resend", async (req, reply) => {
  const { email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", otp" : ""} } = req.body;
  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(otp)" : ""} })
  });
  return reply.code(r.status).send(await r.json());
});`,

            bun: `// Bun — Resend OTP Helper with Cooldown Check
export async function resendOtp(email, purpose = "${p}", channel = "auto"${mode === "send_only" ? ", myOtp" : ""}) {
  const r = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, purpose, channel${mode === "send_only" ? ", otp: String(myOtp)" : ""} })
  });
  const json = await r.json();
  if (r.status === 429) return { ok: false, retryAfter: json.retryAfter || 30, message: json.message };
  return { ok: r.ok, data: json.data };
}`,

            react: `// React — Resend OTP Button with Live Countdown Timer
import { useEffect, useState } from "react";

export function ResendOtpButton({ email, purpose = "${p}", channel = "auto" }) {
  const [left, setLeft] = useState(30);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft(s => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  async function handleResend() {
    setBusy(true);
    const r = await fetch("/api/otp/resend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose, channel })
    });
    const d = await r.json();
    setLeft(d.retryAfter || d.resendAfterSeconds || 30);
    setBusy(false);
  }

  return (
    <button type="button" disabled={busy || left > 0} onClick={handleResend}>
      {left > 0 ? \`Resend OTP in \${left}s\` : busy ? "Sending..." : "Resend OTP"}
    </button>
  );
}`,

            fastapi: `# Python FastAPI — Resend OTP (handles 429 cooldown)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class ResendReq(BaseModel):
    email: EmailStr
    purpose: str = "${p}"
    channel: str = "auto"

@app.post("/api/otp/resend")
async def resend_otp(body: ResendReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            "${base}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json=body.model_dump(),
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json())
    return r.json()["data"]`,

            flask: `# Python Flask — Resend OTP Route
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/otp/resend")
def resend_otp():
    data = request.get_json(force=True)
    r = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": data["email"],
            "purpose": data.get("purpose", "${p}"),
            "channel": data.get("channel", "auto"),
        },
        timeout=15,
    )
    return jsonify(r.json()), r.status_code`,

            django: `# Python Django — Resend OTP View
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

@require_POST
def resend_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": body["email"],
            "purpose": body.get("purpose", "${p}"),
            "channel": body.get("channel", "auto"),
        },
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)`,

            php: `<?php
// PHP — Resend OTP (replaces previous OTP & enforces 30s cooldown)
function resendOtp(string $email, string $purpose = "${p}", string $channel = "auto"): array {
    $ch = curl_init("${base}/send");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "email" => $email,
            "purpose" => $purpose,
            "channel" => $channel
        ])
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}`,

            wordpress: `<?php
// WordPress — Resend OTP Helper
function es_wp_resend_otp($email, $purpose = '${p}', $channel = 'auto') {
    $res = wp_remote_post('${base}/send', [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode([
            'email'   => sanitize_email($email),
            'purpose' => $purpose,
            'channel' => $channel,
        ]),
    ]);
    return is_wp_error($res) ? ['success' => false] : json_decode(wp_remote_retrieve_body($res), true);
}`,

            go: `// Go — Resend OTP (calling /send again issues a fresh code after 30s cooldown)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func ResendOTP(email, purpose, channel string) (*http.Response, error) {
	b, _ := json.Marshal(map[string]any{"email": email, "purpose": purpose, "channel": channel})
	req, err := http.NewRequest("POST", "${base}/send", bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}`,

            curl: `# Resend OTP — Call /send again with the same purpose (30s cooldown enforced)
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "purpose": "${p}",
    "channel": "auto"
  }'`
        };
    }

    // =========================================================================
    // Mode 1: Send-Only (Use My Own OTP) for Register / Forgot Password / Login / Verify
    // =========================================================================
    if (mode === "send_only") {
        return {
            node: `// Express — ${meta.title} (Send-Only Mode: pass your own OTP)
export async function send${flow === "forgot_password" ? "Reset" : flow === "login" ? "Login" : ""}Otp(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({
      email,
      otp: String(myOtp),
      purpose: "${p}",
      channel, // "auto" (Sync -> Email) | "sync" | "email"
      expiresInMinutes: 5
    })
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "Failed to send OTP");
  return json.data; // { sent: true, channel: "sync" | "email" }
}`,

            next: `// Next.js App Router — app/api/auth/${routeSlug}/route.js (Send-Only)
import { NextResponse } from "next/server";

export async function POST(req) {
  const { email, otp, channel = "auto" } = await req.json();

  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });

  return NextResponse.json(await res.json(), { status: res.status });
}`,

            nuxt: `// Nuxt 3 (Nitro) — server/api/auth/${routeSlug}.post.ts (Send-Only)
export default defineEventHandler(async event => {
  const { email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();

  return await $fetch("${base}/send", {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body: { email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 }
  });
});`,

            fastify: `// Fastify — ${meta.title} (Send-Only Mode)
fastify.post("/api/auth/${routeSlug}", async (request, reply) => {
  const { email, otp, channel = "auto" } = request.body;
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(otp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });
  return reply.code(res.status).send(await res.json());
});`,

            bun: `// Bun — ${meta.title} (Send-Only Mode)
export async function sendOtpWithBun(email, myOtp, channel = "auto") {
  const res = await fetch("${base}/send", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify({ email, otp: String(myOtp), purpose: "${p}", channel, expiresInMinutes: 5 })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || "OTP dispatch failed");
  return json.data;
}`,

            react: `// React — ${meta.title} Channel Picker (Sync vs Gmail)
import { useState } from "react";

export function OtpChannelStep({ onSend }) {
  const [email, setEmail] = useState("");
  const [channel, setChannel] = useState("auto");
  const [syncAvailable, setSyncAvailable] = useState(false);

  async function handleEmailChange(val) {
    setEmail(val);
    if (!val.includes("@")) return setSyncAvailable(false);
    const r = await fetch("/api/otp/check-channel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: val })
    });
    const d = await r.json();
    setSyncAvailable(Boolean(d.syncAvailable));
    setChannel(d.syncAvailable ? "sync" : "email");
  }

  return (
    <div>
      <input value={email} onChange={e => handleEmailChange(e.target.value)} placeholder="you@example.com" />
      {syncAvailable && (
        <div>
          <button type="button" onClick={() => setChannel("sync")}>Sync DM (Instant)</button>
          <button type="button" onClick={() => setChannel("email")}>Gmail</button>
        </div>
      )}
      <button onClick={() => onSend(email, channel, "${p}")}>Send Code</button>
    </div>
  );
}`,

            fastapi: `# Python FastAPI — ${meta.title} (Send-Only Mode)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class SendOtpBody(BaseModel):
    email: EmailStr
    otp: str
    channel: str = "auto"

@app.post("/api/auth/${routeSlug}")
async def send_otp(body: SendOtpBody):
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(
            "${base}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={
                "email": body.email,
                "otp": body.otp,
                "purpose": "${p}",
                "channel": body.channel,
                "expiresInMinutes": 5
            },
        )
    if res.status_code >= 400:
        raise HTTPException(status_code=res.status_code, detail=res.json().get("message"))
    return res.json()["data"]`,

            flask: `# Python Flask — ${meta.title} (Send-Only Mode)
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/auth/${routeSlug}")
def send_otp():
    data = request.get_json(force=True)
    res = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": data["email"],
            "otp": str(data["otp"]),
            "purpose": "${p}",
            "channel": data.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return jsonify(res.json()), res.status_code`,

            django: `# Python Django — ${meta.title} (Send-Only View)
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

@require_POST
def send_otp_view(request):
    body = json.loads(request.body)
    res = requests.post(
        "${base}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={
            "email": body["email"],
            "otp": str(body["otp"]),
            "purpose": "${p}",
            "channel": body.get("channel", "auto"),
            "expiresInMinutes": 5
        },
        timeout=15,
    )
    return JsonResponse(res.json(), status=res.status_code)`,

            php: `<?php
// PHP — ${meta.title} (Send-Only Mode)
function sendAppOtp(string $email, string $otp, string $channel = "auto"): array {
    $ch = curl_init("${base}/send");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode([
            "email" => $email,
            "otp" => $otp,
            "purpose" => "${p}",
            "channel" => $channel,
            "expiresInMinutes" => 5
        ])
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}`,

            wordpress: `<?php
// WordPress — ${meta.title} (Send-Only Mode)
function es_send_wp_otp($email, $otp, $channel = 'auto') {
    $response = wp_remote_post('${base}/send', [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode([
            'email'            => sanitize_email($email),
            'otp'              => (string) $otp,
            'purpose'          => '${p}',
            'channel'          => $channel,
            'expiresInMinutes' => 5,
        ]),
    ]);
    return is_wp_error($response) ? ['ok' => false] : json_decode(wp_remote_retrieve_body($response), true);
}`,

            go: `// Go (net/http) — ${meta.title} (Send-Only Mode)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func SendOTP(email, code, channel string) (*http.Response, error) {
	payload, _ := json.Marshal(map[string]any{
		"email":            email,
		"otp":              code,
		"purpose":          "${p}",
		"channel":          channel,
		"expiresInMinutes": 5,
	})
	req, err := http.NewRequest("POST", "${base}/send", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}`,

            curl: `# ${meta.title} (Send-Only Mode)
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "${p}",
    "channel": "auto",
    "expiresInMinutes": 5
  }'`
        };
    }

    // =========================================================================
    // Mode 2: Managed OTP (Generate + Send + Verify) for Register / Forgot Password / Login / Verify
    // =========================================================================
    return {
        node: `// Express — ${meta.title} (Managed OTP for ${companyName})
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

// 1) Send ${meta.title} OTP
export async function startFlow(req, res) {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  const json = await r.json();
  if (!r.ok) return res.status(r.status).json({ error: json.message });
  res.json({ ok: true, channel: json.data.channel, resendAfterSeconds: json.data.resendAfterSeconds });
}

// 2) Verify OTP & complete ${meta.title}
export async function completeFlow(req, res) {
  const { email, otp${flow === "forgot_password" ? ", newPassword" : ""} } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  const json = await r.json();
  if (!r.ok || !json.data?.verified) {
    return res.status(400).json({ error: json.message || "Invalid OTP" });
  }
  // ${afterVerifyComment}
  res.json({ ok: true, verified: true });
}`,

        next: `// Next.js App Router — app/api/auth/${routeSlug}/route.js (Managed OTP)
import { NextResponse } from "next/server";

const OTP_BASE = "${base}";

export async function POST(req) {
  const { action, email, otp, channel = "auto" } = await req.json();
  const path = action === "verify" ? "/verify" : "/send";
  const payload =
    action === "verify"
      ? { email, otp, purpose: "${p}" }
      : { email, purpose: "${p}", channel };

  const res = await fetch(\`\${OTP_BASE}\${path}\`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
    },
    body: JSON.stringify(payload)
  });

  return NextResponse.json(await res.json(), { status: res.status });
}`,

        nuxt: `// Nuxt 3 (Nitro) — server/api/auth/${routeSlug}.post.ts (Managed OTP)
export default defineEventHandler(async event => {
  const { action, email, otp, channel = "auto" } = await readBody(event);
  const config = useRuntimeConfig();
  const path = action === "verify" ? "/verify" : "/send";

  return await $fetch(\`${base}\${path}\`, {
    method: "POST",
    headers: { "x-api-key": config.emailSenderOtpKey },
    body:
      action === "verify"
        ? { email, otp, purpose: "${p}" }
        : { email, purpose: "${p}", channel }
  });
});`,

        fastify: `// Fastify — ${meta.title} (Managed OTP: Send + Verify)
const OTP_BASE = "${base}";
const otpHeaders = () => ({
  "Content-Type": "application/json",
  "x-api-key": process.env.EMAIL_SENDER_OTP_KEY
});

fastify.post("/api/auth/${routeSlug}/send", async (req, reply) => {
  const { email, channel = "auto" } = req.body;
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  return reply.code(r.status).send(await r.json());
});

fastify.post("/api/auth/${routeSlug}/verify", async (req, reply) => {
  const { email, otp } = req.body;
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: otpHeaders(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  // ${afterVerifyComment}
  return reply.code(r.status).send(await r.json());
});`,

        bun: `// Bun — ${meta.title} (Managed OTP: Send + Verify)
const OTP_BASE = "${base}";
const headers = () => ({
  "Content-Type": "application/json",
  "x-api-key": Bun.env.EMAIL_SENDER_OTP_KEY
});

export async function sendOtp(email, channel = "auto") {
  const r = await fetch(\`\${OTP_BASE}/send\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, purpose: "${p}", channel })
  });
  return r.json();
}

export async function verifyOtp(email, otp) {
  const r = await fetch(\`\${OTP_BASE}/verify\`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, otp, purpose: "${p}" })
  });
  const json = await r.json();
  return r.ok && Boolean(json.data?.verified);
}`,

        react: `// React — ${meta.title} Flow (Send + Verify + Resend)
import { useState } from "react";

export function ManagedOtpForm() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("send");
  const [msg, setMsg] = useState("");

  async function requestCode() {
    const r = await fetch("/api/auth/${routeSlug}/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, purpose: "${p}", channel: "auto" })
    });
    const d = await r.json();
    if (r.ok) {
      setStep("verify");
      setMsg(d.channel === "sync" ? "Sent to your Sync DM!" : "Sent to your Email!");
    }
  }

  async function verifyCode() {
    const r = await fetch("/api/auth/${routeSlug}/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otp, purpose: "${p}" })
    });
    const d = await r.json();
    if (d.verified) setMsg("${afterVerifyComment}");
  }

  return (
    <div>
      {step === "send" ? (
        <>
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          <button onClick={requestCode}>Send ${meta.label} Code</button>
        </>
      ) : (
        <>
          <input value={otp} onChange={e => setOtp(e.target.value)} placeholder="6-digit code" />
          <button onClick={verifyCode}>Verify OTP</button>
          <button type="button" onClick={requestCode}>Resend OTP</button>
        </>
      )}
      {msg && <p>{msg}</p>}
    </div>
  );
}`,

        fastapi: `# Python FastAPI — ${meta.title} (Managed OTP: Send + Verify)
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()
OTP_BASE = "${base}"

class SendReq(BaseModel):
    email: EmailStr
    channel: str = "auto"

class VerifyReq(BaseModel):
    email: EmailStr
    otp: str

@app.post("/api/auth/${routeSlug}/send")
async def send_otp(body: SendReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/send",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "purpose": "${p}", "channel": body.channel},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    return r.json()["data"]

@app.post("/api/auth/${routeSlug}/verify")
async def verify_otp(body: VerifyReq):
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.post(
            f"{OTP_BASE}/verify",
            headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
            json={"email": body.email, "otp": body.otp, "purpose": "${p}"},
        )
    if r.status_code >= 400:
        raise HTTPException(status_code=r.status_code, detail=r.json().get("message"))
    # ${afterVerifyComment}
    return r.json()["data"]`,

        flask: `# Python Flask — ${meta.title} (Managed OTP: Send + Verify)
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)
OTP_BASE = "${base}"
HEADERS = lambda: {"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]}

@app.post("/api/auth/${routeSlug}/send")
def send_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/send",
        headers=HEADERS(),
        json={"email": data["email"], "purpose": "${p}", "channel": data.get("channel", "auto")},
        timeout=15,
    )
    return jsonify(r.json()), r.status_code

@app.post("/api/auth/${routeSlug}/verify")
def verify_otp():
    data = request.get_json(force=True)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers=HEADERS(),
        json={"email": data["email"], "otp": str(data["otp"]), "purpose": "${p}"},
        timeout=15,
    )
    # ${afterVerifyComment}
    return jsonify(r.json()), r.status_code`,

        django: `# Python Django — ${meta.title} Views (Managed OTP)
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

OTP_BASE = "${base}"

@require_POST
def send_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        f"{OTP_BASE}/send",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={"email": body["email"], "purpose": "${p}", "channel": body.get("channel", "auto")},
        timeout=15,
    )
    return JsonResponse(r.json(), status=r.status_code)

@require_POST
def verify_otp(request):
    body = json.loads(request.body)
    r = requests.post(
        f"{OTP_BASE}/verify",
        headers={"x-api-key": os.environ["EMAIL_SENDER_OTP_KEY"]},
        json={"email": body["email"], "otp": str(body["otp"]), "purpose": "${p}"},
        timeout=15,
    )
    # ${afterVerifyComment}
    return JsonResponse(r.json(), status=r.status_code)`,

        php: `<?php
// PHP — ${meta.title} (Managed OTP: Send + Verify)
function callOtpApi(string $path, array $payload): array {
    $ch = curl_init("${base}" . $path);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . getenv("EMAIL_SENDER_OTP_KEY")
        ],
        CURLOPT_POSTFIELDS => json_encode($payload)
    ]);
    $raw = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return ["status" => $status, "body" => json_decode($raw, true)];
}

// 1) Send OTP
$sent = callOtpApi("/send", ["email" => $email, "purpose" => "${p}", "channel" => "auto"]);

// 2) Verify OTP (${afterVerifyComment})
$check = callOtpApi("/verify", ["email" => $email, "otp" => $code, "purpose" => "${p}"]);
$isVerified = !empty($check["body"]["data"]["verified"]);`,

        wordpress: `<?php
// WordPress — ${meta.title} (define EMAIL_SENDER_OTP_KEY in wp-config.php)
function es_wp_otp_request($path, $payload) {
    $res = wp_remote_post('${base}' . $path, [
        'timeout' => 15,
        'headers' => [
            'Content-Type' => 'application/json',
            'x-api-key'    => EMAIL_SENDER_OTP_KEY,
        ],
        'body' => wp_json_encode($payload),
    ]);
    return is_wp_error($res) ? ['success' => false] : json_decode(wp_remote_retrieve_body($res), true);
}

// Send:   es_wp_otp_request('/send', ['email' => $email, 'purpose' => '${p}', 'channel' => 'auto']);
// Verify: es_wp_otp_request('/verify', ['email' => $email, 'otp' => $otp, 'purpose' => '${p}']);`,

        go: `// Go (net/http) — ${meta.title} (Managed OTP: Send + Verify)
package otp

import (
	"bytes"
	"encoding/json"
	"net/http"
	"os"
	"time"
)

func callOTP(path string, payload map[string]any) (*http.Response, error) {
	b, _ := json.Marshal(payload)
	req, err := http.NewRequest("POST", "${base}"+path, bytes.NewReader(b))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", os.Getenv("EMAIL_SENDER_OTP_KEY"))
	return (&http.Client{Timeout: 15 * time.Second}).Do(req)
}

func SendFlowOTP(email string) (*http.Response, error) {
	return callOTP("/send", map[string]any{"email": email, "purpose": "${p}", "channel": "auto"})
}

func VerifyFlowOTP(email, code string) (*http.Response, error) {
	// ${afterVerifyComment}
	return callOTP("/verify", map[string]any{"email": email, "otp": code, "purpose": "${p}"})
}`,

        curl: `# ${meta.title} (Managed OTP) — Export key safely first:
# export EMAIL_SENDER_OTP_KEY="your_es_otp_key"

# 1) Send OTP
curl -X POST "${base}/send" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "purpose": "${p}",
    "channel": "auto"
  }'

# 2) Verify OTP (${afterVerifyComment})
curl -X POST "${base}/verify" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: $EMAIL_SENDER_OTP_KEY" \\
  -d '{
    "email": "user@example.com",
    "otp": "482910",
    "purpose": "${p}"
  }'`
    };
}
