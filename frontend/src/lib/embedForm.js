import { BASE_URL } from "../services/api";
import { formatCss } from "./formatCode";

// Badge logo uploaded to Cloudinary, with a fallback to prevent a broken image.
// It appears prominently in the form header (160 px), so a larger image is used instead of the previous 64 px version.
// If the larger image is unavailable, the browser falls back to the previous smaller URL through onerror.
export const LOGO_URL =
    "https://res.cloudinary.com/khvkgpxq/image/upload/v1791965885/badge-logo-320.png";
export const LOGO_FALLBACK =
    "https://res.cloudinary.com/khvkgpxq/image/upload/w_64,h_64,c_fit,f_auto,q_auto/v1791551108/badge-logo.png";

const LIGHT = `--es-bg:#fff;--es-bd:#dde7f6;--es-tx:#0a1b33;--es-mu:#5f7396;--es-in:#f6f9ff;--es-inb:#c9d8ee;--es-ac:#1a6dff;--es-ac2:#19c3ff;--es-or:#ff6a00;--es-or2:#ffa11f;--es-ring:rgba(26,109,255,.2);--es-err:#d92d38;--es-sh:0 18px 50px rgba(20,70,170,.14);--es-link:#0b57c4`;
const DARK = `--es-bg:#0b1730;--es-bd:#1c3560;--es-tx:#e8f0ff;--es-mu:#93a9cf;--es-in:#071126;--es-inb:#2a4676;--es-ac:#3d94ff;--es-ac2:#22d0ff;--es-or:#ff8a2a;--es-or2:#ffb347;--es-ring:rgba(61,148,255,.3);--es-err:#ff7b7b;--es-sh:0 24px 60px rgba(0,0,0,.55);--es-link:#7ab8ff;`;

const POP_CSS = `.es-btn svg,.es-plane{width:19px;height:19px;fill:#fff;transition:transform .28s ease;will-change:transform}
.es-btn:hover svg{transform:translate(3px,-3px) scale(1.06)}
.es-btn:disabled,.es-form.is-busy .es-btn{opacity:.92;cursor:progress;transform:none}
.es-form.is-busy .es-btn::before,.es-btn:disabled::before,.es-root.is-busy .es-btn::before{content:"";width:18px;height:18px;border-radius:50%;border:2.4px solid rgba(255,255,255,.32);border-top-color:#fff;animation:es-spin .7s linear infinite;flex:none;will-change:transform}
.es-form.is-busy .es-btn svg,.es-btn:disabled svg,.es-root.is-busy .es-plane{display:none}
@keyframes es-spin{to{transform:rotate(360deg)}}
.es-hp{position:absolute;left:-9999px;width:0;height:0;opacity:0}
.es-done{display:none;position:fixed;inset:0;z-index:2147483000;align-items:flex-end;justify-content:center;padding:0;text-align:center;outline:none;background:rgba(5,14,32,.58)}
.es-form>.es-done,.es-root>.es-done{position:fixed;z-index:2147483000}
.es-form.is-sent>.es-done,.es-root.is-sent>.es-done{display:flex;animation:es-fade .25s ease-out both}
.es-pop{position:relative;width:100%;max-width:520px;padding:16px 20px calc(24px + env(safe-area-inset-bottom,0px));overflow:hidden;color:var(--es-tx);background:var(--es-bg);border-radius:22px 22px 0 0;box-shadow:0 -14px 44px rgba(0,0,0,.3);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:es-sheet .4s cubic-bezier(.22,1,.36,1) both;will-change:transform}
.es-pop>*{position:relative;z-index:1}
.es-close{position:absolute;top:10px;right:12px;z-index:3;width:34px;height:34px;border:0;border-radius:50%;background:transparent;color:var(--es-tx);font-size:24px;line-height:1;cursor:pointer;display:grid;place-items:center;opacity:.75;transition:opacity .15s,background .15s}
.es-close:hover{opacity:1;background:rgba(148,163,184,.16)}
.es-pop h3{margin:4px 34px 6px;font-size:16px;font-weight:700;letter-spacing:-.01em;line-height:1.3;color:var(--es-tx)}
.es-check{position:relative;width:140px;height:140px;margin:0 auto 4px;display:grid;place-items:center;overflow:visible}
.es-check>*{position:absolute;left:0;right:0;top:0;bottom:0;margin:auto}
.es-ok-circle{width:80px;height:80px;border-radius:50%;background:#12cc6f;animation:es-ok-circle 3.2s linear infinite;will-change:transform}
.es-ok-rays{width:0;height:0;pointer-events:none}
.es-ok-rays i{position:absolute;left:0;top:0;width:3px;height:9px;margin:-4.5px 0 0 -1.5px;border-radius:99px;background:#fff;opacity:0;animation:es-ok-ray 3.2s linear infinite;will-change:transform,opacity}
.es-ok-rays i:nth-child(1){--a:0deg}
.es-ok-rays i:nth-child(2){--a:30deg}
.es-ok-rays i:nth-child(3){--a:60deg}
.es-ok-rays i:nth-child(4){--a:90deg}
.es-ok-rays i:nth-child(5){--a:120deg}
.es-ok-rays i:nth-child(6){--a:150deg}
.es-ok-rays i:nth-child(7){--a:180deg}
.es-ok-rays i:nth-child(8){--a:210deg}
.es-ok-rays i:nth-child(9){--a:240deg}
.es-ok-rays i:nth-child(10){--a:270deg}
.es-ok-rays i:nth-child(11){--a:300deg}
.es-ok-rays i:nth-child(12){--a:330deg}
.es-ok-tick{width:44px;height:44px;overflow:visible;animation:es-ok-tickbox 3.2s linear infinite;will-change:transform,opacity}
.es-ok-tick path{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:46;stroke-dashoffset:46;animation:es-ok-draw 3.2s linear infinite}
.es-ok-plane{width:40px;height:40px;overflow:visible;fill:#fff;opacity:0;animation:es-ok-plane 3.2s linear infinite;will-change:transform,opacity}
.es-ok-dot{width:6px;height:6px;border-radius:50%;background:#fff;opacity:0;animation:es-ok-dot 3.2s linear infinite}
@keyframes es-ok-circle{0%,47%{transform:scale(1)}59%,62%{transform:scale(.8)}66%{transform:scale(1.04)}70%,84%{transform:scale(1)}87.5%{transform:scale(.3)}98%,100%{transform:scale(1)}}
@keyframes es-ok-tickbox{0%,45%{opacity:1;transform:scale(1)}47.5%{opacity:0;transform:scale(.5) rotate(-12deg)}48%,98%{opacity:0;transform:scale(1)}99%{opacity:0;transform:scale(.7)}100%{opacity:1;transform:scale(1)}}
@keyframes es-ok-draw{0%{stroke-dashoffset:18}4%,98%{stroke-dashoffset:0}98.1%{stroke-dashoffset:46}100%{stroke-dashoffset:18}}
@keyframes es-ok-ray{0%{opacity:1;transform:rotate(var(--a)) translateY(-26px) scaleY(.6)}4%{opacity:1;transform:rotate(var(--a)) translateY(-44px) scaleY(1)}12%{opacity:0;transform:rotate(var(--a)) translateY(-54px) scaleY(.4)}13%,98.4%{opacity:0;transform:rotate(var(--a)) translateY(-26px) scaleY(.4)}100%{opacity:1;transform:rotate(var(--a)) translateY(-26px) scaleY(.6)}}
@keyframes es-ok-plane{0%,46.5%{opacity:0;fill:#fff;transform:translate(0,0) scale(.6) rotate(0deg)}47.5%{opacity:1;fill:#fff;transform:translate(0,0) scale(1) rotate(0deg)}58%{opacity:1;fill:#fff;transform:translate(-3px,3px) scale(.92) rotate(-14deg)}61%{opacity:1;fill:#c4f1da;transform:translate(0,0) scale(.9) rotate(-18deg)}64%{opacity:1;fill:#12cc6f;transform:translate(14px,-16px) scale(1.05) rotate(10deg)}68%{opacity:1;fill:#12cc6f;transform:translate(34px,-32px) scale(1.1) rotate(28deg)}72%{opacity:1;fill:#12cc6f;transform:translate(40px,6px) scale(.92) rotate(95deg)}78%{opacity:1;fill:#12cc6f;transform:translate(26px,38px) scale(.66) rotate(150deg)}84%{opacity:1;fill:#12cc6f;transform:translate(6px,56px) scale(.36) rotate(185deg)}86%,100%{opacity:0;fill:#12cc6f;transform:translate(4px,60px) scale(.2) rotate(190deg)}}
@keyframes es-ok-dot{0%,85%{opacity:0;transform:scale(.4)}87.5%,96%{opacity:1;transform:scale(1)}99%,100%{opacity:0;transform:scale(1.6)}}
@keyframes es-fade{from{opacity:0}to{opacity:1}}
@keyframes es-sheet{from{transform:translateY(100%)}to{transform:none}}
.es-pop p{margin:0 auto;max-width:300px;font-size:13px;line-height:1.5;color:var(--es-mu)}
@keyframes es-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.es-pop .es-ok-circle,.es-pop .es-ok-tick,.es-pop .es-ok-tick path{animation:none!important;opacity:1;transform:none;stroke-dashoffset:0}.es-pop .es-ok-rays,.es-pop .es-ok-plane,.es-pop .es-ok-dot{display:none}}`;

