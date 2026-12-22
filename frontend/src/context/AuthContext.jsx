import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState
} from "react";
import { getCurrentUser, loginUser, logoutUser } from "../services/api";
import { detachDevice } from "../lib/push";
import { clearCache } from "../store";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [justLoggedOut, setJustLoggedOut] = useState(false);

    // On app startup, check the cookie to determine whether the user is logged in.
    // BUG FIX: Previously, any error (network failure or Render cold-start 502/503) set user = null and redirected to Login.
    // Now, log out only when the server explicitly returns 401/403; otherwise, wait and retry while Splash shows "server waking up".
    useEffect(() => {
        let ignore = false;
        (async () => {
            for (let attempt = 0; attempt < 6; attempt++) {
                try {
                    const u = await getCurrentUser();
                    if (!ignore) setUser(u);
                    break;
                } catch (err) {
                    if (ignore) return;
                    // 4xx = the server explicitly indicates that the user is not authenticated; log out.
                    // 5xx / network errors / 503 (server waking up) = the session may still be valid; wait and retry.
                    const definite = err?.status >= 400 && err.status < 500;
                    if (definite || attempt === 5) {
                        setUser(null);
                        break;
                    }
                    await new Promise(r => setTimeout(r, 4000));
                }
            }
            if (!ignore) setLoading(false);
        })();
        return () => {
            ignore = true;
        };
    }, []);

    const signIn = useCallback(u => {
        clearCache();
        setJustLoggedOut(false);
        setUser(u);
    }, []);

    const login = useCallback(
        async (identifier, password) => {
            const data = await loginUser(identifier, password);
            signIn(data.user);
            return data.user;
        },
        [signIn]
    );

    const logout = useCallback(async () => {
        try {
            // Disable notifications for this user on this device (stops after logout)
            await detachDevice();
            await logoutUser();
        } finally {
            clearCache();
            setJustLoggedOut(true);
            setUser(null);
        }
    }, []);

    const refreshUser = useCallback(async () => {
        const u = await getCurrentUser();
        setUser(u);
        return u;
    }, []);

    const value = useMemo(
        () => ({
            user,
            setUser,
            loading,
            login,
            logout,
            signIn,
            refreshUser,
            justLoggedOut
        }),
        [user, loading, login, logout, signIn, refreshUser, justLoggedOut]
    );
    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
}
