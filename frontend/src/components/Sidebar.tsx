import {
  Activity,
  BookOpen,
  Calculator,
  Compass,
  Radar,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import type { BackendHealth } from "../types/scan";
import { WORKSPACE_VIEWS, type ViewId } from "../types/view";

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  plainMode: boolean;
  onTogglePlainMode: () => void;
  health: BackendHealth;
}

const VIEW_ICONS = {
  overview: Compass,
  scanner: Radar,
  sidecar: Activity,
  downgrade: ShieldAlert,
  roi: Calculator,
} as const;

export function Sidebar({
  activeView,
  onSelectView,
  plainMode,
  onTogglePlainMode,
  health,
}: SidebarProps) {
  return (
    <>
      {/* Desktop Persistent Workspace Rail */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[256px] flex-col border-r border-[rgba(30,34,32,0.11)] bg-surface px-4 py-5">
        {/* Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectView("overview")}
          className="flex items-center gap-3 px-2 pb-5 mb-4 border-b border-[rgba(30,34,32,0.09)] text-left cursor-pointer group"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pine transition-transform group-hover:scale-[1.03]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 3.5L19 7V12.5C19 16.7 15.9 19.8 12 21C8.1 19.8 5 16.7 5 12.5V7L12 3.5Z"
                stroke="#F5F6F4"
                strokeWidth="1.7"
              />
              <circle cx="9.2" cy="11.2" r="1.6" fill="#B84E27" />
              <circle cx="14.8" cy="11.2" r="1.6" fill="#F5F6F4" />
              <circle cx="12" cy="15.4" r="1.6" fill="#F5F6F4" />
              <line x1="10.4" y1="12.3" x2="11.1" y2="14" stroke="#B84E27" strokeWidth="1.3" />
              <line x1="13.6" y1="12.3" x2="12.9" y2="14" stroke="#F5F6F4" strokeWidth="1.3" />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block font-display text-[19px] font-bold tracking-tight text-pine leading-none">
              TrustGraph
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-copper mt-1">
              Open PQC Workbench
            </span>
          </span>
        </button>

        {/* Workspace Navigation */}
        <p className="px-2.5 mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-graphite/45">
          Interactive Labs
        </p>

        <nav className="flex-1 space-y-1" aria-label="Workspace modules">
          {WORKSPACE_VIEWS.map((entry) => {
            const Icon = VIEW_ICONS[entry.id];
            const active = activeView === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectView(entry.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? "bg-pine text-stone shadow-[0_6px_16px_rgba(18,53,44,0.18)]"
                    : "text-graphite/80 hover:bg-stone hover:text-pine"
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    active
                      ? "bg-[rgba(245,246,244,0.14)] text-stone"
                      : "bg-stone text-pine border border-[rgba(30,34,32,0.08)]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold leading-tight truncate">
                      {entry.label}
                    </span>
                    <span
                      className={`font-mono text-[9.5px] shrink-0 px-1.5 py-0.5 rounded-full ${
                        active
                          ? "bg-copper text-surface"
                          : "text-graphite/45"
                      }`}
                    >
                      {entry.code}
                    </span>
                  </span>
                  <span
                    className={`block text-[11px] truncate mt-0.5 ${
                      active ? "text-stone/70" : "text-graphite/52"
                    }`}
                  >
                    {entry.hint}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Controls: Mode Switch + Backend Health + 4-Color Key */}
        <div className="space-y-3 pt-4 mt-4 border-t border-[rgba(30,34,32,0.09)]">
          {/* Plain-English vs Technical */}
          <button
            type="button"
            onClick={onTogglePlainMode}
            className={`w-full flex items-center justify-between rounded-xl border px-3 py-2.5 text-[12px] font-semibold transition-colors cursor-pointer ${
              plainMode
                ? "border-[rgba(184,78,39,0.35)] bg-[rgba(184,78,39,0.08)] text-copper"
                : "border-pine bg-pine text-stone"
            }`}
          >
            <span className="flex items-center gap-2">
              {plainMode ? (
                <BookOpen className="w-3.5 h-3.5" />
              ) : (
                <Terminal className="w-3.5 h-3.5" />
              )}
              <span>{plainMode ? "Simple Mode" : "Technical Mode"}</span>
            </span>
            <span
              className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                plainMode
                  ? "bg-copper text-surface"
                  : "bg-[rgba(245,246,244,0.18)] text-stone"
              }`}
            >
              {plainMode ? "ON" : "DEV"}
            </span>
          </button>

          {/* Live Scanner Status */}
          <div className="rounded-xl bg-stone border border-[rgba(30,34,32,0.09)] p-3">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === "online" ? "bg-pine" : "bg-copper"
                }`}
              />
              <span className="text-[11.5px] font-semibold text-pine">
                {health.status === "online"
                  ? "TLS Scanner Live"
                  : health.status === "checking"
                    ? "Connecting API…"
                    : "Instant Baseline"}
              </span>
            </div>
            <p className="font-mono text-[10px] text-graphite/60 leading-snug">
              {health.status === "online"
                ? health.pqcProbeCapable
                  ? "OpenSSL 3.5+ ML-KEM ready"
                  : health.opensslVersion && health.opensslVersion !== "Unavailable"
                    ? health.opensslVersion
                    : "Python ssl + X.509 active"
                : "No-wait fallback active"}
            </p>
          </div>

          {/* Subtle 60/20/10/10 Palette Strip */}
          <div className="px-1">
            <div className="flex h-2 w-full rounded-full overflow-hidden border border-[rgba(30,34,32,0.12)] mb-1.5">
              <span className="w-[60%] bg-stone" />
              <span className="w-[20%] bg-pine" />
              <span className="w-[10%] bg-graphite" />
              <span className="w-[10%] bg-copper" />
            </div>
            <p className="font-mono text-[9.5px] text-graphite/50 flex justify-between">
              <span>Zero-Login Demo</span>
              <span>60·20·10·10</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Top Header + Horizontal View Switcher */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-[rgba(30,34,32,0.12)] bg-[rgba(255,255,255,0.96)] backdrop-blur-sm">
        <div className="flex items-center justify-between px-4 h-14">
          <button
            type="button"
            onClick={() => onSelectView("overview")}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pine">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
                <path
                  d="M12 3.5L19 7V12.5C19 16.7 15.9 19.8 12 21C8.1 19.8 5 16.7 5 12.5V7L12 3.5Z"
                  stroke="#F5F6F4"
                  strokeWidth="1.8"
                />
                <circle cx="12" cy="12" r="2.2" fill="#B84E27" />
              </svg>
            </span>
            <span className="font-display text-[17px] font-bold tracking-tight text-pine">
              TrustGraph
            </span>
          </button>

          <button
            type="button"
            onClick={onTogglePlainMode}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
              plainMode
                ? "border-[rgba(184,78,39,0.4)] bg-[rgba(184,78,39,0.08)] text-copper"
                : "border-pine bg-pine text-stone"
            }`}
          >
            {plainMode ? (
              <BookOpen className="w-3.5 h-3.5" />
            ) : (
              <Terminal className="w-3.5 h-3.5" />
            )}
            <span>{plainMode ? "Simple" : "Tech"}</span>
          </button>
        </div>

        {/* Scrollable Horizontal Tab Strip */}
        <nav
          className="flex gap-1.5 overflow-x-auto px-4 pb-2.5 tg-scroll"
          aria-label="Mobile modules"
        >
          {WORKSPACE_VIEWS.map((entry) => {
            const active = activeView === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => onSelectView(entry.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-pine text-stone"
                    : "bg-stone text-graphite/75 border border-[rgba(30,34,32,0.1)]"
                }`}
              >
                {entry.code !== "HUB" ? `${entry.code} · ` : ""}
                {entry.shortLabel}
              </button>
            );
          })}
        </nav>
      </header>
    </>
  );
}
