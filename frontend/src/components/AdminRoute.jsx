import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// UI-level guard. Actual authorization is enforced by the backend's verifyAdmin / verifySuperAdmin middleware.
export default function AdminRoute() {
    const { user } = useAuth();
    if (user?.role !== "admin")
        return <Navigate to="/users/dashboard" replace />;
    return <Outlet />;
}