export const ES_CSS = `.es-form{${LIGHT}}
@media (prefers-color-scheme:dark){.es-form:not([data-theme="light"]){${DARK}}}
.es-form[data-theme="dark"]{${DARK}}
.es-form,.es-form *{box-sizing:border-box}
.es-form{position:relative;width:100%;max-width:480px;margin:0 auto;padding:30px 28px 20px;box-sizing:border-box;overflow:hidden;color:var(--es-tx);background:var(--es-bg);border:1px solid var(--es-bd);border-radius:24px;box-shadow:var(--es-sh);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transition:background .25s,border-color .25s;animation:es-in .75s cubic-bezier(.22,1,.36,1) backwards}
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
${POP_CSS}
.es-badge{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:18px;padding-top:14px;border-top:1px dashed var(--es-bd);font-size:12.5px;color:var(--es-mu);text-decoration:none}
.es-badge img{width:34px;height:34px;object-fit:contain;transition:transform .4s}
.es-badge:hover img{transform:rotate(-10deg) scale(1.12)}
.es-badge b{font-size:14px;font-weight:800;color:var(--es-ac)}
.es-badge b span{color:var(--es-or)}
@media (max-width:480px){body{padding:12px!important}.es-form{padding:24px 18px 18px;border-radius:20px}}
@media (prefers-reduced-motion:reduce){.es-form,.es-form *,.es-form::before{animation-duration:.001ms!important;transition-duration:.001ms!important}}`;

