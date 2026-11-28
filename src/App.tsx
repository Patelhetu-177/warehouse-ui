import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { Layout } from "./components/Layout";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { AuditorDashboardPage } from "./pages/AuditorDashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { ShuttleStatusPage } from "./pages/ShuttleStatusPage";
import { WarehouseMapPage } from "./pages/WarehouseMapPage";
import type { UserRole } from "./lib/types";

function RequireAuth({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Loading session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }
  return <Layout>{children}</Layout>;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <RequireAuth>
                <WarehouseMapPage />
              </RequireAuth>
            }
          />
          <Route
            path="/shuttle"
            element={
              <RequireAuth>
                <ShuttleStatusPage />
              </RequireAuth>
            }
          />
          <Route
            path="/auditor"
            element={
              <RequireAuth allowedRoles={["admin", "auditor"]}>
                <AuditorDashboardPage />
              </RequireAuth>
            }
          />
          <Route
            path="/users"
            element={
              <RequireAuth allowedRoles={["admin"]}>
                <AdminUsersPage />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  );
}

export default App;
