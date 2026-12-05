import { BASE_URL } from "../services/api";
import { formatCss } from "./formatCode";

// Cloudinary তে আপলোড করা badge logo (ছবি যেন কখনো না ভাঙে)।
// ফর্মের হেডারে বড় করে দেখানো হয় (160px), তাই আগের 64px এর বদলে বড় সাইজ চাওয়া হয়েছে।
// বড় সাইজ না পেলে নিজে থেকে আগের ছোট লিংকে ফিরে যায় (onerror fallback)।
export const LOGO_URL =
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";
export const LOGO_FALLBACK =
    "https://res.cloudinary.com/khvkgpxq/image/upload/w_64,h_64,c_fit,f_auto,q_auto/v1791551108/badge-logo.png";

const DARK = `--es-bg:#0b1730;--es-bd:#1c3560;--es-tx:#e8f0ff;--es-mu:#93a9cf;--es-in:#071126;--es-inb:#2a4676;--es-ac:#3d94ff;--es-ac2:#22d0ff;--es-or:#ff8a2a;--es-or2:#ffb347;--es-ring:rgba(61,148,255,.3);--es-err:#ff7b7b;--es-sh:0 24px 60px rgba(0,0,0,.55);--es-link:#7ab8ff;`;

export const ES_CSS = `.es-form{--es-bg:#fff;--es-bd:#dde7f6;--es-tx:#0a1b33;--es-mu:#5f7396;--es-in:#f6f9ff;--es-inb:#c9d8ee;--es-ac:#1a6dff;--es-ac2:#19c3ff;--es-or:#ff6a00;--es-or2:#ffa11f;--es-ring:rgba(26,109,255,.2);--es-err:#d92d38;--es-sh:0 18px 50px rgba(20,70,170,.14);--es-link:#0b57c4}
@media (prefers-color-scheme:dark){.es-form:not([data-theme="light"]){${DARK}}}
.es-form[data-theme="dark"]{${DARK}}
.es-form,.es-form *{box-sizing:border-box}
.es-form{position:relative;max-width:480px;margin:0 auto;padding:30px 28px 20px;overflow:hidden;color:var(--es-tx);background:var(--es-bg);border:1px solid var(--es-bd);border-radius:24px;box-shadow:var(--es-sh);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transition:background .25s,border-color .25s;animation:es-in .75s cubic-bezier(.22,1,.36,1) both}
.es-form::before{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:linear-gradient(90deg,var(--es-ac),var(--es-ac2),var(--es-or2),var(--es-or),var(--es-ac));background-size:300% 100%;animation:es-bar 6s linear infinite}
.es-form::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(260px 200px at 100% 0,rgba(255,122,26,.13),transparent 70%),radial-gradient(280px 220px at 0 100%,rgba(26,109,255,.14),transparent 70%)}
.es-form>*{position:relative;z-index:1}
@supports (background:linear-gradient(in oklch,red,blue)){.es-form::before{background-image:linear-gradient(90deg in oklch,var(--es-ac),var(--es-ac2),var(--es-or2),var(--es-or),var(--es-ac))}}
@keyframes es-in{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
@keyframes es-bar{to{background-position:300% 0}}
@keyframes es-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes es-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-7px) rotate(2deg)}}
.es-head{text-align:center;margin:2px 0 22px;animation:es-up .6s .05s both}
.es-logo{display:block;width:104px;height:104px;margin:-4px auto 4px;object-fit:contain;filter:drop-shadow(0 12px 20px rgba(26,109,255,.38));animation:es-float 4.2s ease-in-out infinite}
.es-title{margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.2;background:linear-gradient(100deg,var(--es-ac),var(--es-ac2));-webkit-background-clip:text;background-clip:text;color:transparent}
.es-sub{margin:6px 0 0;font-size:14px;color:var(--es-mu)}
.es-field{margin-bottom:16px;animation:es-up .6s var(--d,.12s) both}
.es-field label{display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;font-size:13.5px;font-weight:700;transition:color .2s}
.es-field:focus-within label{color:var(--es-ac)}
.es-ctl{position:relative}
.es-ico{position:absolute;left:14px;top:15px;width:18px;height:18px;fill:none;stroke:var(--es-mu);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;pointer-events:none;transition:stroke .2s,transform .3s}
.es-field:focus-within .es-ico{stroke:var(--es-or);transform:scale(1.14)}
.es-field input,.es-field textarea{display:block;width:100%;padding:13px 14px 13px 42px;font:inherit;font-size:16px;color:var(--es-tx);background:var(--es-in);border:1.5px solid var(--es-inb);border-radius:14px;outline:none;transition:border-color .2s,box-shadow .25s,background .2s,transform .2s}
.es-field input::placeholder,.es-field textarea::placeholder{color:var(--es-mu);opacity:.65}
.es-field input:focus,.es-field textarea:focus{border-color:var(--es-ac);box-shadow:0 0 0 4px var(--es-ring);transform:translateY(-1px)}
.es-field textarea{min-height:128px;resize:vertical}
.es-count{font-size:11.5px;font-weight:500;color:var(--es-mu)}
.es-hint{display:none;margin-top:5px;font-size:12.5px;color:var(--es-err)}
.es-field.touched input:invalid,.es-field.touched textarea:invalid{border-color:var(--es-err)}
.es-field.touched input:invalid~.es-hint,.es-field.touched textarea:invalid~.es-hint{display:block}
.es-msg{display:none;margin:0 0 14px;padding:11px 14px;font-size:14px;color:var(--es-err);border:1px solid var(--es-err);border-radius:12px}
.es-msg.show{display:block;animation:es-up .3s both}
.es-btn{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:14px 18px;font:inherit;font-size:16px;font-weight:800;letter-spacing:.01em;color:#fff;background:linear-gradient(110deg,var(--es-ac),var(--es-ac2),var(--es-ac));background-size:220% 100%;border:0;border-radius:14px;cursor:pointer;box-shadow:0 10px 22px var(--es-ring);transition:transform .15s,box-shadow .25s,background-position .5s;animation:es-up .6s .35s both}
.es-btn::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:45%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.45),transparent);transform:skewX(-20deg);animation:es-shine 3.4s ease-in-out infinite 1s}
@keyframes es-shine{0%,55%{left:-70%}100%{left:140%}}
.es-btn:hover{transform:translateY(-2px);background-position:100% 0;box-shadow:0 14px 28px rgba(255,106,0,.32)}
.es-btn:active{transform:translateY(0)}
.es-btn svg{width:19px;height:19px;fill:#fff;transition:transform .35s}
.es-btn:hover svg{transform:translate(4px,-3px) rotate(-8deg)}
.es-btn:disabled{opacity:.85;cursor:progress;transform:none}
.es-form.is-busy .es-btn svg{animation:es-take .9s ease-in infinite}
@keyframes es-take{0%{transform:translate(0,0)}70%{transform:translate(26px,-18px);opacity:0}71%{transform:translate(-18px,12px);opacity:0}100%{transform:translate(0,0);opacity:1}}
.es-hp{position:absolute;left:-9999px;width:0;height:0;opacity:0}
.es-done{display:none;position:relative;text-align:center;padding:10px 0 6px;outline:none}
.es-form.is-sent .es-body{display:none}
.es-form.is-sent .es-done{display:block;animation:es-up .5s both}
.es-done svg.es-tick{width:84px;height:84px;margin-bottom:8px}
.es-done circle{fill:rgba(26,109,255,.08);stroke:var(--es-ac);stroke-width:2.5;stroke-dasharray:145;stroke-dashoffset:145;animation:es-draw .7s ease forwards}
.es-done path{fill:none;stroke:var(--es-or);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:es-draw .45s .55s ease forwards}
@keyframes es-draw{to{stroke-dashoffset:0}}
.es-sparks{position:absolute;left:50%;top:44px;width:0;height:0}
.es-sparks i{position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:var(--es-ac);opacity:0;animation:es-burst .95s .55s ease-out forwards}
.es-sparks i:nth-child(even){background:var(--es-or)}
@keyframes es-burst{0%{opacity:1;transform:rotate(var(--a)) translateY(-30px) scale(1)}100%{opacity:0;transform:rotate(var(--a)) translateY(-70px) scale(.3)}}
.es-done h3{margin:0 0 6px;font-size:23px;font-weight:800;background:linear-gradient(100deg,var(--es-ac),var(--es-ac2));-webkit-background-clip:text;background-clip:text;color:transparent}
.es-done p{margin:0 auto 18px;max-width:300px;font-size:15px;line-height:1.6;color:var(--es-mu)}
.es-again{padding:10px 18px;font:inherit;font-size:14px;font-weight:700;color:var(--es-tx);background:transparent;border:1.5px solid var(--es-inb);border-radius:12px;cursor:pointer;transition:.2s}
.es-again:hover{border-color:var(--es-ac);color:var(--es-ac);transform:translateY(-1px)}
.es-badge{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:18px;padding-top:14px;border-top:1px dashed var(--es-bd);font-size:12.5px;color:var(--es-mu);text-decoration:none}
.es-badge img{width:34px;height:34px;object-fit:contain;transition:transform .4s}
.es-badge:hover img{transform:rotate(-10deg) scale(1.12)}
.es-badge b{font-size:14px;font-weight:800;color:var(--es-ac)}
.es-badge b span{color:var(--es-or)}
@media (max-width:420px){.es-form{padding:26px 18px 18px;border-radius:20px}}
@media (prefers-reduced-motion:reduce){.es-form,.es-form *,.es-form::before{animation-duration:.001ms!important;transition-duration:.001ms!important}}`;

