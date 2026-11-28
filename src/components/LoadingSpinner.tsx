import { Loader2 } from "lucide-react";

export function LoadingSpinner({ label = "Loading..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-600"
    >
      <Loader2 className="w-7 h-7 animate-spin text-slate-800" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
