import "./lib/pwa"; // beforeinstallprompt ইভেন্ট ধরতে সবার আগে
import { initPerf } from "./lib/perf"; // ডিভাইস ধীর হলে ভারী ইফেক্ট নিজে থেকে বন্ধ
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/index.css"; // design tokens + shared primitives (button, form, card, modal ...)
import "./styles/app.css"; // console layout + page styles (shell, auth, dashboard, admin, kill switch ...)
import "./styles/extra.css"; // blue + orange polish: animated backdrop, loader, watermark
import "./styles/code.css"; // VS Code Dark+/Light+ colours for code boxes (must come after extra.css)
import "./styles/gradient-theme.css"; // blue↔orange gradients, status colours, red notifications + kill switch, graph + quota ring
import "./styles/polish.css"; // green = right / red = wrong everywhere, code-box expand, docs links
import "./styles/console-ux.css"; // navigation, command palette, mobile sheet, smart cards, motion + perf tuning
import "./styles/Admin.css"; // redesigned Admin Panel UI/UX + Analytics charts
import "./styles/popups.css"; // popup picker, richer toasts, coloured menu bar
import "./styles/whatsapp-tick.css"; // WhatsApp-style ticks / switches everywhere (must stay last)
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./components/Toast";
import { ThemeProvider } from "./context/ThemeContext";
import { BrowserRouter } from "react-router-dom";
import { registerSW } from "./lib/push";
import Backdrop from "./components/Backdrop";

initPerf();

ReactDOM.createRoot(document.getElementById("root")).render(
    <React.StrictMode>
        <BrowserRouter>
            <ThemeProvider>
                <ToastProvider>
                    <AuthProvider>
                        <Backdrop />
                        <App />
                    </AuthProvider>
                </ToastProvider>
            </ThemeProvider>
        </BrowserRouter>
    </React.StrictMode>
);

// PWA: service worker চালু (install + offline + push) — লগইন পেজেও দরকার, তাই একদম শুরুতে
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => registerSW());
}
