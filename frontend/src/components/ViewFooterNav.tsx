import { ArrowLeft, ArrowRight } from "lucide-react";
import { WORKSPACE_VIEWS, type ViewId } from "../types/view";

interface ViewFooterNavProps {
  currentView: ViewId;
  onSelectView: (view: ViewId) => void;
}

export function ViewFooterNav({ currentView, onSelectView }: ViewFooterNavProps) {
  const idx = WORKSPACE_VIEWS.findIndex((v) => v.id === currentView);
  const prev = idx > 0 ? WORKSPACE_VIEWS[idx - 1] : null;
  const next = idx < WORKSPACE_VIEWS.length - 1 ? WORKSPACE_VIEWS[idx + 1] : null;

  return (
    <footer className="mt-10 pt-6 border-t border-[rgba(30,34,32,0.11)]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        {prev ? (
          <button
            type="button"
            onClick={() => onSelectView(prev.id)}
            className="inline-flex items-center gap-2 rounded-xl border border-[rgba(30,34,32,0.14)] bg-surface px-4 py-2.5 text-[13px] font-semibold text-graphite hover:border-pine hover:text-pine transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-copper" />
            <span>Back: {prev.label}</span>
          </button>
        ) : (
          <span />
        )}

        {next ? (
          <button
            type="button"
            onClick={() => onSelectView(next.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-[13px] font-semibold text-stone hover:bg-pine-deep transition-colors cursor-pointer ml-auto"
          >
            <span>Next: {next.label}</span>
            <ArrowRight className="w-4 h-4 text-copper" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectView("scanner")}
            className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-[13px] font-semibold text-stone hover:bg-pine-deep transition-colors cursor-pointer ml-auto"
          >
            <span>Test a Real Domain in Scanner</span>
            <ArrowRight className="w-4 h-4 text-copper" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-graphite/55 pb-2">
        <span>
          <strong className="text-pine font-semibold">TrustGraph</strong> ·
          Mallikarjun S P (Team Lead), M S Ramaiah Institute of Technology,
          Bengaluru
        </span>
        <span className="font-mono text-[10.5px]">
          Standards: NIST FIPS 203/204/205 · CycloneDX v1.6 · RBI Q-SAFE (Dec 2026)
        </span>
      </div>
    </footer>
  );
}
