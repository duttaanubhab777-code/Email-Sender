import { useCallback, useEffect, useState } from "react";
import {
    canPromptInstall,
    isIOSDevice,
    isStandaloneApp,
    promptInstall,
    subscribeInstall
} from "../lib/pwa";

// Installation state: is the app installed, can it be installed with one tap, or must it be installed manually on iPhone?
export default function useInstall() {
    const read = () => ({
        installed: isStandaloneApp(),
        canInstall: canPromptInstall(),
        ios: isIOSDevice() && !isStandaloneApp()
    });
    const [state, setState] = useState(read);

    useEffect(() => {
        const update = () => setState(read());
        const off = subscribeInstall(update);
        const mq = window.matchMedia?.("(display-mode: standalone)");
        mq?.addEventListener?.("change", update);
        return () => {
            off();
            mq?.removeEventListener?.("change", update);
        };
    }, []);

    const install = useCallback(async () => {
        const outcome = await promptInstall();
        setState(read());
        return outcome;
    }, []);

    return { ...state, install };
}
