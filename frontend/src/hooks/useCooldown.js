import { useCallback, useEffect, useState } from "react";

// For 30-second resend cooldown: counts down every second based on endAt (ms)
export default function useCooldown(initialSeconds = 0) {
    const [endAt, setEndAt] = useState(
        () => Date.now() + initialSeconds * 1000
    );
    const [left, setLeft] = useState(initialSeconds);

    useEffect(() => {
        const tick = () =>
            setLeft(Math.max(0, Math.ceil((endAt - Date.now()) / 1000)));
        tick();
        const id = setInterval(tick, 500);
        return () => clearInterval(id);
    }, [endAt]);

    const start = useCallback(
        seconds => setEndAt(Date.now() + seconds * 1000),
        []
    );
    return [left, start];
}