// The copy-paste script of the contact form. It is written in Prettier style
// (2 spaces, double quotes, semicolons, 80 columns) because this exact text is
// what the "Copy code" box shows and copies.
// It sends with fetch (no redirect). URLSearchParams = urlencoded body, which
// the backend's express.urlencoded() can read.
export const ES_JS = `(function () {
  var form = document.getElementById("es-form");
  var msg = form.querySelector(".es-msg");
  var btn = form.querySelector(".es-btn");
  var btnText = btn.querySelector(".es-btn-t");
  var label = btnText.textContent;
  var area = form.querySelector("textarea");
  var count = form.querySelector(".es-count");

  function uid() {
    try {
      return crypto.randomUUID();
    } catch (e) {}
    return (
      "es" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12)
    );
  }

  // Wake the server up (if sleeping) when the visitor opens or focuses the form
  var warmed = false;
  function warm() {
    if (warmed) return;
    warmed = true;
    try {
      fetch(form.action.replace(/send$/, "ping"), {
        mode: "no-cors",
        cache: "no-store",
      }).catch(function () {});
    } catch (e) {}
  }
  form.addEventListener("focusin", warm);
  form.addEventListener("pointerdown", warm);

  function updateCount() {
    if (area && count) {
      var max = area.maxLength > 0 ? area.maxLength : 1000;
      count.textContent = area.value.length + " / " + max;
    }
  }
  if (area) {
    area.addEventListener("input", updateCount);
    updateCount();
  }

  function touch(el) {
    var field = el.closest(".es-field");
    if (field) field.classList.add("touched");
  }
  form.querySelectorAll("input,textarea").forEach(function (el) {
    el.addEventListener("blur", function () {
      touch(el);
    });
  });
  form.addEventListener(
    "invalid",
    function (e) {
      touch(e.target);
    },
    true
  );

  function showSent() {
    form.reset();
    updateCount();
    form.querySelectorAll(".touched").forEach(function (field) {
      field.classList.remove("touched");
    });
    form.classList.add("is-sent");
    var done = form.querySelector(".es-done");
    if (done) done.focus();
  }

  function showError(text) {
    msg.textContent = text || "Something went wrong. Please try again.";
    msg.classList.add("show");
  }

  function idle() {
    form.classList.remove("is-busy");
    btn.disabled = false;
    btnText.textContent = label;
  }

  async function sendOnce(params) {
    try {
      var res = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: params,
      });
      var payload = null;
      try {
        payload = await res.json();
      } catch (err) {}
      return { ok: res.ok, status: res.status, message: payload && payload.message };
    } catch (err) {
      return { ok: false, status: 0, message: "" };
    }
  }

  // Wait naturally for the real server response (never fake success early).
  // Automatically retries once on transient network or 5xx errors with the same submissionId.
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    msg.classList.remove("show");
    form.classList.add("is-busy");
    btn.disabled = true;
    btnText.textContent = "Sending...";

    var data = new FormData(form);
    data.set("submissionId", uid());
    data.set("pageUrl", window.location.href);
    var params = new URLSearchParams(data);

    try {
      var r = await sendOnce(params);
      if (!r.ok && (r.status === 0 || r.status >= 500)) {
        btnText.textContent = "Retrying...";
        await new Promise(function (resolve) {
          setTimeout(resolve, 2000);
        });
        r = await sendOnce(params);
      }

      if (r.ok) {
        showSent();
      } else if (r.status === 0) {
        showError("Network error. Please check your internet connection and try again.");
      } else if (r.status === 429) {
        showError(
          r.message || "Too many messages. Please try again in a little while."
        );
      } else if (r.status === 401 || r.status === 403) {
        showError(
          r.message || "Invalid or inactive API key. Please check your form setup."
        );
      } else {
        showError(
          r.message || "Could not send message (HTTP " + r.status + "). Please try again."
        );
      }
    } finally {
      idle();
    }
  });

  var again = form.querySelector(".es-again");
  if (again) {
    again.addEventListener("click", function () {
      form.classList.remove("is-sent");
    });
  }
})();`;

// Preview তে আসল request যায় না — শুধু সফল হওয়ার অ্যানিমেশন দেখায়
const PREVIEW_JS = `(function(){var f=document.getElementById("es-form");var a=f.querySelector("textarea"),c=f.querySelector(".es-count");function u(){if(a&&c)c.textContent=a.value.length+" / "+(a.maxLength>0?a.maxLength:1000)}if(a){a.addEventListener("input",u);u()}f.addEventListener("submit",function(e){e.preventDefault();f.classList.add("is-sent");f.querySelector(".es-done").focus()});f.querySelectorAll("input,textarea").forEach(function(el){el.addEventListener("blur",function(){var p=el.closest(".es-field");if(p)p.classList.add("touched")})});f.querySelector(".es-again").addEventListener("click",function(){f.classList.remove("is-sent")})})();`;

/* ------------------------------------------------------------------ */
/* Prettier-style HTML helpers                                         */
/* ------------------------------------------------------------------ */

const WIDTH = 80;

// Prints one tag the way Prettier does: on a single line when it fits in
// 80 columns, otherwise one attribute per line with the closing bracket
// on its own line.
const tag = (pad, name, attrs, selfClose = false) => {
    const one = `${pad}<${name} ${attrs.join(" ")}${selfClose ? " />" : ">"}`;
    if (one.length <= WIDTH) return one;
    const lines = attrs.map(a => `${pad}  ${a}`).join("\n");
    return `${pad}<${name}\n${lines}\n${pad}${selfClose ? "/>" : ">"}`;
};

// Cloudinary logo; if it fails to load, switch once to the small fallback,
// and if that fails too, hide the image so no broken icon is ever shown.
const ON_ERROR =
    "if(this.dataset.f){this.style.display='none'}else{this.dataset.f=1;this.src=this.dataset.fb}";

const logoImg = (pad, logo, attrs) =>
    tag(
        pad,
        "img",
        [
            ...attrs.before,
            `src="${logo}"`,
            `data-fb="${LOGO_FALLBACK}"`,
            ...attrs.after,
            `onerror="${ON_ERROR}"`
        ],
        true
    );

const ICON = {
    user: [
        `<svg class="es-ico" viewBox="0 0 24 24" aria-hidden="true">`,
        `  <circle cx="12" cy="8" r="4" />`,
        `  <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />`,
        `</svg>`
    ],
    mail: [
        `<svg class="es-ico" viewBox="0 0 24 24" aria-hidden="true">`,
        `  <rect x="3" y="5" width="18" height="14" rx="3" />`,
        `  <path d="m4 7 8 6 8-6" />`,
        `</svg>`
    ],
    tag: [
        `<svg class="es-ico" viewBox="0 0 24 24" aria-hidden="true">`,
        `  <path d="M3 12V4h8l10 10-8 8L3 12z" />`,
        `  <circle cx="7.5" cy="8.5" r="1.2" />`,
        `</svg>`
    ],
    chat: [
        `<svg class="es-ico" viewBox="0 0 24 24" aria-hidden="true">`,
        `  <path d="M4 5h16v11H9l-5 4V5z" />`,
        `</svg>`
    ]
};

