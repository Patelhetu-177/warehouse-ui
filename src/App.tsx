import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Layout } from "./components/Layout";
import { LoginPage } from "./pages/LoginPage";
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

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6">
      <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      <p className="text-sm text-slate-500 mt-1">Coming in the next section.</p>
    </div>
  );
}

export function App() {
  return (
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
                <PlaceholderPage title="Shuttle Status" />
              </RequireAuth>
            }
          />
          <Route
            path="/auditor"
            element={
              <RequireAuth allowedRoles={["admin", "auditor"]}>
                <PlaceholderPage title="Auditor Dashboard" />
              </RequireAuth>
            }
          />
          <Route
            path="/users"
            element={
              <RequireAuth allowedRoles={["admin"]}>
                <PlaceholderPage title="User Administration" />
              </RequireAuth>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
