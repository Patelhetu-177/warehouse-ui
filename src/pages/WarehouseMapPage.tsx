import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Package,
  PackageMinus,
  PackagePlus,
  RefreshCw,
} from "lucide-react";
import { LoadPalletModal } from "../components/LoadPalletModal";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiRequest, ApiError } from "../lib/api";
import { getCached, setCached } from "../lib/cache";
import type { WarehouseLocation, WarehouseMapResponse } from "../lib/types";

const COLUMNS = ["A", "B", "C", "D", "E"];
const ROWS = [1, 2, 3, 4, 5];
const POLL_INTERVAL_MS = 3000;

export function WarehouseMapPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canOperateStock = user?.role === "technician" || user?.role === "admin";

  const [mapData, setMapData] = useState<WarehouseMapResponse | null>(() =>
    getCached<WarehouseMapResponse>("warehouse_map")
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(() => !getCached("warehouse_map"));
  const [loadOpen, setLoadOpen] = useState(false);
  const [unloading, setUnloading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const fetchMap = useCallback(async () => {
    try {
      const data = await apiRequest<WarehouseMapResponse>("/api/warehouse/map/");
      setMapData(data);
      setCached("warehouse_map", data);
    } catch (err) {
      if (err instanceof ApiError) {
        setFeedback({ type: "error", text: err.message });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMap();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchMap();
      }
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [fetchMap]);

  const locationMap = useMemo(() => {
    const m = new Map<string, WarehouseLocation>();
    for (const loc of mapData?.locations ?? []) {
      m.set(loc.code, loc);
    }
    return m;
  }, [mapData]);

  const freeLocations = useMemo(
    () => (mapData?.locations ?? []).filter((loc) => loc.state === "free"),
    [mapData]
  );

  const selectedLocation = selectedCode ? locationMap.get(selectedCode) ?? null : null;

  const handleUnload = async (locationCode: string) => {
    setFeedback(null);
    setUnloading(true);
    try {
      const resp = await apiRequest<{ detail: string }>("/api/warehouse/unload/", {
        method: "POST",
        body: JSON.stringify({ location: locationCode }),
      });
      setFeedback({ type: "success", text: resp.detail });
      toast.success(resp.detail);
      await fetchMap();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Failed to unload pallet.";
      setFeedback({
        type: "error",
        text: msg,
      });
      toast.error(msg);
    } finally {
      setUnloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Warehouse Floor Map</h1>
          <p className="text-sm text-slate-500">
            5×5 grid (A1–E5). Updates automatically every 3 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchMap()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>

          {canOperateStock && (
            <button
              type="button"
              onClick={() => setLoadOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              <PackagePlus className="w-4 h-4" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary & Legend */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-4 rounded bg-emerald-100 border-2 border-emerald-600" />
            <span className="font-medium text-slate-700">Free Storage (FREE)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-4 rounded bg-rose-100 border-2 border-rose-600" />
            <span className="font-medium text-slate-700">Occupied Storage (OCCUPIED)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-4 h-4 rounded bg-indigo-100 border-2 border-dashed border-indigo-600" />
            <span className="font-medium text-slate-700">A1 Transfer Point</span>
          </div>
        </div>

        {mapData && (
          <div className="flex items-center gap-4 text-sm">
            <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-800 font-semibold border border-rose-200">
              Occupied: {mapData.summary.occupied_count} / {mapData.summary.total_storage}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200">
              Free: {mapData.summary.free_count} / {mapData.summary.total_storage}
            </span>
          </div>
        )}
      </div>

      {/* Floor Grid + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 sm:p-5">
          {loading ? (
            <LoadingSpinner label="Loading warehouse floor..." />
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[460px]">
                <div className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-2 mb-2 text-center text-xs font-semibold text-slate-500">
                  <div />
                  {COLUMNS.map((col) => (
                    <div key={col}>Col {col}</div>
                  ))}
                </div>

                <div className="space-y-2">
                  {ROWS.map((row) => (
                    <div
                      key={row}
                      className="grid grid-cols-[2rem_repeat(5,minmax(0,1fr))] gap-2 items-stretch"
                    >
                      <div className="flex items-center justify-center text-xs font-semibold text-slate-500">
                        {row}
                      </div>
                      {COLUMNS.map((col) => {
                        const code = `${col}${row}`;
                        const loc = locationMap.get(code);
                        const state = loc?.state ?? "free";
                        const isSelected = selectedCode === code;

                        if (state === "transfer_point") {
                          return (
                            <button
                              key={code}
                              type="button"
                              onClick={() => setSelectedCode(code)}
                              data-testid={`cell-${code}`}
                              data-state="transfer_point"
                              className={`p-2.5 rounded-xl border-2 border-dashed text-left transition-all flex flex-col justify-between min-h-[78px] ${
                                isSelected
                                  ? "border-indigo-700 bg-indigo-100 ring-2 ring-indigo-500"
                                  : "border-indigo-400 bg-indigo-50 hover:bg-indigo-100"
                              }`}
                            >
                              <div className="flex items-center justify-between w-full">
                                <span className="text-sm font-bold text-indigo-950">{code}</span>
                                <ArrowRightLeft className="w-4 h-4 text-indigo-700" />
                              </div>
                              <span className="text-[11px] font-bold uppercase tracking-wide text-indigo-800">
                                TRANSFER
                              </span>
                            </button>
                          );
                        }

                        const isOccupied = state === "occupied";
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setSelectedCode(code)}
                            data-testid={`cell-${code}`}
                            data-state={state}
                            className={`p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between min-h-[78px] ${
                              isOccupied
                                ? isSelected
                                  ? "border-rose-700 bg-rose-200 ring-2 ring-rose-500"
                                  : "border-rose-500 bg-rose-50 hover:bg-rose-100"
                                : isSelected
                                  ? "border-emerald-700 bg-emerald-200 ring-2 ring-emerald-500"
                                  : "border-emerald-500 bg-emerald-50 hover:bg-emerald-100"
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={`text-sm font-bold ${
                                  isOccupied ? "text-rose-950" : "text-emerald-950"
                                }`}
                              >
                                {code}
                              </span>
                              <span
                                className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                  isOccupied
                                    ? "bg-rose-600 text-white"
                                    : "bg-emerald-600 text-white"
                                }`}
                              >
                                {isOccupied ? "OCCUPIED" : "FREE"}
                              </span>
                            </div>
                            <span
                              className={`text-xs truncate w-full ${
                                isOccupied
                                  ? "font-medium text-rose-900"
                                  : "text-emerald-800"
                              }`}
                            >
                              {isOccupied && loc?.pallet ? loc.pallet.pallet_number : "Available"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Location Inspector */}
        <aside className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Package className="w-5 h-5 text-slate-700" />
            <h2 className="text-base font-semibold text-slate-900">
              {selectedLocation ? `Location ${selectedLocation.code}` : "Location Details"}
            </h2>
          </div>

          {!selectedLocation && (
            <p className="text-sm text-slate-500">
              Select any cell on the 5×5 warehouse map to inspect its status or pallet details.
            </p>
          )}

          {selectedLocation?.state === "transfer_point" && (
            <div className="space-y-2 text-sm text-slate-700">
              <span className="inline-block px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-xs font-semibold uppercase">
                Transient Transfer Point
              </span>
              <p>
                A1 is where pallets enter and leave the warehouse via the shuttle. It does not
                hold long-term stock.
              </p>
            </div>
          )}

          {selectedLocation?.state === "free" && (
            <div className="space-y-3 text-sm text-slate-700">
              <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-semibold uppercase">
                Free Storage Location
              </span>
              <p>Location {selectedLocation.code} is currently empty and ready to receive a pallet.</p>
              {canOperateStock && (
                <button
                  type="button"
                  onClick={() => setLoadOpen(true)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                >
                  <PackagePlus className="w-4 h-4" />
                  Load into {selectedLocation.code}
                </button>
              )}
            </div>
          )}

          {selectedLocation?.state === "occupied" && selectedLocation.pallet && (
            <div className="space-y-4">
              <span className="inline-block px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-xs font-semibold uppercase">
                Occupied Storage Location
              </span>

              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Pallet Number</dt>
                  <dd className="font-semibold text-slate-900">
                    {selectedLocation.pallet.pallet_number}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Barcode</dt>
                  <dd className="font-mono text-slate-900">{selectedLocation.pallet.barcode}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Item / Product</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {selectedLocation.pallet.item_name}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Quantity</dt>
                  <dd className="font-semibold text-slate-900">
                    {selectedLocation.pallet.quantity}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Loaded By</dt>
                  <dd className="text-slate-700">
                    {selectedLocation.pallet.loaded_by_username ?? "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Loaded At</dt>
                  <dd className="text-slate-700 text-right">
                    {new Date(selectedLocation.pallet.loaded_at).toLocaleString()}
                  </dd>
                </div>
              </dl>

              {canOperateStock && (
                <button
                  type="button"
                  disabled={unloading}
                  onClick={() => handleUnload(selectedLocation.code)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50"
                >
                  <PackageMinus className="w-4 h-4" />
                  {unloading ? "Unloading..." : `Unload ${selectedLocation.code}`}
                </button>
              )}
            </div>
          )}
        </aside>
      </div>

      {canOperateStock && (
        <LoadPalletModal
          open={loadOpen}
          freeLocations={freeLocations}
          initialDestination={
            selectedLocation?.state === "free" ? selectedLocation.code : undefined
          }
          onClose={() => setLoadOpen(false)}
          onSuccess={(message) => {
            setFeedback({ type: "success", text: message });
            toast.success(message);
            fetchMap();
          }}
        />
      )}
    </div>
  );
}