const icon = (name, pad) => ICON[name].map(l => pad + l).join("\n");

const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315];

export const buildForm = ({ key, action, theme, logo, home }) => `${tag(
    "",
    "form",
    [
        `class="es-form"`,
        `id="es-form"`,
        `data-theme="${theme}"`,
        `action="${action}"`,
        `method="POST"`
    ]
)}
  <div class="es-head">
${logoImg("    ", logo, {
    before: [`class="es-logo"`],
    after: [`alt="Email Sender"`, `width="104"`, `height="104"`]
})}
    <h2 class="es-title">Get in touch</h2>
    <p class="es-sub">Send us a message and we will reply soon.</p>
  </div>

  <div class="es-body">
${tag("    ", "input", [`type="hidden"`, `name="access_key"`, `value="${key}"`], true)}
${tag(
    "    ",
    "input",
    [
        `type="text"`,
        `name="botcheck"`,
        `class="es-hp"`,
        `tabindex="-1"`,
        `autocomplete="off"`,
        `aria-hidden="true"`
    ],
    true
)}

    <div class="es-field" style="--d: 0.15s">
      <label for="es-name">Name</label>
      <div class="es-ctl">
${icon("user", "        ")}
${tag(
    "        ",
    "input",
    [
        `id="es-name"`,
        `type="text"`,
        `name="name"`,
        `placeholder="John Doe"`,
        `autocomplete="name"`,
        `required`
    ],
    true
)}
        <small class="es-hint">Please enter your name</small>
      </div>
    </div>

    <div class="es-field" style="--d: 0.22s">
      <label for="es-email">Email</label>
      <div class="es-ctl">
${icon("mail", "        ")}
${tag(
    "        ",
    "input",
    [
        `id="es-email"`,
        `type="email"`,
        `name="email"`,
        `placeholder="john@example.com"`,
        `autocomplete="email"`,
        `required`
    ],
    true
)}
        <small class="es-hint">Enter a valid email address</small>
      </div>
    </div>

    <div class="es-field" style="--d: 0.29s">
      <label for="es-subject">Subject</label>
      <div class="es-ctl">
${icon("tag", "        ")}
${tag(
    "        ",
    "input",
    [
        `id="es-subject"`,
        `type="text"`,
        `name="subject"`,
        `placeholder="How can we help?"`,
        `required`
    ],
    true
)}
        <small class="es-hint">Add a short subject</small>
      </div>
    </div>

    <div class="es-field" style="--d: 0.36s">
      <label for="es-text">
        Message
        <span class="es-count">0 / 1000</span>
      </label>
      <div class="es-ctl ta">
${icon("chat", "        ")}
${tag("        ", "textarea", [
    `id="es-text"`,
    `name="message"`,
    `rows="5"`,
    `maxlength="1000"`,
    `placeholder="Write your message..."`,
    `required`
])}</textarea>
        <small class="es-hint">Write a few words</small>
      </div>
    </div>

    <p class="es-msg" role="alert"></p>
    <button type="submit" class="es-btn">
      <span class="es-btn-t">Send message</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11.5 21 4l-7.5 17-2.4-7.1L3 11.5z" />
      </svg>
    </button>
  </div>

  <div class="es-done" role="status" aria-live="polite" tabindex="-1">
    <div class="es-sparks" aria-hidden="true">
${SPARKS.map(a => `      <i style="--a: ${a}deg"></i>`).join("\n")}
    </div>
    <svg class="es-tick" viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="23" />
      <path d="M15 27l8 8 14-16" />
    </svg>
    <h3>Message sent!</h3>
    <p>Thank you for reaching out. We will get back to you soon.</p>
    <button type="button" class="es-again">Send another message</button>
  </div>

${tag("  ", "a", [
    `class="es-badge"`,
    `href="${home}"`,
    `target="_blank"`,
    `rel="noopener"`
])}
    Powered by
${logoImg("    ", logo, { before: [], after: [`alt=""`] })}
    <b>Email <span>Sender</span></b>
  </a>
</form>`;

// Always a full (absolute) URL, because the form is pasted on other sites
// VITE_MAIL_URL (যেমন https://my-receiver.vercel.app/api/v1) দিলে ফর্মের snippet গুলো Render এর বদলে Vercel এ পাঠাবে
export const endpoint = () =>
    new URL(
        `${(import.meta.env.VITE_MAIL_URL || BASE_URL).replace(/\/$/, "")}/mail/send`,
        window.location.origin
    ).href;

// Dashboard tabs: the most popular languages / frameworks for building sites
export const SNIPPET_CATALOG = [
    // ==================== FRONTEND / APP FORMS (UI) ====================
    { id: "styled", label: "HTML Form", category: "frontend", group: "HTML & CSS", file: "contact.html", mime: "text/html", badge: "Recommended", desc: "Styled HTML5 card with icons & real error handling" },
    { id: "tailwind", label: "Tailwind HTML", category: "frontend", group: "HTML & CSS", file: "contact-tailwind.html", mime: "text/html", desc: "Utility-first Tailwind CSS contact form" },
    { id: "plain", label: "Plain HTML", category: "frontend", group: "HTML & CSS", file: "contact-plain.html", mime: "text/html", desc: "Minimal zero-JS HTML form POST" },
    { id: "js", label: "JavaScript", category: "frontend", group: "HTML & CSS", file: "contact-js.html", mime: "text/html", desc: "Styled HTML + Vanilla JS fetch with real response" },

    { id: "react", label: "React", category: "frontend", group: "JS Frameworks", file: "ContactForm.jsx", mime: "text/javascript", desc: "Styled React component with loading & error states" },
    { id: "next", label: "Next.js", category: "frontend", group: "JS Frameworks", file: "ContactForm.jsx", mime: "text/javascript", desc: "Next.js App Router client form component" },
    { id: "next-actions", label: "Next.js Server Actions", category: "frontend", group: "JS Frameworks", file: "ContactActionPage.jsx", mime: "text/javascript", badge: "Full-stack", desc: "Styled form + 'use server' action (key stays hidden)" },
    { id: "vue", label: "Vue.js", category: "frontend", group: "JS Frameworks", file: "ContactForm.vue", mime: "text/plain", desc: "Vue 3 <script setup> styled contact form" },
    { id: "svelte", label: "Svelte", category: "frontend", group: "JS Frameworks", file: "ContactForm.svelte", mime: "text/plain", desc: "Svelte styled contact form component" },
    { id: "angular", label: "Angular", category: "frontend", group: "JS Frameworks", file: "contact-form.component.ts", mime: "text/typescript", desc: "Angular standalone component with styled form" },
    { id: "astro", label: "Astro", category: "frontend", group: "JS Frameworks", file: "contact.astro", mime: "text/plain", desc: "Astro page/component with styled form" },

    { id: "react-native", label: "React Native", category: "frontend", group: "Mobile Apps", file: "ContactForm.native.jsx", mime: "text/javascript", desc: "Styled mobile form for iOS & Android" },
    { id: "dart", label: "Dart / Flutter", category: "frontend", group: "Mobile Apps", file: "contact_form.dart", mime: "text/plain", desc: "Styled Material 3 Flutter contact screen" },

    { id: "wordpress", label: "WordPress", category: "frontend", group: "CMS & Full-Stack", file: "email-sender-form.php", mime: "application/x-httpd-php", badge: "Full-stack", desc: "Drop-in [email_sender_form] shortcode plugin" },
    { id: "php-form", label: "PHP (HTML + Form)", category: "frontend", group: "CMS & Full-Stack", file: "contact.php", mime: "application/x-httpd-php", badge: "Full-stack", desc: "Styled PHP contact page with server-side cURL" },
    { id: "django-jinja", label: "Django (Jinja HTML + View)", category: "frontend", group: "CMS & Full-Stack", file: "django_contact.py", mime: "text/x-python", badge: "Full-stack", desc: "Django view + styled HTML template" },
    { id: "flask-jinja", label: "Flask (Jinja HTML + Route)", category: "frontend", group: "CMS & Full-Stack", file: "flask_contact.py", mime: "text/x-python", badge: "Full-stack", desc: "Flask app + styled Jinja2 HTML form" },

    // ==================== BACKEND / SERVER API ====================
    { id: "node", label: "Node.js", category: "backend", group: "JavaScript / TS", file: "sendMail.mjs", mime: "text/javascript", desc: "Node 18+ native fetch POST" },
    { id: "bun", label: "Bun", category: "backend", group: "JavaScript / TS", file: "sendMail.ts", mime: "text/typescript", desc: "Ultra-fast Bun server-side fetch" },

    { id: "flask", label: "Python (Flask)", category: "backend", group: "Python", file: "send_flask.py", mime: "text/x-python", desc: "Flask POST route forwarding to Email Sender" },
    { id: "django", label: "Python (Django)", category: "backend", group: "Python", file: "send_django.py", mime: "text/x-python", desc: "Django view endpoint with requests" },
    { id: "fastapi", label: "Python (FastAPI)", category: "backend", group: "Python", file: "send_fastapi.py", mime: "text/x-python", desc: "Async FastAPI endpoint using httpx" },

    { id: "php", label: "PHP (cURL)", category: "backend", group: "Systems & Enterprise", file: "send_mail.php", mime: "application/x-httpd-php", desc: "Server-side PHP cURL POST" },
    { id: "go", label: "Go", category: "backend", group: "Systems & Enterprise", file: "send_mail.go", mime: "text/plain", desc: "Go net/http JSON client" },
    { id: "rust", label: "Rust", category: "backend", group: "Systems & Enterprise", file: "send_mail.rs", mime: "text/plain", desc: "Async Rust reqwest + serde_json" },
    { id: "java", label: "Java", category: "backend", group: "Systems & Enterprise", file: "SendMail.java", mime: "text/plain", desc: "Java 11+ HttpClient POST" },
    { id: "kotlin", label: "Kotlin (Ktor)", category: "backend", group: "Systems & Enterprise", file: "SendMail.kt", mime: "text/plain", desc: "Kotlin Ktor async HTTP client" },
    { id: "csharp", label: "C# (.NET)", category: "backend", group: "Systems & Enterprise", file: "SendMail.cs", mime: "text/plain", desc: ".NET HttpClient PostAsJsonAsync" },
    { id: "ruby", label: "Ruby", category: "backend", group: "Systems & Enterprise", file: "send_mail.rb", mime: "text/plain", desc: "Ruby Net::HTTP JSON POST" },
    { id: "elixir", label: "Elixir", category: "backend", group: "Systems & Enterprise", file: "send_mail.exs", mime: "text/plain", desc: "Elixir Req HTTP POST" },
    { id: "curl", label: "cURL", category: "backend", group: "CLI & Testing", file: "send-mail.sh", mime: "text/x-shellscript", desc: "Terminal shell test command" }
];

