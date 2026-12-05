// =========================================================================
// Email Sender × Sync — Shared Docs Interactive Controller
// =========================================================================

// Optional: paste your Email Sender API key here to activate the built-in
// Contact Form on this docs site (posts to email-sender-vercel-receiver).
const CONTACT_FORM_API_KEY = "";
const CONTACT_RECEIVER_URL = "https://email-sender-vercel-receiver.vercel.app/api/v1/mail/send";

(() => {
    const root = document.documentElement;
    const themeBtn = document.getElementById("themeToggle");
    const menuBtn = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const searchInput = document.getElementById("docSearch");
    const searchResults = document.getElementById("searchResults");

    // 1. Theme persistence
    const savedTheme = localStorage.getItem("docs_theme") || "dark";
    root.setAttribute("data-theme", savedTheme);
    const updateThemeLabel = () => {
        if (!themeBtn) return;
        const isLight = root.getAttribute("data-theme") === "light";
        themeBtn.textContent = isLight ? "🌙 Dark" : "☀️ Light";
    };
    updateThemeLabel();
    themeBtn?.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
        root.setAttribute("data-theme", next);
        localStorage.setItem("docs_theme", next);
        updateThemeLabel();
    });

    // 2. Mobile sidebar drawer
    menuBtn?.addEventListener("click", () => sidebar?.classList.toggle("open"));
    sidebar?.querySelectorAll("a.nav-link").forEach(link => {
        link.addEventListener("click", () => sidebar.classList.remove("open"));
    });

    // 3. Scroll-spy active nav
    const sections = Array.from(document.querySelectorAll("section.doc-section[id]"));
    const navLinks = Array.from(document.querySelectorAll(".sidebar a.nav-link"));
    const updateActiveNav = () => {
        let currentId = sections[0]?.id || "";
        const scrollY = window.scrollY + 110;
        for (const sec of sections) {
            if (sec.offsetTop <= scrollY) currentId = sec.id;
        }
        navLinks.forEach(a => {
            a.classList.toggle("active", a.getAttribute("href") === `#${currentId}`);
        });
    };
    window.addEventListener("scroll", updateActiveNav, { passive: true });
    updateActiveNav();

    // 4. Instant client-side search
    const index = sections.map(sec => ({
        id: sec.id,
        title: sec.querySelector("h2")?.textContent?.trim() || sec.id,
        text: sec.textContent.replace(/\s+/g, " ").trim()
    }));

    searchInput?.addEventListener("input", () => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
            searchResults.classList.remove("open");
            searchResults.innerHTML = "";
            return;
        }
        const hits = index
            .filter(item => item.title.toLowerCase().includes(q) || item.text.toLowerCase().includes(q))
            .slice(0, 8);
        if (!hits.length) {
            searchResults.innerHTML = `<div class="search-item">No matching section for "${q.replace(/</g, "&lt;")}"</div>`;
        } else {
            searchResults.innerHTML = hits
                .map(h => {
                    const pos = h.text.toLowerCase().indexOf(q);
                    const start = Math.max(0, pos - 35);
                    const snippet = h.text.slice(start, start + 110).replace(/</g, "&lt;");
                    return `<a class="search-item" href="#${h.id}"><strong>${h.title}</strong><small>...${snippet}...</small></a>`;
                })
                .join("");
        }
        searchResults.classList.add("open");
    });

    document.addEventListener("click", e => {
        if (!searchResults?.contains(e.target) && e.target !== searchInput) {
            searchResults?.classList.remove("open");
        }
    });
    searchResults?.addEventListener("click", () => {
        searchResults.classList.remove("open");
        if (searchInput) searchInput.value = "";
    });

    // 5. Code tabs & 1-click Copy buttons
    document.querySelectorAll(".code-box").forEach(box => {
        const tabs = box.querySelectorAll(".tab-btn");
        const panels = box.querySelectorAll(".tab-panel");
        tabs.forEach(btn => {
            btn.addEventListener("click", () => {
                const target = btn.dataset.tab;
                tabs.forEach(t => t.classList.toggle("active", t === btn));
                panels.forEach(p => p.classList.toggle("active", p.dataset.panel === target));
            });
        });

        const copyBtn = box.querySelector(".copy-btn");
        copyBtn?.addEventListener("click", async () => {
            const activeCode =
                box.querySelector(".tab-panel.active code") || box.querySelector("pre code");
            if (!activeCode) return;
            try {
                await navigator.clipboard.writeText(activeCode.textContent);
                const prev = copyBtn.textContent;
                copyBtn.textContent = "Copied!";
                setTimeout(() => {
                    copyBtn.textContent = prev;
                }, 1400);
            } catch {
                copyBtn.textContent = "Copy failed";
            }
        });
    });

    // 6. Built-in Contact Form (powered by Email Sender vercel-receiver)
    const contactForm = document.getElementById("docsContactForm");
    const statusEl = document.getElementById("contactStatus");
    contactForm?.addEventListener("submit", async e => {
        e.preventDefault();
        const fd = new FormData(contactForm);
        const payload = {
            name: String(fd.get("name") || "").trim(),
            email: String(fd.get("email") || "").trim(),
            subject: String(fd.get("subject") || "").trim(),
            message: String(fd.get("message") || "").trim(),
            sourceUrl: window.location.href
        };

        if (!CONTACT_FORM_API_KEY) {
            statusEl.style.color = "var(--warn)";
            statusEl.textContent =
                "Demo mode: Add your Email Sender API key in app.js (CONTACT_FORM_API_KEY) to send real messages to " +
                CONTACT_RECEIVER_URL;
            return;
        }

        statusEl.style.color = "var(--muted)";
        statusEl.textContent = "Sending message...";
        try {
            const res = await fetch(CONTACT_RECEIVER_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": CONTACT_FORM_API_KEY
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`);
            statusEl.style.color = "var(--success)";
            statusEl.textContent = "Message sent! You will receive a styled email & Sync notification.";
            contactForm.reset();
        } catch (err) {
            statusEl.style.color = "var(--danger)";
            statusEl.textContent = `Could not send: ${err.message}`;
        }
    });
})();
