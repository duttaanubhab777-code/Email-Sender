// PWA: browser-side functionality for installing the site as an app.
// The beforeinstallprompt event can fire early, so this file is imported first in main.jsx.

let deferred = null;
const listeners = new Set();
const emit = () => listeners.forEach(fn => fn());

if (typeof window !== "undefined") {
    window.addEventListener("beforeinstallprompt", e => {
        e.preventDefault(); // Prevent the browser's mini prompt so the app can display its own install button.
        deferred = e;
        emit();
    });
    window.addEventListener("appinstalled", () => {
        deferred = null;
        emit();
    });
}

export const isStandaloneApp = () =>
    typeof window !== "undefined" &&
    (window.matchMedia?.("(display-mode: standalone)").matches ||
        window.matchMedia?.("(display-mode: minimal-ui)").matches ||
        navigator.standalone === true);

export const isIOSDevice = () =>
    typeof navigator !== "undefined" &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

export const canPromptInstall = () => !!deferred;

export function subscribeInstall(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

// Opens the browser's install dialog after the user clicks the button. Returns: "accepted" | "dismissed" | "unavailable".
export async function promptInstall() {
    if (!deferred) return "unavailable";
    const ev = deferred;
    deferred = null;
    emit();
    try {
        await ev.prompt();
        const choice = await ev.userChoice;
        return choice?.outcome || "dismissed";
    } catch {
        return "dismissed";
    }
}