export const SNIPPET_TABS = SNIPPET_CATALOG;
export const getSnippetMeta = id =>
    SNIPPET_CATALOG.find(item => item.id === id) || SNIPPET_CATALOG[0];

const pageWrap = (title, body, extraHead = "") => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>${extraHead}
</head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f7ff;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;">
${body}
</body>
</html>`;

// The stylesheet is stored minified (it is also used by the live preview).
// For the copy box we expand it once, the way Prettier would print it.
let prettyCss = "";
const getPrettyCss = () => {
    if (!prettyCss) prettyCss = formatCss(ES_CSS);
    return prettyCss;
};

// Everything inside <style> / <script> is indented one level, like Prettier
const indent = (text, n) =>
    text
        .split("\n")
        .map(l => (l ? " ".repeat(n) + l : l))
        .join("\n");

// ---------------------------------------------------------------------
// Full HTML5 page (boilerplate). The pasted file works on its own: save it
// as contact.html, open it, done. The page background follows the form
// colours (Auto = light/dark by the visitor's device).
// ---------------------------------------------------------------------
const pageBg = theme => {
    if (theme === "dark") return `background: #07121f;`;
    if (theme === "light") return `background: #eef4ff;`;
    return `background: #eef4ff;`;
};

const pageBase = theme => {
    const auto =
        theme === "auto"
            ? `\n\n@media (prefers-color-scheme: dark) {\n  body {\n    background: #07121f;\n  }\n}`
            : "";
    return `* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  ${pageBg(theme)}
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}

.es-form {
  width: 100%;
}${auto}`;
};

const wrapPage = ({ title, head, body }) => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="light dark" />
    <title>${title}</title>
${head}
  </head>
  <body>
${body}
  </body>
</html>
`;

function styledSnippet(key, theme = "auto", mode = "page") {
    const url = endpoint();
    const full = mode === "page";
    const tab = "styled";
    if (tab === "styled") {
        const form = buildForm({
            key,
            action: url,
            theme,
            logo: LOGO_URL,
            home: window.location.origin
        });
        if (full) {
            return wrapPage({
                title: "Contact us",
                head: `    <style>\n${indent(pageBase(theme), 6)}\n\n${indent(getPrettyCss(), 6)}\n    </style>`,
                body: `${indent(form, 4)}\n\n    <script>\n${indent(ES_JS, 6)}\n    </script>`
            });
        }
        return `<!-- Email Sender contact form -->
<style>
${indent(getPrettyCss(), 2)}
</style>

${form}

<script>
${indent(ES_JS, 2)}
</script>`;
    }
    if (tab === "plain") {
        const plain = `${tag("", "form", [`action="${url}"`, `method="POST"`])}
${tag("  ", "input", [`type="hidden"`, `name="access_key"`, `value="${key}"`], true)}
${tag("  ", "input", [`type="hidden"`, `name="redirect"`, `value="https://your-site.com/thank-you"`], true)}
  <input type="hidden" name="pageUrl" id="es-page-url" />
  <input
    type="text"
    name="botcheck"
    style="position: absolute; left: -9999px; opacity: 0"
    tabindex="-1"
    autocomplete="off"
    aria-hidden="true"
  />

  <label>Name <input type="text" name="name" required /></label>
  <label>Email <input type="email" name="email" required /></label>
  <label>Subject <input type="text" name="subject" required /></label>
  <label>Message <textarea name="message" rows="5" required></textarea></label>

  <button type="submit">Send message</button>
</form>`;
        const pageScript = `document.getElementById("es-page-url").value = window.location.href;`;
        if (full) {
            return wrapPage({
                title: "Contact us",
                head: "",
                body: `${indent(plain, 4)}\n\n    <!-- saves the full link of this page (with port) together with the message -->\n    <script>\n      ${pageScript}\n    </script>`
            }).replace("\n\n  </head>", "\n  </head>");
        }
        return `<!-- Email Sender contact form (unstyled: add your own CSS) -->
${plain}

<!-- saves the full link of this page (with port) together with the message -->
<script>
  ${pageScript}
</script>`;
    }
}

function plainSnippet(key, mode = "page") {
    const url = endpoint();
    const full = mode === "page";
    const tab = "plain";
    const theme = "auto";
    if (tab === "styled") {
        const form = buildForm({
            key,
            action: url,
            theme,
            logo: LOGO_URL,
            home: window.location.origin
        });
        if (full) {
            return wrapPage({
                title: "Contact us",
                head: `    <style>\n${indent(pageBase(theme), 6)}\n\n${indent(getPrettyCss(), 6)}\n    </style>`,
                body: `${indent(form, 4)}\n\n    <script>\n${indent(ES_JS, 6)}\n    </script>`
            });
        }
        return `<!-- Email Sender contact form -->
<style>
${indent(getPrettyCss(), 2)}
</style>

${form}

<script>
${indent(ES_JS, 2)}
</script>`;
    }
    if (tab === "plain") {
        const plain = `${tag("", "form", [`action="${url}"`, `method="POST"`])}
${tag("  ", "input", [`type="hidden"`, `name="access_key"`, `value="${key}"`], true)}
${tag("  ", "input", [`type="hidden"`, `name="redirect"`, `value="https://your-site.com/thank-you"`], true)}
  <input type="hidden" name="pageUrl" id="es-page-url" />
  <input
    type="text"
    name="botcheck"
    style="position: absolute; left: -9999px; opacity: 0"
    tabindex="-1"
    autocomplete="off"
    aria-hidden="true"
  />

  <label>Name <input type="text" name="name" required /></label>
  <label>Email <input type="email" name="email" required /></label>
  <label>Subject <input type="text" name="subject" required /></label>
  <label>Message <textarea name="message" rows="5" required></textarea></label>

  <button type="submit">Send message</button>
