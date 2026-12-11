import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useRef,
    useState
} from "react";
import Icon from "./Icons";

const ToastContext = createContext(null);
let uid = 0;
const ICONS = { success: "check", error: "x", info: "info", warning: "alert" };

// A toast styled like MongoDB's "You have successfully logged out." banner.
//  • opts.key   — A new toast with the same key replaces the previous one, preventing a stack of repeated taps.
//  • opts.title — Optional bold title.
//  • A countdown bar appears at the bottom; tap the toast to dismiss it.
export function ToastProvider({ children }) {
    const [items, setItems] = useState([]);
    const timers = useRef(new Map());

    const remove = useCallback(id => {
        setItems(list =>
            list.map(t => (t.id === id ? { ...t, leaving: true } : t))
        );
        setTimeout(() => setItems(list => list.filter(t => t.id !== id)), 220);
        clearTimeout(timers.current.get(id));
        timers.current.delete(id);
    }, []);

    const push = useCallback(
        (message, type = "info", ms = 4200, opts = {}) => {
            const id = ++uid;
            const { key, title } = opts;
            setItems(list => {
                const base = key ? list.filter(t => t.key !== key) : list;
                return [...base.slice(-3), { id, message, type, ms, key, title }];
            });
            timers.current.set(
                id,
                setTimeout(() => remove(id), ms)
            );
        },
        [remove]
    );

    const api = useMemo(
        () => ({
            success: (m, o) => push(m, "success", 4200, o),
            error: (m, o) => push(m, "error", 6000, o),
            info: (m, o) => push(m, "info", 4200, o),
            warning: (m, o) => push(m, "warning", 5500, o),
            // Brief "selected" feedback: appears and fades quickly, stacking on top of each other
            tap: m => push(m, "success", 1900, { key: "tap" })
        }),
        [push]
    );

    return (
        <ToastContext.Provider value={api}>
            {children}
            <div className="toast-stack" role="status" aria-live="polite">
                {items.map(t => (
                    <div
                        key={t.id}
                        className={`toast toast-${t.type} ${t.leaving ? "leaving" : ""}`}
                        style={{ "--ms": `${t.ms}ms` }}
                        onClick={() => remove(t.id)}
                    >
                        <span className="toast-ic">
                            <Icon
                                name={ICONS[t.type]}
                                size={13}
                                strokeWidth={3}
                            />
                        </span>
                        <span className="toast-msg">
                            {t.title && <b className="toast-title">{t.title}</b>}
                            {t.message}
                        </span>
                        <button
                            className="toast-x"
                            onClick={e => {
                                e.stopPropagation();
                                remove(t.id);
                            }}
                            aria-label="Dismiss"
                        >
                            <Icon name="x" size={15} />
                        </button>
                        <i className="toast-timer" aria-hidden="true" />
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
    return ctx;
}
