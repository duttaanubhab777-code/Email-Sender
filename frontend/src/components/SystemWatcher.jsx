import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getSystemStatus } from "../services/api";

// Redirects from any page to /system/status when kill switch is active (via polling or 503)
export default function SystemWatcher() {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const pathRef = useRef(pathname);
    pathRef.current = pathname;

    useEffect(() => {
        const go = () => {
            if (!pathRef.current.startsWith("/system/status"))
                navigate("/system/status", { replace: true });
        };
        const check = async () => {
            if (document.hidden) return;
            try {
                const s = await getSystemStatus();
                if (s?.active) go();
            } catch {
                /* Server unreachable — stay silent */
            }
        };
        check();
        const id = setInterval(check, 15000);
        window.addEventListener("es:kill", go);
        return () => {
            clearInterval(id);
            window.removeEventListener("es:kill", go);
        };
    }, [navigate]);

    return null;
}
