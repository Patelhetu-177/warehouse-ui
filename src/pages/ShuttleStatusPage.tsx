import { useEffect, useState } from "react";
import { AlertCircle, Battery, Bot, RefreshCw } from "lucide-react";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { apiRequest, ApiError } from "../lib/api";
import { getCached, setCached } from "../lib/cache";
import type { ShuttleStatus } from "../lib/types";

export function ShuttleStatusPage() {
  const [shuttle, setShuttle] = useState<ShuttleStatus | null>(() =>
    getCached<ShuttleStatus>("shuttle_status")
  );
  const [loading, setLoading] = useState(() => !getCached("shuttle_status"));
  const [error, setError] = useState<string | null>(null);

  const loadShuttle = async (force = false) => {
    if (!force && getCached("shuttle_status")) return;
    setError(null);
    if (force && !shuttle) setLoading(true);
    try {
      const data = await apiRequest<ShuttleStatus>("/api/shuttle/");
      setShuttle(data);
      setCached("shuttle_status", data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load shuttle status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadShuttle(false);
  }, []);

  const battery = shuttle?.battery_percentage ?? 0;
  const batteryColor =
    battery >= 50 ? "bg-emerald-600" : battery >= 20 ? "bg-amber-500" : "bg-rose-600";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shuttle Status</h1>
          <p className="text-sm text-slate-500">
            Live database-backed telemetry for the warehouse transfer shuttle.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadShuttle(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading shuttle telemetry..." />
      ) : shuttle ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Shuttle Identifier</span>
              <Bot className="w-5 h-5 text-slate-700" />
            </div>
            <div className="text-2xl font-bold text-slate-900" data-testid="shuttle-identifier">
              {shuttle.identifier}
            </div>
            <p className="text-xs text-slate-500">Serves A1 transfer point and 24 storage bays</p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Operational Status</span>
            </div>
            <div className="flex items-center gap-2" data-testid="shuttle-status">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                {shuttle.status}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Updated {new Date(shuttle.updated_at).toLocaleString()}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between text-slate-500 text-sm">
              <span>Battery Level</span>
              <Battery className="w-5 h-5 text-slate-700" />
            </div>
            <div className="text-2xl font-bold text-slate-900" data-testid="shuttle-battery">
              {battery}%
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${batteryColor}`}
                style={{ width: `${Math.min(100, Math.max(0, battery))}%` }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