// The copy-paste script of the contact form. It is written in Prettier style
// (2 spaces, double quotes, semicolons, 80 columns) because this exact text is
// what the "Copy code" box shows and copies.
// It sends with fetch (no redirect). URLSearchParams = urlencoded body, which
// the backend's express.urlencoded() can read.
// Tailwind snippet: no .es-form card, so the popup and plane need their own colour variables
const TW_CSS = `.es-root{${LIGHT}}
@media (prefers-color-scheme:dark){.es-root:not([data-theme="light"]){${DARK}}}
.es-root[data-theme="dark"]{${DARK}}
@keyframes es-in{from{opacity:0}to{opacity:1}}
${POP_CSS}`;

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

    var started = Date.now();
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
        // let the paper plane finish one flight, so the animation never looks cut off
        await new Promise(function (resolve) {
          setTimeout(resolve, Math.max(0, 1150 - (Date.now() - started)));
        });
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

  function closeSent() {
    form.classList.remove("is-sent");
    var first = form.querySelector("input[name=name]");
    if (first) first.focus();
  }

  form.querySelectorAll(".es-close").forEach(function (el) { el.addEventListener("click", closeSent); });

  // click on the dark backdrop or press Esc to close the popup too
  var popup = form.querySelector(".es-done");
  if (popup) {
    popup.addEventListener("click", function (e) {
      if (e.target === popup) closeSent();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && form.classList.contains("is-sent")) closeSent();
  });
})();`;

// No real request is sent in Preview — only plays the success animation
const PREVIEW_JS = `(function(){var f=document.getElementById("es-form");var a=f.querySelector("textarea"),c=f.querySelector(".es-count"),b=f.querySelector(".es-btn"),t=f.querySelector(".es-btn-t"),d=f.querySelector(".es-done");function u(){if(a&&c)c.textContent=a.value.length+" / "+(a.maxLength>0?a.maxLength:1000)}if(a){a.addEventListener("input",u);u()}function x(){f.classList.remove("is-sent")}f.addEventListener("submit",function(e){e.preventDefault();f.classList.add("is-busy");b.disabled=true;t.textContent="Sending...";setTimeout(function(){f.classList.remove("is-busy");b.disabled=false;t.textContent="Send message";f.classList.add("is-sent");d.focus()},1500)});f.querySelectorAll("input,textarea").forEach(function(el){el.addEventListener("blur",function(){var p=el.closest(".es-field");if(p)p.classList.add("touched")})});f.querySelector(".es-close").addEventListener("click",x);d.addEventListener("click",function(e){if(e.target===d)x()});document.addEventListener("keydown",function(e){if(e.key==="Escape")x()})})();`;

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


// Telegram-style paper plane (used in every "Send" button)
const PLANE =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.4 2.6a.9.9 0 0 0-1-.2L2.7 10.1a.9.9 0 0 0 .1 1.7l6.9 2.5 2.5 6.9a.9.9 0 0 0 1.7.1l7.7-17.7a.9.9 0 0 0-.2-1zM10.8 13.2l7.2-7.2-4.6 10.7-1.6-4.4a.9.9 0 0 0-.5-.5l-4.4-1.6 10.7-4.6-7.2 7.2.4.4z" /></svg>';

// Success popup: bottom sheet with the looping tick -> paper plane animation.
// cls = "class" (HTML/Vue/Svelte/Angular) or "className" (React);
// again = the framework's click handler that closes the popup.
const donePopup = ({ cls = "class", again = "", root = "", pad = "" } = {}) =>
    [
        `<div ${cls}="es-done" role="dialog" aria-modal="true" aria-label="Submitted Form Successfully"${root}>`,
        `  <div ${cls}="es-pop">`,
        `    <button type="button" ${cls}="es-close" aria-label="Close"${again ? " " + again : ""}>&times;</button>`,
        `    <h3>Submitted Form Successfully 🥳</h3>`,
        `    <div ${cls}="es-check" aria-hidden="true">`,
        `      <div ${cls}="es-ok-circle"></div>`,
        `      <div ${cls}="es-ok-rays">${"<i></i>".repeat(12)}</div>`,
        `      <svg ${cls}="es-ok-tick" viewBox="0 0 52 52"><path d="M14 27l8 8 16-18" /></svg>`,
        `      <svg ${cls}="es-ok-plane" viewBox="0 0 24 24"><path d="M21.5 2.6 3.3 9.9l6.3 2.5z" /><path d="M21.5 2.6 10.9 13.6l3 6.8z" /></svg>`,
        `      <span ${cls}="es-ok-dot"></span>`,
        `    </div>`,
        `    <p>Thank you for submitting your details!</p>`,
        `  </div>`,
        `</div>`
    ]
        .map(l => pad + l)
        .join("\n");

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
      ${PLANE}
    </button>
  </div>

${donePopup({ pad: "  ", root: ' tabindex="-1"' })}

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
// Setting VITE_MAIL_URL (for example, https://my-receiver.vercel.app/api/v1) directs form snippets to Vercel instead of Render.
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
        const formBlock = `<form id="es-tw-form" class="es-root relative w-full max-w-md mx-auto overflow-hidden rounded-3xl border p-7 shadow-xl ${darkCls}"${themeAttr}>
  <div class="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-400 to-orange-500"></div>
  <div class="text-center mb-6">
    <img src="${LOGO_URL}" alt="Email Sender" class="w-20 h-20 mx-auto mb-2 object-contain" />
    <h2 class="text-2xl font-extrabold bg-gradient-to-r from-blue-600 to-sky-400 bg-clip-text text-transparent">Send us a message</h2>
    <p class="text-sm opacity-70 mt-1">We usually reply within a day.</p>
  </div>
  <div id="es-tw-err" class="hidden mb-4 rounded-xl border border-red-400 bg-red-500/10 px-4 py-3 text-sm text-red-500"></div>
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
    <button id="es-tw-btn" type="submit" class="flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 py-3.5 text-sm font-extrabold text-white shadow-lg hover:opacity-95 disabled:opacity-80"><span id="es-tw-label">Send message</span>${PLANE.replace("<svg ", '<svg class="es-plane" ')}</button>
  </div>
