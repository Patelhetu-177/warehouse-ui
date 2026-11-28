import { useEffect, useMemo, useState } from "react";
import { AlertCircle, BarChart3, Boxes, CheckCircle2, Info, Search } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { apiRequest, ApiError } from "../lib/api";
import { getCached, setCached } from "../lib/cache";
import type { AuditorDashboardResponse } from "../lib/types";

export function AuditorDashboardPage() {
  const [data, setData] = useState<AuditorDashboardResponse | null>(() =>
    getCached<AuditorDashboardResponse>("auditor_dashboard")
  );
  const [loading, setLoading] = useState(() => !getCached("auditor_dashboard"));
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    apiRequest<AuditorDashboardResponse>("/api/auditor/dashboard/")
      .then((res) => {
        setData(res);
        setCached("auditor_dashboard", res);
      })
      .catch((err) => {
        if (!getCached("auditor_dashboard")) {
          setError(err instanceof ApiError ? err.message : "Failed to load auditor dashboard.");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredPallets = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!data) return [];
    if (!q) return data.pallets;
    return data.pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.item_name.toLowerCase().includes(q) ||
        p.location_code.toLowerCase().includes(q)
    );
  }, [data, query]);

  if (loading) {
    return <LoadingSpinner label="Loading auditor dashboard..." />;
  }

  if (error || !data) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
      >
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
        <span>{error ?? "Dashboard data unavailable."}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Auditor Dashboard</h1>
        <p className="text-sm text-slate-500">
          Current storage capacity, 7-day occupancy history, and pallet inspection.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Occupied Storage</span>
            <Boxes className="w-5 h-5 text-rose-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900" data-testid="auditor-occupied">
            {data.summary.occupied_count}
            <span className="text-base font-normal text-slate-500">
              {" "}
              / {data.summary.total_storage}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {data.summary.occupancy_rate ?? 0}% utilization
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Free Capacity</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900" data-testid="auditor-free">
            {data.summary.free_count}
            <span className="text-base font-normal text-slate-500">
              {" "}
              / {data.summary.total_storage}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Available storage bays</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>Active Pallets</span>
            <BarChart3 className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{data.pallets.length}</div>
          <p className="mt-1 text-xs text-slate-500">Transfer point A1 excluded from stock</p>
        </div>
      </div>

      {/* 7-Day Occupancy vs Free Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              7-Day Occupancy &amp; Free Capacity
            </h2>
            <p className="text-xs text-slate-500">Daily storage utilization over the past 7 days</p>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.history} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 24]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied_count" name="Occupied Bays" fill="#e11d48" radius={[4, 4, 0, 0]} />
              <Bar dataKey="free_count" name="Free Bays" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
          <Info className="w-4 h-4 mt-0.5 shrink-0 text-slate-500" />
          <span>{data.history_definition}</span>
        </div>
      </div>

      {/* Pallet Inspection Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Current Stored Pallets</h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by location, pallet, barcode..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Pallet #</th>
                <th className="py-2.5 px-3">Barcode</th>
                <th className="py-2.5 px-3">Item / Product</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3">Loaded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPallets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">
                    No matching pallets in storage.
                  </td>
                </tr>
              ) : (
                filteredPallets.map((pallet) => (
                  <tr key={pallet.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {pallet.location_code}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">
                      {pallet.pallet_number}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600">{pallet.barcode}</td>
                    <td className="py-2.5 px-3 text-slate-800">{pallet.item_name}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-900">
                      {pallet.quantity}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      {pallet.loaded_by_username ?? "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
