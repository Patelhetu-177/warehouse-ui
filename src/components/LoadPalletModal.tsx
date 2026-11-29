import React, { useEffect, useState } from "react";
import { AlertCircle, PackagePlus, X } from "lucide-react";
import { apiRequest, ApiError } from "../lib/api";
import type { WarehouseLocation } from "../lib/types";

interface LoadPalletModalProps {
  open: boolean;
  freeLocations: WarehouseLocation[];
  initialDestination?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function LoadPalletModal({
  open,
  freeLocations,
  initialDestination,
  onClose,
  onSuccess,
}: LoadPalletModalProps) {
  const [palletNumber, setPalletNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const preferred =
      initialDestination && freeLocations.some((loc) => loc.code === initialDestination)
        ? initialDestination
        : freeLocations[0]?.code ?? "";
    setDestination(preferred);
  }, [open, initialDestination, freeLocations]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedQty = Number(quantity);
    if (!palletNumber.trim() || !barcode.trim() || !itemName.trim()) {
      setError("Pallet number, barcode, and item/product name are required.");
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError("Quantity must be a positive whole number.");
      return;
    }
    if (!destination) {
      setError("Please select a free destination storage location.");
      return;
    }

    setSubmitting(true);
    try {
      const resp = await apiRequest<{ detail: string }>("/api/warehouse/load/", {
        method: "POST",
        body: JSON.stringify({
          pallet_number: palletNumber.trim(),
          barcode: barcode.trim(),
          item_name: itemName.trim(),
          quantity: parsedQty,
          destination,
        }),
      });
      setPalletNumber("");
      setBarcode("");
      setItemName("");
      setQuantity("1");
      onSuccess(resp.detail);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load pallet. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 !mt-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-pallet-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-slate-800" />
            <h2 id="load-pallet-title" className="text-base font-semibold text-slate-900">
              Load Pallet via A1 Transfer Point
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close load dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="load-pallet-number" className="block text-sm font-medium text-slate-700 mb-1">
              Pallet Number
            </label>
            <input
              id="load-pallet-number"
              type="text"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              placeholder="e.g. PLT-2001"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="load-barcode" className="block text-sm font-medium text-slate-700 mb-1">
              Barcode
            </label>
            <input
              id="load-barcode"
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. 890100200001"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label htmlFor="load-item-name" className="block text-sm font-medium text-slate-700 mb-1">
              Item / Product Name
            </label>
            <input
              id="load-item-name"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Industrial Bearings"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="load-quantity" className="block text-sm font-medium text-slate-700 mb-1">
                Quantity
              </label>
              <input
                id="load-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="load-destination" className="block text-sm font-medium text-slate-700 mb-1">
                Destination Location
              </label>
              <select
                id="load-destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                disabled={freeLocations.length === 0}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {freeLocations.length === 0 ? (
                  <option value="">No free locations</option>
                ) : (
                  freeLocations.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.code} (Free)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || freeLocations.length === 0}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Transferring..." : "Confirm Load"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
