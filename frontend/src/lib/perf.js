// =====================================================
// Adaptive performance: automatically disables heavy effects on slower devices or when frame rates drop.
// When <html data-perf="lite"> is set, console-ux.css disables blur and infinite animations.
// No library is required; the decision is based on approximately one second of requestAnimationFrame measurements.
// =====================================================

const KEY = "es-perf";
const root = document.documentElement;

function apply(mode) {
    root.setAttribute("data-perf", mode);
    try {
        localStorage.setItem(KEY, mode);
    } catch {
        /* Ignore this error. */
    }
}

function weakDevice() {
    const mem = navigator.deviceMemory; // GB (Chromium)
    const cores = navigator.hardwareConcurrency;
    const saveData = navigator.connection?.saveData;
    return (mem && mem <= 3) || (cores && cores <= 4) || !!saveData;
}

export function initPerf() {
    // Switch to lite immediately if user/system prefers "reduced motion"
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        apply("lite");
        return;
    }

    let saved = null;
    try {
        saved = localStorage.getItem(KEY);
    } catch {
        /* ignore */
    }
    // Start with cached measurement if available (no flicker), then re-measure
    root.setAttribute(
        "data-perf",
        saved || (weakDevice() ? "lite" : "full")
    );

    // Frame measurement: 1.2 seconds after initial load
    let frames = 0;
    let start = 0;
    let slowStreak = 0;
    function tick(t) {
        if (!start) start = t;
        frames++;
        const dt = t - start;
        if (dt < 1200) return requestAnimationFrame(tick);
        const fps = (frames * 1000) / dt;
        slowStreak = fps < 40 ? slowStreak + 1 : 0;
        if (slowStreak >= 1) apply("lite");
        else if (fps > 54 && !weakDevice()) apply("full");
    }
    const begin = () => setTimeout(() => requestAnimationFrame(tick), 800);
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    // Measurements are unreliable while the tab is hidden, so retain the previous result when the tab becomes visible again.
}
