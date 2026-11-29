import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Grid,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const ROLE_BADGE_STYLES: Record<string, string> = {
  admin: "bg-indigo-100 text-indigo-800 border-indigo-200",
  auditor: "bg-amber-100 text-amber-800 border-amber-200",
  technician: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const navItems = [
    { to: "/", label: "Warehouse Map", icon: Grid, visible: true },
    { to: "/shuttle", label: "Shuttle Status", icon: Bot, visible: true },
    {
      to: "/auditor",
      label: "Auditor Dashboard",
      icon: BarChart3,
      visible: user.role === "admin" || user.role === "auditor",
    },
    {
      to: "/users",
      label: "User Admin",
      icon: Users,
      visible: user.role === "admin",
    },
  ].filter((item) => item.visible);

  const handleLogout = () => {
    logout();
    toast.success("Signed out successfully.");
    navigate("/login");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-slate-900 text-white"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center">
              <Warehouse className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-slate-900 tracking-tight">GridFlow WMS</span>
              <span className="hidden sm:inline-block ml-2 text-xs text-slate-500">
                5×5 Floor Control
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.to === "/"} className={linkClass}>
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-slate-800">{user.username}</span>
              <span
                className={`px-2 py-0.5 text-xs font-semibold uppercase rounded-full border ${
                  ROLE_BADGE_STYLES[user.role] ?? "bg-slate-100 text-slate-700"
                }`}
              >
                {user.role}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className={linkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium text-slate-800">{user.username}</span>
                <span
                  className={`px-2 py-0.5 text-xs font-semibold uppercase rounded-full border ${
                    ROLE_BADGE_STYLES[user.role] ?? "bg-slate-100 text-slate-700"
                  }`}
                >
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}