</form>`;
        const pageScript = `document.getElementById("es-page-url").value = window.location.href;`;
        if (full) {
            return wrapPage({
                title: "Contact us",
                head: "",
                body: `${indent(plain, 4)}\n\n    <!-- saves the full link of this page (with port) together with the message -->\n    <script>\n      ${pageScript}\n    </script>`
            }).replace("\n\n  </head>", "\n  </head>");
        }
        return `<!-- Email Sender contact form (unstyled: add your own CSS) -->
${plain}

<!-- saves the full link of this page (with port) together with the message -->
<script>
  ${pageScript}
</script>`;
    }
}

export function buildSnippet(tab, key, theme = "auto", mode = "page") {
    const url = endpoint();
    const isPage = mode === "page";
    const themeAttr = theme === "auto" ? "" : ` data-theme="${theme}"`;

    // 1. HTML Form (styled)
    if (tab === "styled") return styledSnippet(key, theme, mode);

    // 2. Plain HTML
    if (tab === "plain") return plainSnippet(key, mode);

    // 3. Tailwind HTML
    if (tab === "tailwind") {
        const darkCls = theme === "dark" ? "bg-slate-900 border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-900";
        const inCls = theme === "dark"
            ? "bg-slate-950 border-slate-700 text-white placeholder-slate-400"
            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400";
        const formBlock = `<form id="es-tw-form" class="relative w-full max-w-md mx-auto overflow-hidden rounded-3xl border p-7 shadow-xl ${darkCls}">
  <div class="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-orange-500"></div>
  <div class="text-center mb-6">
    <img src="${LOGO_URL}" alt="Email Sender" class="w-20 h-20 mx-auto mb-2 object-contain" />
    <h2 class="text-2xl font-extrabold bg-gradient-to-r from-blue-600 to-sky-400 bg-clip-text text-transparent">Send us a message</h2>
    <p class="text-sm opacity-70 mt-1">We usually reply within a day.</p>
  </div>
  <div id="es-tw-err" class="hidden mb-4 rounded-xl border border-red-400 bg-red-500/10 px-4 py-3 text-sm text-red-500"></div>
  <div id="es-tw-ok" class="hidden mb-4 rounded-xl border border-emerald-400 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600 font-semibold">Message sent! Thank you for reaching out.</div>
  <div class="space-y-4">
    <div>
      <label class="block text-xs font-bold mb-1.5">Your name</label>
      <input name="name" required placeholder="John Doe" class="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${inCls}" />
    </div>
    <div>
      <label class="block text-xs font-bold mb-1.5">Email address</label>
      <input name="email" type="email" required placeholder="john@example.com" class="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${inCls}" />
    </div>
    <div>
      <label class="block text-xs font-bold mb-1.5">Subject</label>
      <input name="subject" required placeholder="What is this about?" class="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${inCls}" />
    </div>
    <div>
      <label class="block text-xs font-bold mb-1.5">Message</label>
      <textarea name="message" rows="4" required placeholder="Write your message here..." class="w-full rounded-xl border px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 ${inCls}"></textarea>
    </div>
    <button id="es-tw-btn" type="submit" class="w-full rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-lg hover:opacity-95 disabled:opacity-60">Send message</button>
  </div>
</form>
<script>
document.getElementById("es-tw-form").addEventListener("submit", async function (e) {
  e.preventDefault();
  var form = e.currentTarget, btn = document.getElementById("es-tw-btn");
  var errBox = document.getElementById("es-tw-err"), okBox = document.getElementById("es-tw-ok");
  errBox.classList.add("hidden"); okBox.classList.add("hidden");
  btn.disabled = true; btn.textContent = "Sending...";
  try {
    var payload = Object.fromEntries(new FormData(form));
    var res = await fetch("${url}", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
      body: JSON.stringify(payload)
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.message || "Request failed (" + res.status + ")");
    form.reset();
    okBox.classList.remove("hidden");
  } catch (err) {
    errBox.textContent = err.message || "Network error. Please try again.";
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false; btn.textContent = "Send message";
  }
});
</script>`;
        if (!isPage) return formBlock;
        return pageWrap("Contact Us", formBlock, `\n  <script src="https://cdn.tailwindcss.com"></script>`);
    }

    // 4. JavaScript (Vanilla styled form + real fetch)
    if (tab === "js") {
        if (isPage) return styledSnippet(key, theme, "page");
        return `// Vanilla JavaScript — waits naturally for the real server response
