import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicRoute from "./components/PublicRoute";
import AdminRoute from "./components/AdminRoute";
import ConsoleLayout from "./components/ConsoleLayout";
import SystemWatcher from "./components/SystemWatcher";
import Login from "./features/auth/Login";
import Register from "./features/auth/Register";
import VerifyRegister from "./features/auth/VerifyRegister";
import ForgotPassword from "./features/auth/ForgotPassword";
import ResetPassword from "./features/auth/ResetPassword";
import Dashboard from "./features/dashboard/Dashboard";
import UserProfile from "./features/profile/UserProfile";
import ApiKeys from "./features/apikeys/ApiKeys";
import MailSend from "./features/mail/MailSend";
import OtpStudio from "./features/otp/OtpStudio";
import AdminDashboard from "./features/admin/AdminDashboard";
import AdminEmailAnalytics from "./features/admin/AdminEmailAnalytics";
import AdminUsers from "./features/admin/AdminUsers";
import CreateAdmin from "./features/admin/CreateAdmin";
import Broadcast from "./features/admin/Broadcast";
import AdminDirectory from "./features/admin/AdminDirectory";
import Approvals from "./features/approvals/Approvals";
import KillSwitch from "./features/killswitch/KillSwitch";
import SystemStatus from "./features/system/SystemStatus";
import Notifications from "./features/notifications/Notifications";
import DocsReader from "./features/docs/DocsReader";
import NotFound from "./features/notfound/NotFound";

// Frontend routes map directly to the corresponding backend API paths:
//   /api/v1/users/...      -> /users/...
//   /api/v1/apiKeys/all    -> /apiKeys/all
//   /api/v1/mail/send      -> /mail/send
//   /api/v1/admin/...      -> /admin/...
//   /api/v1/approvals      -> /approvals
//   /api/v1/kill-switch    -> /kill-switch
//   /api/v1/system/status  -> /system/status
function App() {
    return (
        <>
            {/* Redirects every page to /system/status while the kill switch is active. */}
            <SystemWatcher />
            <Routes>
                {/* Public routes, whether or not the user is logged in. */}
                <Route path="/system/status" element={<SystemStatus />} />
                <Route path="/guide" element={<DocsReader defaultBook="main" />} />
                <Route path="/guide/:book" element={<DocsReader />} />

                {/* Routes available only to logged-out users. */}
                <Route element={<PublicRoute />}>
                    <Route path="/users/login" element={<Login />} />
                    <Route path="/users/register" element={<Register />} />
                    <Route
                        path="/users/register/verify"
                        element={<VerifyRegister />}
                    />
                    <Route
                        path="/users/forgot-password"
                        element={<ForgotPassword />}
                    />
                    <Route
                        path="/users/forgot-password/reset"
                        element={<ResetPassword />}
                    />
                </Route>

                {/* Routes available only to logged-in users (sidebar, top bar, and mobile tab bar). */}
                <Route element={<ProtectedRoute />}>
                    <Route element={<ConsoleLayout />}>
                        <Route
                            path="/users/dashboard"
                            element={<Dashboard />}
                        />
                        <Route
                            path="/users/current-user"
                            element={<UserProfile />}
                        />
                        <Route path="/apiKeys/all" element={<ApiKeys />} />
                        <Route path="/mail/send" element={<MailSend />} />
                        <Route path="/otp-studio" element={<OtpStudio />} />
                        <Route
                            path="/notifications"
                            element={<Notifications />}
                        />

                        {/* Routes available only to Admins and Super Admins. */}
                        <Route element={<AdminRoute />}>
                            <Route
                                path="/admin"
                                element={<Navigate to="/admin/stats" replace />}
                            />
                            <Route
                                path="/admin/stats"
                                element={<AdminDashboard />}
                            />
                            <Route
                                path="/admin/email-analytics"
                                element={<AdminEmailAnalytics />}
                            />
                            <Route
                                path="/admin/users"
                                element={<AdminUsers />}
                            />
                            <Route
                                path="/admin/directory"
                                element={<AdminDirectory />}
                            />
                            <Route
                                path="/admin/broadcast"
                                element={<Broadcast />}
                            />
                            <Route
                                path="/admin/create-admin"
                                element={<CreateAdmin />}
                            />
                            <Route path="/approvals" element={<Approvals />} />
                            <Route
                                path="/kill-switch"
                                element={<KillSwitch />}
                            />
                        </Route>
                    </Route>
                </Route>

                {/* Keep legacy links and bookmarks working. */}
                <Route
                    path="/"
                    element={<Navigate to="/users/dashboard" replace />}
                />
                <Route
                    path="/login"
                    element={<Navigate to="/users/login" replace />}
                />
                <Route
                    path="/register"
                    element={<Navigate to="/users/register" replace />}
                />
                <Route
                    path="/dashboard"
                    element={<Navigate to="/users/dashboard" replace />}
                />
                <Route
                    path="/profile"
                    element={<Navigate to="/users/current-user" replace />}
                />

                <Route path="*" element={<NotFound />} />
            </Routes>
        </>
    );
}

export default App;