${donePopup({ pad: "  ", root: ' tabindex="-1"' })}
</form>
<style>
${TW_CSS}
</style>
<script>
document.getElementById("es-tw-form").addEventListener("submit", async function (e) {
  e.preventDefault();
  var form = e.currentTarget, btn = document.getElementById("es-tw-btn");
  var label = document.getElementById("es-tw-label");
  var errBox = document.getElementById("es-tw-err");
  var started = Date.now();
  errBox.classList.add("hidden");
  btn.disabled = true; label.textContent = "Sending..."; form.classList.add("is-busy");
  try {
    var payload = Object.fromEntries(new FormData(form));
    payload.pageUrl = window.location.href; // "Source page" in the email
    var res = await fetch("${url}", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
      body: JSON.stringify(payload)
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.message || "Request failed (" + res.status + ")");
    // let the paper plane finish one flight, then show the success popup
    await new Promise(function (r) { setTimeout(r, Math.max(0, 1150 - (Date.now() - started))); });
    form.reset();
    form.classList.add("is-sent");
  } catch (err) {
    errBox.textContent = err.message || "Network error. Please try again.";
    errBox.classList.remove("hidden");
  } finally {
    btn.disabled = false; label.textContent = "Send message"; form.classList.remove("is-busy");
  }
});
(function () {
  var form = document.getElementById("es-tw-form");
  var popup = form.querySelector(".es-done");
  function close() { form.classList.remove("is-sent"); }
  form.querySelector(".es-close").addEventListener("click", close);
  popup.addEventListener("click", function (e) { if (e.target === popup) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
})();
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
  payload.pageUrl = window.location.href; // the page the visitor used ("Source page" in the email)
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
        body: JSON.stringify({ ...form, pageUrl: window.location.href })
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
            ${PLANE}
          </button>
        </div>

${donePopup({ cls: "className", again: 'onClick={() => setStatus("idle")}', pad: "        " })}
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
import { headers } from "next/headers";

export async function sendContactAction(_prevState, formData) {
  try {
    // the browser sends the page you are on as Referer ("Source page" in the email)
    const pageUrl = formData.get("pageUrl") || (await headers()).get("referer") || "";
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
        message: formData.get("message"),
        pageUrl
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
import { useActionState, useState } from "react";
import { sendContactAction } from "./actions";

export default function ContactPage() {
  const [state, action, pending] = useActionState(sendContactAction, { ok: false, error: "" });
  const [closed, setClosed] = useState(false);
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>${cssNote}
      <form action={action} onSubmit={() => setClosed(false)} className={\`es-form \${state.ok && !closed && !pending ? "is-sent" : ""}\`}${themeAttr}>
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
          <button className="es-btn" type="submit" disabled={pending}>{pending ? "Sending..." : "Send message"}${PLANE}</button>
        </div>
${donePopup({ cls: "className", again: 'onClick={() => setClosed(true)}', pad: "        " })}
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
      body: JSON.stringify({ ...form, pageUrl: window.location.href })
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
      <button class="es-btn" type="submit" :disabled="status === 'sending'">{{ status === "sending" ? "Sending..." : "Send message" }}${PLANE}</button>
    </div>
${donePopup({ again: '@click="status = \'idle\'"', pad: "    " })}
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
        body: JSON.stringify({ name, email, subject, message, pageUrl: window.location.href })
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
    <button class="es-btn" type="submit" disabled={status === "sending"}>{status === "sending" ? "Sending..." : "Send message"}${PLANE}</button>
  </div>
${donePopup({ again: 'on:click={() => (status = "idle")}', pad: "  " })}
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
        <button class="es-btn" type="submit" [disabled]="sending">{{ sending ? "Sending..." : "Send message" }}${PLANE}</button>
      </div>
${donePopup({ again: '(click)="sent = false"', pad: "      " })}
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
        body: JSON.stringify({ ...this.form, pageUrl: window.location.href })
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
        return `import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, Animated, Easing } from "react-native";

// Success popup: bottom sheet with the looping tick -> paper plane animation
function SentSheet({ visible, onClose }) {
  const t = useRef(new Animated.Value(0)).current; // 0 -> 1 is one 3.2 s loop
  const rise = useRef(new Animated.Value(0)).current; // the sheet slides up

  useEffect(() => {
    if (!visible) {
      t.setValue(0);
      rise.setValue(0);
      return undefined;
    }
    Animated.spring(rise, { toValue: 1, friction: 9, tension: 70, useNativeDriver: true }).start();
    const loop = Animated.loop(
      Animated.timing(t, { toValue: 1, duration: 3200, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [visible, t, rise]);

  // k(stops, values) -> animated value that follows the loop time
  const k = (at, out) => t.interpolate({ inputRange: at, outputRange: out, extrapolate: "clamp" });

  const circleScale = k([0, 0.47, 0.59, 0.62, 0.66, 0.7, 0.84, 0.875, 0.98, 1], [1, 1, 0.8, 0.8, 1.04, 1, 1, 0.3, 1, 1]);
  const tickOpacity = k([0, 0.45, 0.475, 0.98, 1], [1, 1, 0, 0, 1]);
  const tickScale = k([0, 0.45, 0.475, 0.98, 1], [1, 1, 0.5, 0.6, 1]);
  const rayY = k([0, 0.04, 0.12, 0.13, 0.984, 1], [-26, -44, -54, -26, -26, -26]);
  const rayOpacity = k([0, 0.04, 0.12, 0.13, 0.984, 1], [1, 1, 0, 0, 0, 1]);
  const dotOpacity = k([0, 0.85, 0.875, 0.96, 0.99, 1], [0, 0, 1, 1, 0, 0]);

  // paper plane: white inside the circle, green once it flies out
  const at = [0, 0.465, 0.475, 0.58, 0.61, 0.64, 0.68, 0.72, 0.78, 0.84, 0.86, 1];
  const planeStyle = {
    transform: [
      { translateX: k(at, [0, 0, 0, -3, 0, 14, 34, 40, 26, 6, 4, 4]) },
      { translateY: k(at, [0, 0, 0, 3, 0, -16, -32, 6, 38, 56, 60, 60]) },
      { rotate: k(at, [0, 0, 0, -14, -18, 10, 28, 95, 150, 185, 190, 190].map(r => r - 45 + "deg")) },
      { scale: k(at, [0.6, 0.6, 1, 0.92, 0.9, 1.05, 1.1, 0.92, 0.66, 0.36, 0.2, 0.2]) }
    ]
  };
  const whiteOpacity = k(at, [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  const greenOpacity = k(at, [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <TouchableOpacity activeOpacity={1} style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View
          style={[styles.sheet, { transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [320, 0] }) }] }]}
        >
          <TouchableOpacity style={styles.x} onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.xTxt}>×</Text>
          </TouchableOpacity>
          <Text style={styles.doneTitle}>Submitted Form Successfully 🥳</Text>
          <View style={styles.stage}>
            <Animated.View style={[styles.circle, { transform: [{ scale: circleScale }] }]} />
            {Array.from({ length: 12 }).map((_, i) => (
              <Animated.View
                key={i}
                style={[styles.ray, { opacity: rayOpacity, transform: [{ rotate: i * 30 + "deg" }, { translateY: rayY }] }]}
              />
            ))}
            <Animated.Text style={[styles.tick, { opacity: tickOpacity, transform: [{ scale: tickScale }] }]}>✓</Animated.Text>
            <Animated.Text style={[styles.plane2, { color: "#fff", opacity: whiteOpacity }, planeStyle]}>➤</Animated.Text>
            <Animated.Text style={[styles.plane2, { color: "#12cc6f", opacity: greenOpacity }, planeStyle]}>➤</Animated.Text>
            <Animated.View style={[styles.dot, { opacity: dotOpacity }]} />
          </View>
          <Text style={styles.doneText}>Thank you for submitting your details!</Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

export default function ContactFormScreen() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const fly = useRef(new Animated.Value(0)).current; // paper plane flight (0 -> 1, loops)

  // the plane flies away while the message is being sent
  useEffect(() => {
    if (!sending) {
      fly.stopAnimation();
      fly.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(fly, { toValue: 1, duration: 1100, easing: Easing.in(Easing.quad), useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [sending, fly]);

  const planeStyle = {
    opacity: fly.interpolate({ inputRange: [0, 0.6, 0.8, 0.81, 1], outputRange: [1, 1, 0, 0, 1] }),
    transform: [
      { translateX: fly.interpolate({ inputRange: [0, 0.8, 0.81, 1], outputRange: [0, 70, -50, 0] }) },
      { translateY: fly.interpolate({ inputRange: [0, 0.8, 0.81, 1], outputRange: [0, -46, 34, 0] }) },
      { rotate: "-25deg" }
    ]
  };

  async function handleSend() {
    setSending(true);
    setError("");
    const started = Date.now();
    try {
      const res = await fetch("${url}", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": "${key}" },
        // a mobile app has no web page. Optional: add pageUrl: "https://..." to show a link as "Source page"
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || \`Failed (HTTP \${res.status})\`);
      // let the plane finish one flight before the popup
      await new Promise(r => setTimeout(r, Math.max(0, 1100 - (Date.now() - started))));
      setForm({ name: "", email: "", subject: "", message: "" });
      setSent(true);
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
      <TextInput style={styles.input} placeholder="Your name" value={form.name} onChangeText={v => setForm({ ...form, name: v })} />
      <TextInput style={styles.input} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={v => setForm({ ...form, email: v })} />
      <TextInput style={styles.input} placeholder="Subject" value={form.subject} onChangeText={v => setForm({ ...form, subject: v })} />
      <TextInput style={[styles.input, { height: 110, textAlignVertical: "top" }]} multiline placeholder="Write your message..." value={form.message} onChangeText={v => setForm({ ...form, message: v })} />
      <TouchableOpacity style={[styles.btn, sending && { opacity: 0.9 }]} onPress={handleSend} disabled={sending}>
        <Text style={styles.btnTxt}>{sending ? "Sending..." : "Send message"}</Text>
        <Animated.Text style={[styles.plane, planeStyle]}>➤</Animated.Text>
      </TouchableOpacity>

      <SentSheet visible={sent} onClose={() => setSent(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 22, padding: 24, margin: 16, borderWidth: 1, borderColor: "#dde7f6" },
  title: { fontSize: 22, fontWeight: "800", color: "#1a6dff", textAlign: "center" },
  sub: { fontSize: 13, color: "#5f7396", textAlign: "center", marginBottom: 18 },
  input: { backgroundColor: "#f6f9ff", borderWidth: 1.5, borderColor: "#c9d8ee", borderRadius: 12, padding: 12, marginBottom: 12, fontSize: 15 },
  btn: { flexDirection: "row", justifyContent: "center", alignItems: "center", backgroundColor: "#1a6dff", borderRadius: 12, padding: 14, marginTop: 4, overflow: "hidden" },
  btnTxt: { color: "#fff", fontWeight: "800", fontSize: 15 },
  plane: { color: "#fff", fontSize: 16, marginLeft: 8 },
  err: { color: "#d92d38", borderWidth: 1, borderColor: "#d92d38", borderRadius: 10, padding: 10, marginBottom: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(5,14,32,0.58)", justifyContent: "flex-end" },
  sheet: { width: "100%", backgroundColor: "#fff", borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingTop: 18, paddingBottom: 28, paddingHorizontal: 20, alignItems: "center" },
  x: { position: "absolute", top: 8, right: 12, width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  xTxt: { fontSize: 28, lineHeight: 30, color: "#0a1b33" },
  doneTitle: { fontSize: 16, fontWeight: "700", color: "#0a1b33", marginBottom: 2 },
  stage: { width: 140, height: 140, alignItems: "center", justifyContent: "center" },
  circle: { position: "absolute", left: 30, top: 30, width: 80, height: 80, borderRadius: 40, backgroundColor: "#12cc6f" },
  ray: { position: "absolute", left: 68.5, top: 65.5, width: 3, height: 9, borderRadius: 2, backgroundColor: "#fff" },
  tick: { position: "absolute", fontSize: 46, fontWeight: "800", color: "#fff", includeFontPadding: false },
  plane2: { position: "absolute", fontSize: 34, includeFontPadding: false },
  dot: { position: "absolute", width: 6, height: 6, borderRadius: 3, backgroundColor: "#fff" },
  doneText: { fontSize: 13, color: "#5f7396", textAlign: "center", lineHeight: 19 }
});`;
    }

    // 13. Dart / Flutter
    if (tab === "dart") {
        return `import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

class ContactFormWidget extends StatefulWidget {
  const ContactFormWidget({super.key});
  @override
  State<ContactFormWidget> createState() => _ContactFormWidgetState();
}

class _ContactFormWidgetState extends State<ContactFormWidget>
    with SingleTickerProviderStateMixin {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _subject = TextEditingController();
  final _message = TextEditingController();
  // drives the paper plane that flies away while sending
  late final AnimationController _fly = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );
  bool _sending = false;
  String? _error;

  @override
  void dispose() {
    _fly.dispose();
    _name.dispose();
    _email.dispose();
    _subject.dispose();
    _message.dispose();
    super.dispose();
  }

  void _idle() {
    _fly.stop();
    _fly.reset();
    if (mounted) setState(() => _sending = false);
  }

  Future<void> _submit() async {
    setState(() { _sending = true; _error = null; });
    _fly.repeat();
    final started = DateTime.now();
    try {
      final res = await http.post(
        Uri.parse('${url}'),
        headers: {'Content-Type': 'application/json', 'x-api-key': '${key}'},
        body: jsonEncode({
          'name': _name.text.trim(),
          'email': _email.text.trim(),
          'subject': _subject.text.trim(),
          'message': _message.text.trim(),
          // an app has no web page. Optional: add 'pageUrl': 'https://...' to show a link as "Source page"
        }),
      );
      final body = jsonDecode(res.body);
      if (res.statusCode < 200 || res.statusCode >= 300) {
        throw Exception(body['message'] ?? 'Failed (HTTP \${res.statusCode})');
      }
      // let the plane finish one flight before the popup
      final left = 1100 - DateTime.now().difference(started).inMilliseconds;
      if (left > 0) await Future.delayed(Duration(milliseconds: left));
      if (!mounted) return;
      for (final c in [_name, _email, _subject, _message]) { c.clear(); }
      _idle();
      await _showSuccess();
    } catch (e) {
      if (mounted) setState(() { _error = e.toString().replaceFirst('Exception: ', ''); });
      _idle();
    }
  }

  // success popup: bottom sheet with the looping tick -> paper plane animation
  Future<void> _showSuccess() {
    return showModalBottomSheet<void>(
      context: context,
      backgroundColor: Theme.of(context).colorScheme.surface,
      barrierColor: Colors.black54,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (_) => const _SentSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Card(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      child: Padding(
        padding: const EdgeInsets.all(22),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Text('Send us a message', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
          const SizedBox(height: 14),
          if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red)),
          TextField(controller: _name, decoration: const InputDecoration(labelText: 'Your name')),
          TextField(controller: _email, decoration: const InputDecoration(labelText: 'Email')),
          TextField(controller: _subject, decoration: const InputDecoration(labelText: 'Subject')),
          TextField(controller: _message, maxLines: 4, decoration: const InputDecoration(labelText: 'Message')),
          const SizedBox(height: 16),
          ElevatedButton.icon(
            onPressed: _sending ? null : _submit,
            label: Text(_sending ? 'Sending...' : 'Send message'),
            icon: AnimatedBuilder(
              animation: _fly,
              child: const Icon(Icons.send_rounded, size: 18),
              builder: (_, child) {
                final t = _fly.value;
                final away = t < 0.8 ? t / 0.8 : 0.0; // flying out
                final back = t >= 0.8 ? (t - 0.8) / 0.2 : 1.0; // flying back in
                return Opacity(
                  opacity: t < 0.8 ? 1 - away * away : back,
                  child: Transform.translate(
                    offset: t < 0.8
                        ? Offset(60 * away, -40 * away)
                        : Offset(-40 * (1 - back), 30 * (1 - back)),
                    child: child,
                  ),
                );
              },
            ),
          ),
        ]),
      ),
    );
  }
}

// ---- success sheet: the same loop as the website popup (3.2 s) ----
class _SentSheet extends StatefulWidget {
  const _SentSheet();
  @override
  State<_SentSheet> createState() => _SentSheetState();
}

class _SentSheetState extends State<_SentSheet>
    with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 3200),
  )..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Stack(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 18),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Text(
              'Submitted Form Successfully 🥳',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
            ),
            SizedBox(
              width: 140,
              height: 140,
              child: AnimatedBuilder(
                animation: _c,
                builder: (_, __) => CustomPaint(painter: _SentPainter(_c.value)),
              ),
            ),
            const Text(
              'Thank you for submitting your details!',
              style: TextStyle(fontSize: 13),
            ),
          ]),
        ),
        Positioned(
          top: 4,
          right: 4,
          child: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ),
      ]),
    );
  }
}

// linear keyframes: at = time stops (0..1), v = values
double _kf(double t, List<double> at, List<double> v) {
  if (t <= at.first) return v.first;
  for (var i = 1; i < at.length; i++) {
    if (t <= at[i]) {
      final k = ((t - at[i - 1]) / (at[i] - at[i - 1])).clamp(0.0, 1.0);
      return v[i - 1] + (v[i] - v[i - 1]) * k;
    }
  }
  return v.last;
}

class _SentPainter extends CustomPainter {
  _SentPainter(this.t);
  final double t;
  static const green = Color(0xFF12CC6F);
  static const ghost = Color(0xFFC4F1DA);

  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);

    // green circle: squeezes while the plane leaves, shrinks to a dot, grows back
    final s = _kf(t, [0, .47, .59, .62, .66, .70, .84, .875, .98, 1],
        [1, 1, .8, .8, 1.04, 1, 1, .3, 1, 1]);
    canvas.drawCircle(c, 40 * s, Paint()..color = green);

    // sparkle rays right after the circle appears
    if (t < .13) {
      final op = _kf(t, [0, .04, .12, .13], [1, 1, 0, 0]);
      final r0 = _kf(t, [0, .04, .13], [26, 44, 54]);
      final p = Paint()
        ..color = Colors.white.withOpacity(op)
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round;
      for (var i = 0; i < 12; i++) {
        final a = i * math.pi / 6;
        final d = Offset(math.sin(a), -math.cos(a));
        canvas.drawLine(c + d * (r0 - 4.5), c + d * (r0 + 4.5), p);
      }
    }

    // tick draws itself, then disappears when the plane appears
    if (t < .475) {
      final op = _kf(t, [0, .45, .475], [1, 1, 0]);
      final sc = _kf(t, [0, .45, .475], [1, 1, .5]);
      final prog = t < .04 ? .6 + .4 * t / .04 : 1.0;
      final path = Path()
        ..moveTo(-10.2, .85)
        ..lineTo(-3.4, 7.6)
        ..lineTo(10.2, -7.6);
      final m = path.computeMetrics().first;
      canvas.save();
      canvas.translate(c.dx, c.dy);
      canvas.scale(sc);
      canvas.drawPath(
        m.extractPath(0, m.length * prog),
        Paint()
          ..color = Colors.white.withOpacity(op)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 4.2
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round,
      );
      canvas.restore();
    }

    // paper plane: white in the circle, green once it flies out
    if (t > .465 && t < .86) {
      const at = [.465, .475, .58, .61, .64, .68, .72, .78, .84, .86];
      final op = _kf(t, at, [0, 1, 1, 1, 1, 1, 1, 1, 1, 0]);
      final dx = _kf(t, at, [0, 0, -3, 0, 14, 34, 40, 26, 6, 4]);
      final dy = _kf(t, at, [0, 0, 3, 0, -16, -32, 6, 38, 56, 60]);
      final sc = _kf(t, at, [.6, 1, .92, .9, 1.05, 1.1, .92, .66, .36, .2]);
      final rot = _kf(t, at, [0, 0, -14, -18, 10, 28, 95, 150, 185, 190]);
      final col = t < .58
          ? Colors.white
          : t < .61
              ? Color.lerp(Colors.white, ghost, (t - .58) / .03)!
              : t < .64
                  ? Color.lerp(ghost, green, (t - .61) / .03)!
                  : green;
      final paint = Paint()..color = col.withOpacity(op);
      canvas.save();
      canvas.translate(c.dx + dx, c.dy + dy);
      canvas.rotate(rot * math.pi / 180);
      canvas.scale(sc * 40 / 24);
      canvas.translate(-12, -12);
      canvas.drawPath(
        Path()
          ..moveTo(21.5, 2.6)
          ..lineTo(3.3, 9.9)
          ..lineTo(9.6, 12.4)
          ..close(),
        paint,
      );
      canvas.drawPath(
        Path()
          ..moveTo(21.5, 2.6)
          ..lineTo(10.9, 13.6)
          ..lineTo(13.9, 20.4)
          ..close(),
        paint,
      );
      canvas.restore();
    }

    // little white dot inside the shrinking circle
    if (t > .85) {
      final op = _kf(t, [.85, .875, .96, .99, 1], [0, 1, 1, 0, 0]);
      canvas.drawCircle(c, 3, Paint()..color = Colors.white.withOpacity(op));
    }
  }

  @override
  bool shouldRepaint(covariant _SentPainter old) => old.t != t;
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
        "message" => trim($_POST["message"] ?? ""),
        // full link of this page, shown as "Source page" in the email
        "pageUrl" => (isset($_SERVER["HTTPS"]) && $_SERVER["HTTPS"] !== "off" ? "https" : "http")
            . "://" . $_SERVER["HTTP_HOST"] . $_SERVER["REQUEST_URI"]
    ]);
    $res = "";
    $code = 0;
    $netErr = "";

    if (function_exists("curl_init")) {
        $ch = curl_init("${url}");
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPHEADER => ["Content-Type: application/json", "x-api-key: ${key}"],
            CURLOPT_POSTFIELDS => $payload,
            CURLOPT_TIMEOUT => 20
        ]);
        $res = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $netErr = curl_error($ch);
        curl_close($ch);
    } elseif (ini_get("allow_url_fopen")) {
        $ctx = stream_context_create([
            "http" => [
                "method" => "POST",
                "header" => "Content-Type: application/json\r\nx-api-key: ${key}\r\n",
                "content" => $payload,
                "timeout" => 20,
                "ignore_errors" => true
            ]
        ]);
        $res = @file_get_contents("${url}", false, $ctx);
        if ($res === false) {
            $netErr = "Could not reach Email Sender (enable php-curl or openssl extension).";
        } elseif (!empty($http_response_header[0]) && preg_match("/\s(\d{3})\s/", $http_response_header[0], $m)) {
            $code = (int) $m[1];
        }
    } else {
        $netErr = "PHP server needs either the php-curl extension or allow_url_fopen enabled.";
    }

    $json = json_decode($res ?: "{}", true);
    if ($netErr) $error = $netErr;
    elseif ($code >= 200 && $code < 300) $sent = true;
    else $error = $json["message"] ?? ("Failed to send (HTTP " . $code . ")");
}
?>
${isPage ? `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact Us</title>${bodyCss}</head><body style="margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f7ff;">` : bodyCss}
<form method="POST" class="es-form <?= $sent ? 'is-sent' : '' ?>"${themeAttr} onsubmit="this.classList.add('is-busy')">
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
    <button class="es-btn" type="submit">Send message ${PLANE}</button>
  </div>
${donePopup({ again: 'onclick="this.closest(\'form\').classList.remove(\'is-sent\')"', pad: "  " })}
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
                    # full link of this page, shown as "Source page" in the email
                    "pageUrl": request.build_absolute_uri(),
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
# <form method="post" class="es-form {% if sent %}is-sent{% endif %}" onsubmit="this.classList.add('is-busy')">
#   {% csrf_token %}
#   {% if error %}<div class="es-msg show">{{ error }}</div>{% endif %}
#   ...name / email / subject / message fields...
#   <button class="es-btn" type="submit">Send message ${PLANE}</button>
${donePopup({ again: 'onclick="this.closest(\'form\').classList.remove(\'is-sent\')"', pad: "#   " })}
# </form>`;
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
            # pageUrl = full link of the page the visitor used ("Source page" in the email)
            json={**request.form.to_dict(), "pageUrl": request.form.get("pageUrl") or request.referrer or request.url},
            timeout=20,
        )
        return (r.json(), r.status_code)
    return render_template_string(TEMPLATE)

if __name__ == "__main__":
    app.run(debug=True)`;
    }

    // ==================== BACKEND / SERVER-SIDE SNIPPETS ====================
    if (tab === "node") {
        return `// Node.js + Express: your page posts to this route, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
import express from "express";

const app = express();
app.use(express.json());

app.post("/api/contact", async (req, res) => {
  const r = await fetch("${url}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.EMAIL_SENDER_KEY || "${key}",
      "x-page-url": req.body.pageUrl || req.get("referer") || ""
    },
    body: JSON.stringify(req.body)
  });
  const data = await r.json().catch(() => ({}));
  res.status(r.status).json(data);
});

app.listen(3000);`;
    }

    if (tab === "bun") {
        return `// Bun: your page posts to this route, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
Bun.serve({
  port: 3000,
  async fetch(req) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/api/contact") {
      return new Response("Not found", { status: 404 });
    }
    const body = await req.json();
    const r = await fetch("${url}", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": Bun.env.EMAIL_SENDER_KEY ?? "${key}",
        "x-page-url": body.pageUrl ?? req.headers.get("referer") ?? ""
      },
      body: JSON.stringify(body)
    });
    return new Response(await r.text(), {
      status: r.status,
      headers: { "Content-Type": "application/json" }
    });
  }
});`;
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
            # the page your visitor used ("Source page" in the email)
            "pageUrl": payload.get("pageUrl") or request.referrer or "",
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
    # the page your visitor used ("Source page" in the email)
    body["pageUrl"] = body.get("pageUrl") or request.META.get("HTTP_REFERER", "")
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
from typing import Optional
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, EmailStr

app = FastAPI()

class ContactPayload(BaseModel):
    name: str
    email: EmailStr
    subject: str
    message: str
    pageUrl: Optional[str] = None  # full link of the page the visitor used

@app.post("/api/contact")
async def send_contact(payload: ContactPayload, request: Request):
    data_in = payload.model_dump()
    # "Source page" in the email: the page link, or the Referer the browser sent
    data_in["pageUrl"] = data_in.get("pageUrl") or request.headers.get("referer", "")
    async with httpx.AsyncClient(timeout=20) as client:
        r = await client.post(
            "${url}",
            headers={"x-api-key": os.getenv("EMAIL_SENDER_KEY", "${key}")},
            json=data_in,
        )
    data = r.json() if r.content else {}
    if not r.is_success:
        raise HTTPException(status_code=r.status_code, detail=data.get("message", "Send failed"))
    return data`;
    }

    if (tab === "php") {
        return `<?php
// PHP (cURL) - contact.php: your page posts here, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
$input = json_decode(file_get_contents("php://input"), true) ?: $_POST;
$pageUrl = $input["pageUrl"] ?? ($_SERVER["HTTP_REFERER"] ?? "");
$pageUrl = str_replace(["\\r", "\\n"], "", $pageUrl);

$apiKey = getenv("EMAIL_SENDER_KEY") ?: "${key}";
$bodyJson = json_encode($input);
$response = "";
$status = 502;

if (function_exists("curl_init")) {
    $ch = curl_init("${url}");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            "Content-Type: application/json",
            "x-api-key: " . $apiKey,
            "x-page-url: " . $pageUrl
        ],
        CURLOPT_POSTFIELDS => $bodyJson,
        CURLOPT_TIMEOUT => 20
    ]);
    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE) ?: 502;
    curl_close($ch);
} elseif (ini_get("allow_url_fopen")) {
    $ctx = stream_context_create([
        "http" => [
            "method" => "POST",
            "header" => "Content-Type: application/json\r\nx-api-key: " . $apiKey . "\r\nx-page-url: " . $pageUrl . "\r\n",
            "content" => $bodyJson,
            "timeout" => 20,
            "ignore_errors" => true
        ]
    ]);
    $res = @file_get_contents("${url}", false, $ctx);
    if ($res !== false) {
        $response = $res;
        if (!empty($http_response_header[0]) && preg_match("/\s(\d{3})\s/", $http_response_header[0], $m)) {
            $status = (int) $m[1];
        }
    }
}

http_response_code($status);
header("Content-Type: application/json");
echo $response ?: '{"message":"Could not reach Email Sender"}';`;
    }

    if (tab === "go") {
        return `package main

import (
	"bytes"
	"io"
	"net/http"
	"os"
)

// Your page posts to /api/contact, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
func contact(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(r.Body)
	key := os.Getenv("EMAIL_SENDER_KEY")
	if key == "" {
		key = "${key}"
	}

	req, _ := http.NewRequest("POST", "${url}", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-api-key", key)
	req.Header.Set("x-page-url", r.Referer())

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		http.Error(w, "Could not reach Email Sender", http.StatusBadGateway)
		return
	}
	defer resp.Body.Close()

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(resp.StatusCode)
	io.Copy(w, resp.Body)
}

func main() {
	http.HandleFunc("/api/contact", contact)
	http.ListenAndServe(":3000", nil)
}`;
    }

    if (tab === "rust") {
        return `// Rust (axum + reqwest). Cargo.toml:
//   axum = "0.7"
//   tokio = { version = "1", features = ["full"] }
//   reqwest = "0.12"
//
// Your page posts to /api/contact, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
use axum::{body::Bytes, http::{HeaderMap, StatusCode}, routing::post, Router};

async fn contact(headers: HeaderMap, body: Bytes) -> (StatusCode, String) {
    let api_key = std::env::var("EMAIL_SENDER_KEY").unwrap_or_else(|_| "${key}".into());
    let page = headers.get("referer").and_then(|v| v.to_str().ok()).unwrap_or("");

    let res = reqwest::Client::new()
        .post("${url}")
        .header("content-type", "application/json")
        .header("x-api-key", api_key)
        .header("x-page-url", page)
        .body(body)
        .send()
        .await;

    match res {
        Ok(r) => {
            let status = StatusCode::from_u16(r.status().as_u16()).unwrap_or(StatusCode::BAD_GATEWAY);
            (status, r.text().await.unwrap_or_default())
        }
        Err(_) => (StatusCode::BAD_GATEWAY, "Could not reach Email Sender".into()),
    }
}

#[tokio::main]
async fn main() {
    let app = Router::new().route("/api/contact", post(contact));
    let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}`;
    }

    if (tab === "java") {
        return `import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;

// Your page posts to /api/contact, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
public class SendMail {
    public static void main(String[] args) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        String apiKey = System.getenv().getOrDefault("EMAIL_SENDER_KEY", "${key}");
        HttpServer server = HttpServer.create(new InetSocketAddress(3000), 0);

        server.createContext("/api/contact", ex -> {
            String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String page = ex.getRequestHeaders().getFirst("Referer");

            HttpRequest req = HttpRequest.newBuilder(URI.create("${url}"))
                .header("Content-Type", "application/json")
                .header("x-api-key", apiKey)
                .header("x-page-url", page == null ? "" : page)
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
            try {
                HttpResponse<String> res = client.send(req, HttpResponse.BodyHandlers.ofString());
                byte[] out = res.body().getBytes(StandardCharsets.UTF_8);
                ex.getResponseHeaders().add("Content-Type", "application/json");
                ex.sendResponseHeaders(res.statusCode(), out.length);
                ex.getResponseBody().write(out);
            } catch (Exception e) {
                ex.sendResponseHeaders(502, -1);
            }
            ex.close();
        });
        server.start();
    }
}`;
    }

    if (tab === "kotlin") {
        return `// Kotlin (Ktor server + Ktor client)
// Your page posts to /api/contact, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
import io.ktor.client.*
import io.ktor.client.engine.cio.*
import io.ktor.client.request.*
import io.ktor.client.statement.*
import io.ktor.http.*
import io.ktor.server.engine.*
import io.ktor.server.netty.*
import io.ktor.server.request.*
import io.ktor.server.response.*
import io.ktor.server.routing.*

val client = HttpClient(CIO)

fun main() {
    embeddedServer(Netty, port = 3000) {
        routing {
            post("/api/contact") {
                val body = call.receiveText()
                val res: HttpResponse = client.post("${url}") {
                    contentType(ContentType.Application.Json)
                    header("x-api-key", System.getenv("EMAIL_SENDER_KEY") ?: "${key}")
                    header("x-page-url", call.request.header(HttpHeaders.Referrer) ?: "")
                    setBody(body)
                }
                call.respondText(res.bodyAsText(), ContentType.Application.Json, res.status)
            }
        }
    }.start(wait = true)
}`;
    }

    if (tab === "csharp") {
        return `// C# (.NET 8 minimal API)
// Your page posts to /api/contact, the API key stays private.
// The visitor's page ("Source page" in the email) is picked up automatically.
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var http = new HttpClient();

app.MapPost("/api/contact", async (HttpRequest request) =>
{
    using var content = new StreamContent(request.Body);
    content.Headers.ContentType = new("application/json");

    using var msg = new HttpRequestMessage(HttpMethod.Post, "${url}") { Content = content };
    msg.Headers.Add("x-api-key", Environment.GetEnvironmentVariable("EMAIL_SENDER_KEY") ?? "${key}");
    msg.Headers.TryAddWithoutValidation("x-page-url", request.Headers.Referer.ToString());

    var res = await http.SendAsync(msg);
    var text = await res.Content.ReadAsStringAsync();
    return Results.Content(text, "application/json", System.Text.Encoding.UTF8, (int)res.StatusCode);
});

app.Run("http://localhost:3000");`;
    }

    if (tab === "ruby") {
        return `# Ruby (Sinatra)
# Your page posts to /api/contact, the API key stays private.
# The visitor's page ("Source page" in the email) is picked up automatically.
require "sinatra"
require "net/http"

post "/api/contact" do
  uri = URI("${url}")
  req = Net::HTTP::Post.new(uri, {
    "Content-Type" => "application/json",
    "x-api-key" => ENV.fetch("EMAIL_SENDER_KEY", "${key}"),
    "x-page-url" => request.referer.to_s
  })
  req.body = request.body.read

  res = Net::HTTP.start(uri.hostname, uri.port, use_ssl: uri.scheme == "https") { |http| http.request(req) }
  status res.code.to_i
  content_type :json
  res.body
end`;
    }

    if (tab === "elixir") {
        return `# Elixir (Plug + Req). mix.exs deps:
#   {:plug_cowboy, "~> 2.7"}, {:req, "~> 0.5"}, {:jason, "~> 1.4"}
#
# Your page posts to /api/contact, the API key stays private.
# The visitor's page ("Source page" in the email) is picked up automatically.
defmodule ContactRouter do
  use Plug.Router

  plug Plug.Parsers, parsers: [:json], json_decoder: Jason
  plug :match
  plug :dispatch

  post "/api/contact" do
    referer = conn |> get_req_header("referer") |> List.first() || ""
    page = Map.get(conn.body_params, "pageUrl") || referer

    case Req.post("${url}",
           headers: [
             {"x-api-key", System.get_env("EMAIL_SENDER_KEY", "${key}")},
             {"x-page-url", page}
           ],
           json: conn.body_params
         ) do
      {:ok, %{status: status, body: body}} ->
        conn |> put_resp_content_type("application/json") |> send_resp(status, Jason.encode!(body))

      {:error, _} ->
        send_resp(conn, 502, ~s({"message":"Could not reach Email Sender"}))
    end
  end

  match _ do
    send_resp(conn, 404, "Not found")
  end
end

# Start it: Plug.Cowboy.http(ContactRouter, [], port: 3000)`;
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