async function sendContactForm(formEl) {
  const payload = Object.fromEntries(new FormData(formEl));
  const res = await fetch("${url}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": "${key}"
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || \`Failed to send (HTTP \${res.status})\`);
  }
  return data;
}`;
    }

    // 5. React & 6. Next.js (Client)
    if (tab === "react" || tab === "next") {
        const useClient = tab === "next" ? `"use client";\n\n` : "";
        const cssTag = isPage ? `\n      <style>{\`${ES_CSS.replace(/`/g, "\\`")}\`}</style>` : "";
        return `${useClient}import { useState } from "react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("${url}", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": "${key}"
        },
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || \`Failed to send (HTTP \${res.status})\`);
      setStatus("sent");
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setStatus("error");
      setError(err.message || "Network error. Please try again.");
    }
  }

  return (
    <div style={${isPage ? `{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }` : `{}`}}>${cssTag}
      <form className={\`es-form \${status === "sent" ? "is-sent" : ""}\`}${themeAttr} onSubmit={handleSubmit}>
        <div className="es-head">
          <img className="es-logo" src="${LOGO_URL}" alt="Email Sender" />
          <h2 className="es-title">Send us a message</h2>
          <p className="es-sub">We usually reply within a day.</p>
        </div>

        <div className="es-body">
          {error && <div className="es-msg show" role="alert">{error}</div>}
          <div className="es-field">
            <label>Your name</label>
            <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="John Doe" style={{ paddingLeft: 14 }} />
          </div>
          <div className="es-field">
            <label>Email address</label>
            <input type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="john@example.com" style={{ paddingLeft: 14 }} />
          </div>
          <div className="es-field">
            <label>Subject</label>
            <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="What is this about?" style={{ paddingLeft: 14 }} />
          </div>
          <div className="es-field">
            <label>Message</label>
            <textarea required value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Write your message..." style={{ paddingLeft: 14 }} />
          </div>
          <button className="es-btn" type="submit" disabled={status === "sending"}>
            {status === "sending" ? "Sending..." : "Send message"}
          </button>
        </div>

        <div className="es-done">
          <h3>Message sent</h3>
          <p>Thanks for reaching out. We will get back to you soon.</p>
          <button type="button" className="es-again" onClick={() => setStatus("idle")}>Send another</button>
        </div>
      </form>
    </div>
  );
}`;
    }

    // 7. Next.js Server Actions (Full-stack)
    if (tab === "next-actions") {
        const cssNote = isPage ? `\n      <style>{\`${ES_CSS.replace(/`/g, "\\`")}\`}</style>` : "";
        return `// app/contact/actions.js
"use server";

export async function sendContactAction(_prevState, formData) {
  try {
    const res = await fetch("${url}", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.EMAIL_SENDER_KEY || "${key}"
      },
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        subject: formData.get("subject"),
        message: formData.get("message")
      }),
      cache: "no-store"
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.message || \`Failed (HTTP \${res.status})\` };
    return { ok: true, error: "" };
  } catch {
    return { ok: false, error: "Could not reach Email Sender. Please try again." };
  }
}

// app/contact/page.jsx
"use client";
import { useActionState } from "react";
import { sendContactAction } from "./actions";

export default function ContactPage() {
  const [state, action, pending] = useActionState(sendContactAction, { ok: false, error: "" });
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>${cssNote}
      <form action={action} className={\`es-form \${state.ok ? "is-sent" : ""}\`}${themeAttr}>
        <div className="es-head">
          <img className="es-logo" src="${LOGO_URL}" alt="Email Sender" />
          <h2 className="es-title">Send us a message</h2>
          <p className="es-sub">Delivered securely via Next.js Server Actions.</p>
        </div>
        <div className="es-body">
          {state.error && <div className="es-msg show" role="alert">{state.error}</div>}
          <div className="es-field"><label>Your name</label><input name="name" required placeholder="John Doe" style={{ paddingLeft: 14 }} /></div>
          <div className="es-field"><label>Email</label><input name="email" type="email" required placeholder="john@example.com" style={{ paddingLeft: 14 }} /></div>
          <div className="es-field"><label>Subject</label><input name="subject" required placeholder="Subject" style={{ paddingLeft: 14 }} /></div>
          <div className="es-field"><label>Message</label><textarea name="message" required placeholder="Write your message..." style={{ paddingLeft: 14 }} /></div>
          <button className="es-btn" type="submit" disabled={pending}>{pending ? "Sending..." : "Send message"}</button>
        </div>
        <div className="es-done"><h3>Message sent</h3><p>Thank you! We received your message.</p></div>
      </form>
    </main>
  );
}`;
    }

    // 8. Vue.js
    if (tab === "vue") {
        const styleBlock = isPage ? `\n\n<style>\n${ES_CSS}\n</style>` : "";
        return `<script setup>
import { reactive, ref } from "vue";

const form = reactive({ name: "", email: "", subject: "", message: "" });
const status = ref("idle");
const error = ref("");

async function onSubmit() {
  status.value = "sending";
  error.value = "";
  try {
    const res = await fetch("${url}", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
      body: JSON.stringify(form)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
    status.value = "sent";
    Object.assign(form, { name: "", email: "", subject: "", message: "" });
  } catch (err) {
    status.value = "error";
    error.value = err.message || "Network error. Please try again.";
  }
}
</script>

<template>
  <form :class="['es-form', { 'is-sent': status === 'sent' }]"${themeAttr} @submit.prevent="onSubmit">
    <div class="es-head">
      <img class="es-logo" src="${LOGO_URL}" alt="Email Sender" />
      <h2 class="es-title">Send us a message</h2>
      <p class="es-sub">We usually reply within a day.</p>
    </div>
    <div class="es-body">
      <div v-if="error" class="es-msg show" role="alert">{{ error }}</div>
      <div class="es-field"><label>Your name</label><input v-model="form.name" required placeholder="John Doe" style="padding-left:14px" /></div>
      <div class="es-field"><label>Email</label><input v-model="form.email" type="email" required placeholder="john@example.com" style="padding-left:14px" /></div>
      <div class="es-field"><label>Subject</label><input v-model="form.subject" required placeholder="What is this about?" style="padding-left:14px" /></div>
      <div class="es-field"><label>Message</label><textarea v-model="form.message" required placeholder="Write your message..." style="padding-left:14px"></textarea></div>
      <button class="es-btn" type="submit" :disabled="status === 'sending'">{{ status === "sending" ? "Sending..." : "Send message" }}</button>
    </div>
    <div class="es-done">
      <h3>Message sent</h3>
      <p>Thanks for reaching out. We will reply soon.</p>
      <button type="button" class="es-again" @click="status = 'idle'">Send another</button>
    </div>
  </form>
</template>${styleBlock}`;
    }

    // 9. Svelte
    if (tab === "svelte") {
        const styleBlock = isPage ? `\n\n<style>\n${ES_CSS}\n</style>` : "";
        return `<script>
  let name = "", email = "", subject = "", message = "";
  let status = "idle", error = "";

  async function handleSubmit() {
    status = "sending";
    error = "";
    try {
      const res = await fetch("${url}", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
        body: JSON.stringify({ name, email, subject, message })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
      status = "sent";
      name = email = subject = message = "";
    } catch (err) {
      status = "error";
      error = err.message || "Network error. Please try again.";
    }
  }
</script>

<form class="es-form" class:is-sent={status === "sent"}${themeAttr} on:submit|preventDefault={handleSubmit}>
  <div class="es-head">
    <img class="es-logo" src="${LOGO_URL}" alt="Email Sender" />
    <h2 class="es-title">Send us a message</h2>
    <p class="es-sub">We usually reply within a day.</p>
  </div>
  <div class="es-body">
    {#if error}<div class="es-msg show" role="alert">{error}</div>{/if}
    <div class="es-field"><label>Your name</label><input bind:value={name} required placeholder="John Doe" style="padding-left:14px" /></div>
    <div class="es-field"><label>Email</label><input type="email" bind:value={email} required placeholder="john@example.com" style="padding-left:14px" /></div>
    <div class="es-field"><label>Subject</label><input bind:value={subject} required placeholder="Subject" style="padding-left:14px" /></div>
    <div class="es-field"><label>Message</label><textarea bind:value={message} required placeholder="Write your message..." style="padding-left:14px"></textarea></div>
    <button class="es-btn" type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending..." : "Send message"}</button>
  </div>
  <div class="es-done">
    <h3>Message sent</h3>
    <p>Thanks for reaching out. We will reply soon.</p>
    <button type="button" class="es-again" on:click={() => (status = "idle")}>Send another</button>
  </div>
</form>${styleBlock}`;
    }

    // 10. Angular
    if (tab === "angular") {
        const cssEntry = isPage ? `  styles: [\`${ES_CSS.replace(/`/g, "\\`")}\`],\n` : "";
        return `import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";

@Component({
  selector: "app-contact-form",
  standalone: true,
  imports: [CommonModule, FormsModule],
${cssEntry}  template: \`
    <form class="es-form" [class.is-sent]="sent"${themeAttr} (ngSubmit)="submit()">
      <div class="es-head">
        <img class="es-logo" src="${LOGO_URL}" alt="Email Sender" />
        <h2 class="es-title">Send us a message</h2>
        <p class="es-sub">We usually reply within a day.</p>
      </div>
      <div class="es-body">
        <div *ngIf="error" class="es-msg show" role="alert">{{ error }}</div>
        <div class="es-field"><label>Your name</label><input name="name" [(ngModel)]="form.name" required style="padding-left:14px" /></div>
        <div class="es-field"><label>Email</label><input name="email" type="email" [(ngModel)]="form.email" required style="padding-left:14px" /></div>
        <div class="es-field"><label>Subject</label><input name="subject" [(ngModel)]="form.subject" required style="padding-left:14px" /></div>
        <div class="es-field"><label>Message</label><textarea name="message" [(ngModel)]="form.message" required style="padding-left:14px"></textarea></div>
        <button class="es-btn" type="submit" [disabled]="sending">{{ sending ? "Sending..." : "Send message" }}</button>
      </div>
      <div class="es-done">
        <h3>Message sent</h3>
        <p>Thank you for reaching out.</p>
        <button type="button" class="es-again" (click)="sent = false">Send another</button>
      </div>
    </form>
  \`
})
export class ContactFormComponent {
  form = { name: "", email: "", subject: "", message: "" };
  sending = false;
  sent = false;
  error = "";

  async submit() {
    this.sending = true;
    this.error = "";
    try {
      const res = await fetch("${url}", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
        body: JSON.stringify(this.form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
      this.sent = true;
      this.form = { name: "", email: "", subject: "", message: "" };
    } catch (err: any) {
      this.error = err?.message || "Network error. Please try again.";
    } finally {
      this.sending = false;
    }
  }
}`;
    }

    // 11. Astro
    if (tab === "astro") {
        const inner = styledSnippet(key, theme, isPage ? "page" : "snippet");
        return `---
// src/pages/contact.astro
const title = "Contact Us";
---
${inner}`;
    }

    // 12. React Native
    if (tab === "react-native") {
        return `import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";

export default function ContactFormScreen() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSend() {
    setSending(true);
    setError("");
    try {
      const res = await fetch("${url}", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
      setSent(true);
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      setError(err.message || "Network error. Please check your connection.");
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Send us a message</Text>
      <Text style={styles.sub}>We usually reply within a day.</Text>
      {error ? <Text style={styles.err}>{error}</Text> : null}
      {sent ? (
        <View style={styles.done}>
          <Text style={styles.doneTitle}>Message sent!</Text>
          <TouchableOpacity style={styles.btn} onPress={() => setSent(false)}>
            <Text style={styles.btnTxt}>Send another</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <TextInput style={styles.input} placeholder="Your name" value={form.name} onChangeText={v => setForm({ ...form, name: v })} />
          <TextInput style={styles.input} placeholder="Email address" keyboardType="email-address" value={form.email} onChangeText={v => setForm({ ...form, email: v })} />
          <TextInput style={styles.input} placeholder="Subject" value={form.subject} onChangeText={v => setForm({ ...form, subject: v })} />
          <TextInput style={[styles.input, { height: 110, textAlignVertical: "top" }]} multiline placeholder="Write your message..." value={form.message} onChangeText={v => setForm({ ...form, message: v })} />
          <TouchableOpacity style={styles.btn} onPress={handleSend} disabled={sending}>
            {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnTxt}>Send message</Text>}
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 22, padding: 24, margin: 16, borderWidth: 1, borderColor: "#dde7f6" },
  title: { fontSize: 22, fontWeight: "800", color: "#1a6dff", textAlign: "center" },
  sub: { fontSize: 13, color: "#5f7396", textAlign: "center", marginBottom: 18 },
  input: { backgroundColor: "#f6f9ff", borderWidth: 1.5, borderColor: "#c9d8ee", borderRadius: 12, padding: 12, marginBottom: 12, fontSize: 15 },
  btn: { backgroundColor: "#1a6dff", borderRadius: 12, padding: 14, alignItems: "center", marginTop: 4 },
  btnTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
  err: { color: "#d92d38", borderWidth: 1, borderColor: "#d92d38", borderRadius: 10, padding: 10, marginBottom: 12 },
  done: { alignItems: "center", paddingVertical: 16 },
  doneTitle: { fontSize: 20, fontWeight: "800", color: "#1a6dff", marginBottom: 12 }
});`;
    }

    // 13. Dart / Flutter
    if (tab === "dart") {
        return `import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

class ContactFormWidget extends StatefulWidget {
  const ContactFormWidget({super.key});
  @override
  State<ContactFormWidget> createState() => _ContactFormWidgetState();
}

class _ContactFormWidgetState extends State<ContactFormWidget> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _subject = TextEditingController();
  final _message = TextEditingController();
  bool _sending = false;
  bool _sent = false;
  String? _error;

  Future<void> _submit() async {
    setState(() { _sending = true; _error = null; });
    try {
      final res = await http.post(
        Uri.parse('${url}'),
        headers: {'Content-Type': 'application/json', 'x-api-key': '${key}'},
        body: jsonEncode({
          'name': _name.text.trim(),
          'email': _email.text.trim(),
          'subject': _subject.text.trim(),
          'message': _message.text.trim(),
        }),
      );
      final body = jsonDecode(res.body);
      if (res.statusCode < 200 || res.statusCode >= 300) {
        throw Exception(body['message'] ?? 'Failed (HTTP \${res.statusCode})');
      }
      setState(() { _sent = true; });
    } catch (e) {
      setState(() { _error = e.toString().replaceFirst('Exception: ', ''); });
    } finally {
      setState(() { _sending = false; });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: Padding(
        padding: const EdgeInsets.all(22),
        child: _sent
            ? Column(mainAxisSize: MainAxisSize.min, children: [
                const Text('Message sent!', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                ElevatedButton(onPressed: () => setState(() => _sent = false), child: const Text('Send another')),
              ])
            : Column(mainAxisSize: MainAxisSize.min, children: [
                const Text('Send us a message', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                const SizedBox(height: 14),
                if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
                TextField(controller: _name, decoration: const InputDecoration(labelText: 'Your name')),
                TextField(controller: _email, decoration: const InputDecoration(labelText: 'Email')),
                TextField(controller: _subject, decoration: const InputDecoration(labelText: 'Subject')),
                TextField(controller: _message, maxLines: 4, decoration: const InputDecoration(labelText: 'Message')),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: _sending ? null : _submit,
                  child: Text(_sending ? 'Sending...' : 'Send message'),
                ),
              ]),
      ),
    );
  }
}`;
    }

    // 14. WordPress (Shortcode plugin)
    if (tab === "wordpress") {
        const htmlSnippet = styledSnippet(key, theme, "snippet").replace(/<\?php/g, "");
        return `<?php
/**
 * Plugin Name: Email Sender Contact Form
 * Description: Use [email_sender_form] shortcode on any WordPress page or post.
 */
if (!defined('ABSPATH')) exit;

add_shortcode('email_sender_form', function () {
    ob_start();
    ?>
${htmlSnippet}
    <?php
    return ob_get_clean();
});`;
    }

    // 15. PHP (HTML + Form — Full-stack)
    if (tab === "php-form") {
        const bodyCss = isPage ? `<style>${ES_CSS}</style>` : "";
        return `<?php
$sent = false;
$error = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $payload = json_encode([
        "name" => trim($_POST["name"] ?? ""),
        "email" => trim($_POST["email"] ?? ""),
        "subject" => trim($_POST["subject"] ?? ""),
        "message" => trim($_POST["message"] ?? "")
    ]);
    $ch = curl_init("${url}");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ["Content-Type: application/json", "x-api-key: ${key}"],
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_TIMEOUT => 20
    ]);
    $res = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlErr = curl_error($ch);
    curl_close($ch);

    $json = json_decode($res ?: "{}", true);
    if ($curlErr) $error = "Network error: " . $curlErr;
    elseif ($code >= 200 && $code < 300) $sent = true;
    else $error = $json["message"] ?? ("Failed to send (HTTP " . $code . ")");
}
?>
${isPage ? `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact Us</title>${bodyCss}</head><body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f7ff;">` : bodyCss}
<form method="POST" class="es-form <?= $sent ? 'is-sent' : '' ?>"${themeAttr}>
  <div class="es-head">
    <img class="es-logo" src="${LOGO_URL}" alt="Email Sender" />
    <h2 class="es-title">Send us a message</h2>
    <p class="es-sub">Delivered securely via PHP.</p>
  </div>
  <div class="es-body">
    <?php if ($error): ?><div class="es-msg show"><?= htmlspecialchars($error) ?></div><?php endif; ?>
    <div class="es-field"><label>Your name</label><input name="name" required style="padding-left:14px" /></div>
    <div class="es-field"><label>Email</label><input name="email" type="email" required style="padding-left:14px" /></div>
    <div class="es-field"><label>Subject</label><input name="subject" required style="padding-left:14px" /></div>
    <div class="es-field"><label>Message</label><textarea name="message" required style="padding-left:14px"></textarea></div>
    <button class="es-btn" type="submit">Send message</button>
  </div>
  <div class="es-done"><h3>Message sent</h3><p>Thank you! We received your message.</p></div>
</form>
${isPage ? `</body></html>` : ""}`;
    }

    // 16. Django (Jinja HTML + View — Full-stack)
    if (tab === "django-jinja") {
        return `# views.py (Django View + Styled HTML Template)
import os, requests
from django.shortcuts import render

def contact_view(request):
    sent = False
    error = ""
    if request.method == "POST":
        try:
            r = requests.post(
                "${url}",
                headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
                json={
                    "name": request.POST.get("name", ""),
                    "email": request.POST.get("email", ""),
                    "subject": request.POST.get("subject", ""),
                    "message": request.POST.get("message", ""),
                },
                timeout=20,
            )
            data = r.json() if r.content else {}
            if r.ok:
                sent = True
            else:
                error = data.get("message") or f"Failed to send (HTTP {r.status_code})"
        except requests.RequestException:
            error = "Network error. Please try again."
    return render(request, "contact.html", {"sent": sent, "error": error})

# templates/contact.html
# <!-- Paste the styled HTML form markup inside your Django template with {% csrf_token %} -->
# {% if error %}<div class="es-msg show">{{ error }}</div>{% endif %}
# {% if sent %}<div class="es-done" style="display:block"><h3>Message sent</h3></div>{% endif %}`;
    }

    // 17. Flask (Jinja HTML + Route — Full-stack)
    if (tab === "flask-jinja") {
        const htmlBody = styledSnippet(key, theme, isPage ? "page" : "snippet").replace(/"""/g, '\\"\\"\\"');
        return `# app.py — Flask Full-Stack Contact Page (Jinja2 + Server-Side POST)
import os, requests
from flask import Flask, request, render_template_string

app = Flask(__name__)
TEMPLATE = """${htmlBody}"""

@app.route("/contact", methods=["GET", "POST"])
def contact():
    if request.method == "POST":
        r = requests.post(
            "${url}",
            headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
            json=request.form.to_dict(),
            timeout=20,
        )
        return (r.json(), r.status_code)
    return render_template_string(TEMPLATE)

if __name__ == "__main__":
    app.run(debug=True)`;
    }

    // ==================== BACKEND / SERVER-SIDE SNIPPETS ====================
    if (tab === "node") {
        return `// Node.js 18+ (Server-side — API key stays private)
const res = await fetch("${url}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": process.env.EMAIL_SENDER_KEY || "${key}"
  },
  body: JSON.stringify({
    name: "John Doe",
    email: "john@example.com",
    subject: "Hello from Node.js",
    message: "Sent securely from my Node backend."
  })
});

const data = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
console.log("Email sent:", data);`;
    }

    if (tab === "bun") {
        return `// Bun (Server-side TypeScript)
const res = await fetch("${url}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "x-api-key": Bun.env.EMAIL_SENDER_KEY ?? "${key}"
  },
  body: JSON.stringify({
    name: "John Doe",
    email: "john@example.com",
    subject: "Hello from Bun",
    message: "Sent securely from my Bun server."
  })
});

const data = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(data.message ?? \`Failed (HTTP \${res.status})\`);
console.log("Email sent:", data);`;
    }

    if (tab === "flask") {
        return `# Python (Flask) — Server-side API route
import os, requests
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.post("/api/contact")
def send_contact():
    payload = request.get_json(silent=True) or {}
    r = requests.post(
        "${url}",
        headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
        json={
            "name": payload.get("name", ""),
            "email": payload.get("email", ""),
            "subject": payload.get("subject", ""),
            "message": payload.get("message", ""),
        },
        timeout=20,
    )
    return jsonify(r.json()), r.status_code`;
    }

    if (tab === "django") {
        return `# Python (Django) — Server-side API view
import json, os, requests
from django.http import JsonResponse
from django.views.decorators.http import require_POST

@require_POST
def send_contact(request):
    body = json.loads(request.body or "{}")
    r = requests.post(
        "${url}",
        headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
        json=body,
        timeout=20,
    )
    return JsonResponse(r.json(), status=r.status_code)`;
    }

    if (tab === "fastapi") {
        return `# Python (FastAPI) — Async server-side endpoint
import os, httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, EmailStr

app = FastAPI()

class ContactPayload(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str

@app.post("/api/contact")
async def send_contact(payload: ContactPayload):
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(
            "${url}",
            headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
            json=payload.model_dump(),
        )
    data = r.json() if r.content else {}
    if not r.is_success:
        raise HTTPException(status_code=r.status_code, detail=data.get("message", "Send failed"))
    return data`;
    }

    if (tab === "php") {
        return `<?php
// PHP (cURL) — Server-side POST
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Content-Type: application/json",
        "x-api-key: " . (getenv("EMAIL_SENDER_KEY") ?: "${key}")
    ],
    CURLOPT_POSTFIELDS => json_encode([
        "name" => "John Doe",
        "email" => "john@example.com",
        "subject" => "Hello from PHP",
        "message" => "Sent securely from PHP server."
    ]),
    CURLOPT_TIMEOUT => 20
]);

$response = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($status < 200 || $status >= 300) {
    throw new RuntimeException("Send failed (HTTP {$status}): {$response}");
}
echo $response;`;
    }

    if (tab === "go") {
        return `package main

import (
\t"bytes"
\t"encoding/json"
\t"fmt"
\t"io"
\t"net/http"
\t"os"
)

func main() {
\tpayload, _ := json.Marshal(map[string]string{
\t\t"name": "John Doe", "email": "john@example.com",
\t\t"subject": "Hello from Go", "message": "Sent from Go backend.",
\t})
\treq, _ := http.NewRequest("POST", "${url}", bytes.NewBuffer(payload))
\treq.Header.Set("Content-Type", "application/json")
\tkey := os.Getenv("EMAIL_SENDER_KEY")
\tif key == "" { key = "${key}" }
\treq.Header.Set("x-api-key", key)

\tresp, err := http.DefaultClient.Do(req)
\tif err != nil { panic(err) }
\tdefer resp.Body.Close()
\tbody, _ := io.ReadAll(resp.Body)
\tfmt.Printf("HTTP %d: %s\\n", resp.StatusCode, string(body))
}`;
    }

    if (tab === "rust") {
        return `// Rust (reqwest + serde_json)
use reqwest::Client;
use serde_json::json;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let api_key = std::env::var("EMAIL_SENDER_KEY").unwrap_or_else(|_| "${key}".into());
    let res = Client::new()
        .post("${url}")
        .header("x-api-key", api_key)
        .json(&json!({
            "name": "John Doe",
            "email": "john@example.com",
            "subject": "Hello from Rust",
            "message": "Sent securely from Rust."
        }))
        .send()
        .await?;

    let status = res.status();
    let text = res.text().await?;
    if !status.is_success() {
        return Err(format!("Failed (HTTP {}): {}", status, text).into());
    }
    println!("Email sent: {}", text);
    Ok(())
}`;
    }

    if (tab === "java") {
        return `import java.net.URI;
import java.net.http.*;

public class SendMail {
    public static void main(String[] args) throws Exception {
        String json = """
            {"name":"John Doe","email":"john@example.com","subject":"Hello","message":"Sent from Java."}
            """;
        HttpRequest req = HttpRequest.newBuilder(URI.create("${url}"))
            .header("Content-Type", "application/json")
            .header("x-api-key", "${key}")
            .POST(HttpRequest.BodyPublishers.ofString(json))
            .build();

        HttpResponse<String> res = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new RuntimeException("Send failed (HTTP " + res.statusCode() + "): " + res.body());
        }
        System.out.println(res.body());
    }
}`;
    }

    if (tab === "kotlin") {
        return `// Kotlin (Ktor Client)
import io.ktor.client.*
import io.ktor.client.engine.cio.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*

suspend fun sendEmail() {
    val client = HttpClient(CIO)
    val res: HttpResponse = client.post("${url}") {
        contentType(ContentType.Application.Json)
        header("x-api-key", System.getenv("EMAIL_SENDER_KEY") ?: "${key}")
        setBody("""{"name":"John Doe","email":"john@example.com","subject":"Hello from Kotlin","message":"Sent via Ktor."}""")
    }
    if (!res.status.isSuccess()) {
        error("Send failed (HTTP \${res.status.value}): \${res.bodyAsText()}")
    }
    println(res.bodyAsText())
    client.close()
}`;
    }

    if (tab === "csharp") {
        return `using System.Net.Http.Json;

using var http = new HttpClient();
http.DefaultRequestHeaders.Add("x-api-key", "${key}");

var res = await http.PostAsJsonAsync("${url}", new {
    name = "John Doe",
    email = "john@example.com",
    subject = "Hello from C#",
    message = "Sent securely from .NET."
});

var body = await res.Content.ReadAsStringAsync();
if (!res.IsSuccessStatusCode) throw new Exception($"Failed (HTTP {(int)res.StatusCode}): {body}");
Console.WriteLine(body);`;
    }

    if (tab === "ruby") {
        return `require "net/http"
require "json"

uri = URI("${url}")
req = Net::HTTP::Post.new(uri, {
  "Content-Type" => "application/json",
  "x-api-key" => ENV.fetch("EMAIL_SENDER_KEY", "${key}")
})
req.body = { name: "John Doe", email: "john@example.com", subject: "Hello", message: "Sent from Ruby." }.to_json

res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") { |http| http.request(req) }
raise "Send failed (HTTP #{res.code}): #{res.body}" unless res.is_a?(Net::HTTPSuccess)
puts res.body`;
    }

    if (tab === "elixir") {
        return `# Elixir (using Req)
api_key = System.get_env("EMAIL_SENDER_KEY", "${key}")

case Req.post("${url}",
       headers: [{"x-api-key", api_key}],
       json: %{
         name: "John Doe",
         email: "john@example.com",
         subject: "Hello from Elixir",
         message: "Sent securely from Elixir."
       }
     ) do
  {:ok, %{status: status, body: body}} when status in 200..299 ->
    IO.inspect(body, label: "Email sent")
  {:ok, %{status: status, body: body}} ->
    raise "Send failed (HTTP #{status}): #{inspect(body)}"
  {:error, reason} ->
    raise "Network error: #{inspect(reason)}"
end`;
    }

    // Default: cURL
    return `curl -X POST "${url}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${key}" \\
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "subject": "Hello from cURL",
    "message": "Testing the Email Sender API."
  }'`;
}

export const previewDoc = (theme, dark) =>
    `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0}body{padding:20px;font-family:system-ui,sans-serif;background:${dark ? "#07121f" : "#eef4ff"}}${ES_CSS}</style></head>
<body>${buildForm({ key: "", action: "#", theme, logo: LOGO_URL, home: "#" })}<script>${PREVIEW_JS}</script></body></html>`;
