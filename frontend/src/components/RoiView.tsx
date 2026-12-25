import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  TrendingDown,
} from "lucide-react";
import { calculateRoi, formatCurrency, type CurrencyCode } from "../lib/roi";

interface RoiViewProps {
  plainMode: boolean;
}

export function RoiView({ plainMode }: RoiViewProps) {
  const [microservices, setMicroservices] = useState(100);
  const [legacyAge, setLegacyAge] = useState(3);
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [showAssumptions, setShowAssumptions] = useState(false);

  const roi = useMemo(
    () => calculateRoi(microservices, legacyAge, currency),
    [microservices, legacyAge, currency]
  );

  const maxWeeks = Math.max(roi.manualWeeks, 20);
  const manualBarPct = (roi.manualWeeks / maxWeeks) * 100;
  const sidecarBarPct = Math.max(5, (roi.sidecarWeeks / maxWeeks) * 100);

  return (
    <div className="animate-reveal space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-copper block mb-1.5">
            Module 04 · Executive Impact &amp; 2029 Runway
          </span>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-pine leading-tight">
            Enterprise ROI &amp; Migration Calculator
          </h1>
          <p className="text-[14.5px] text-graphite/72 mt-1 max-w-[660px]">
            {plainMode
              ? "Drag both sliders to match any bank or company. Compare rewriting everything by hand against deploying a zero-code sidecar ahead of India’s proposed 2029 horizon."
              : "Models manual refactoring developer-weeks and loaded cost against automated TrustGraph CBOM discovery plus batched AegisPQC sidecar rollouts."}
          </p>
        </div>

        <div className="inline-flex rounded-full bg-surface border border-[rgba(30,34,32,0.14)] p-1 self-start sm:self-end">
          {(["INR", "USD"] as CurrencyCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setCurrency(code)}
              className={`rounded-full px-3.5 py-1 font-mono text-[11.5px] font-semibold cursor-pointer transition-colors ${
                currency === code ? "bg-pine text-stone" : "text-graphite/70 hover:text-pine"
              }`}
            >
              {code === "INR" ? "₹ INR" : "$ USD"}
            </button>
          ))}
        </div>
      </div>

      {/* Sliders Panel */}
      <div className="bento-card p-6 grid grid-cols-1 md:grid-cols-2 gap-7">
        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="roi-svc" className="text-[13.5px] font-semibold text-pine">
              Microservices / APIs
            </label>
            <span className="font-display text-[28px] font-bold text-pine tnum leading-none">
              {microservices}
            </span>
          </div>
          <input
            id="roi-svc"
            type="range"
            min={10}
            max={500}
            step={10}
            value={microservices}
            onChange={(e) => setMicroservices(Number(e.target.value))}
            className="tg-slider"
          />
          <div className="flex justify-between font-mono text-[10.5px] text-graphite/50 mt-2 tnum">
            <span>10 Fintech</span>
            <span>150 Mid Bank</span>
            <span>500 Enterprise</span>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="roi-legacy" className="text-[13.5px] font-semibold text-pine">
              Legacy Codebase Age
            </label>
            <span className="font-display text-[19px] font-bold text-copper leading-none">
              {roi.legacyAgeLabel}
            </span>
          </div>
          <input
            id="roi-legacy"
            type="range"
            min={1}
            max={5}
            step={1}
            value={legacyAge}
            onChange={(e) => setLegacyAge(Number(e.target.value))}
            className="tg-slider"
          />
          <div className="flex justify-between font-mono text-[10.5px] text-graphite/50 mt-2">
            <span>1 Modern</span>
            <span>3 Core Services</span>
            <span>5 Legacy Monolith</span>
          </div>
          <p className="text-[12px] text-graphite/62 mt-1.5">{roi.legacyAgeNote}</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-[14px] bg-pine text-stone p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone/65">
              Engineering Weeks Saved
            </span>
            <Clock className="w-4 h-4 text-copper" />
          </div>
          <p className="font-display text-[38px] font-bold leading-none tnum mb-1.5">
            {roi.weeksSaved.toLocaleString()} wks
          </p>
          <p className="font-mono text-[11.5px] text-stone/78 tnum">
            {roi.manualWeeks} manual → {roi.sidecarWeeks} sidecar ({roi.percentTimeSaved}% saved)
          </p>
        </div>

        <div className="bento-card p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-graphite/55">
              Estimated Cost Saved
            </span>
            <TrendingDown className="w-4 h-4 text-copper" />
          </div>
          <p className="font-display text-[38px] font-bold text-pine leading-none tnum mb-1.5">
            {formatCurrency(roi.costSaved, roi.currency)}
          </p>
          <p className="font-mono text-[11px] text-graphite/60 tnum">
            {formatCurrency(roi.manualCost, roi.currency)} manual vs{" "}
            {formatCurrency(roi.sidecarCost, roi.currency)} sidecar
          </p>
        </div>

        <div
          className={`rounded-[14px] border p-5 ${
            roi.manualMeets2029
              ? "bg-surface border-[rgba(18,53,44,0.25)]"
              : "bg-copper text-surface border-copper"
          }`}
        >
          <p
            className={`font-mono text-[10px] uppercase tracking-[0.14em] mb-2 ${
              roi.manualMeets2029 ? "text-graphite/55" : "text-surface/80"
            }`}
          >
            2029 RBI Readiness
          </p>
          <div className="flex items-center gap-2 mb-1.5">
            {roi.manualMeets2029 ? (
              <CheckCircle2 className="w-6 h-6 text-pine shrink-0" />
            ) : (
              <AlertTriangle className="w-6 h-6 shrink-0" />
            )}
            <p className="font-display text-[22px] font-bold leading-tight">
              {roi.manualMeets2029 ? "Manual meets 2029" : "Manual MISSES 2029"}
            </p>
          </div>
          <p
            className={`text-[12px] ${
              roi.manualMeets2029 ? "text-graphite/70" : "text-surface/88"
            }`}
          >
            Manual: <strong className="font-mono">{roi.manualFinishLabel}</strong> ·
            Sidecar: <strong className="font-mono">{roi.sidecarFinishLabel}</strong>
          </p>
        </div>
      </div>

      {/* Comparison & Compliance Runway */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 bento-card p-5 space-y-5">
          <div>
            <h2 className="font-display text-[18px] font-bold text-pine">
              Developer-Weeks Comparison
            </h2>
            <p className="text-[12px] text-graphite/58">
              Across {microservices} services (squad of {roi.squadSize})
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-[12.5px] mb-1.5">
                <span className="font-semibold">Manual Refactoring</span>
                <span className="font-mono font-bold text-copper tnum">{roi.manualWeeks} wks</span>
              </div>
              <div className="h-7 rounded-lg bg-stone overflow-hidden">
                <div
                  className="h-full bg-copper rounded-lg transition-all duration-300 flex items-center justify-end pr-2.5 font-mono text-[10.5px] text-surface"
                  style={{ width: `${manualBarPct}%` }}
                >
                  {formatCurrency(roi.manualCost, roi.currency)}
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12.5px] mb-1.5">
                <span className="font-semibold text-pine">TrustGraph + Sidecar</span>
                <span className="font-mono font-bold text-pine tnum">{roi.sidecarWeeks} wks</span>
              </div>
              <div className="h-7 rounded-lg bg-stone overflow-hidden">
                <div
                  className="h-full bg-pine rounded-lg transition-all duration-300"
                  style={{ width: `${sidecarBarPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 bento-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h2 className="font-display text-[18px] font-bold text-pine">
                RBI Q-SAFE 2027–2029 Runway
              </h2>
              <span className="font-mono text-[10px] rounded-full bg-stone px-2.5 py-0.5 text-graphite/65">
                Dec 2026 → Dec 2031
              </span>
            </div>
            <p className="text-[12px] text-graphite/58 mb-6">
              Committee proposal: Foundations (2027) · Priority (2028) · Full Adoption (2029)
            </p>

            <div className="relative pt-7 pb-9 px-1">
              {[
                { pct: roi.deadline2027Pct, year: "2027", label: "Foundations" },
                { pct: roi.deadline2028Pct, year: "2028", label: "Priority" },
                { pct: roi.deadline2029Pct, year: "2029", label: "Full Adoption", major: true },
              ].map((m) => (
                <div
                  key={m.year}
                  className="absolute top-0 bottom-2 z-10 pointer-events-none"
                  style={{ left: `${m.pct}%` }}
                >
                  <div
                    className={`h-full ${
                      m.major ? "w-[2.5px] bg-graphite" : "border-l border-dashed border-[rgba(18,53,44,0.35)]"
                    }`}
                  />
                  <span
                    className={`absolute -top-1 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] px-1.5 py-0.5 rounded-md ${
                      m.major
                        ? "bg-graphite text-stone font-semibold"
                        : "bg-surface text-pine border border-[rgba(30,34,32,0.16)]"
                    }`}
                  >
                    {m.year}
                  </span>
                  <span className="absolute -bottom-5 -translate-x-1/2 whitespace-nowrap text-[9.5px] text-graphite/58">
                    {m.label}
                  </span>
                </div>
              ))}

              <div className="mb-4">
                <div className="flex justify-between text-[11.5px] mb-1">
                  <span className="font-semibold">Manual Refactoring</span>
                  <span className="font-mono text-[11px] font-semibold text-copper">
                    {roi.manualFinishLabel} (~{roi.manualCalendarMonths} mo)
                  </span>
                </div>
                <div className="h-5 rounded-md bg-stone overflow-hidden">
                  <div
                    className="h-full bg-copper rounded-md transition-all duration-300"
                    style={{ width: `${roi.manualTimelinePct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11.5px] mb-1">
                  <span className="font-semibold text-pine">TrustGraph + Sidecar</span>
                  <span className="font-mono text-[11px] font-semibold text-pine">
                    {roi.sidecarFinishLabel} (~{roi.sidecarCalendarMonths} mo)
                  </span>
                </div>
                <div className="h-5 rounded-md bg-stone overflow-hidden">
                  <div
                    className="h-full bg-pine rounded-md transition-all duration-300"
                    style={{ width: `${roi.sidecarTimelinePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[rgba(30,34,32,0.09)]">
            <button
              type="button"
              onClick={() => setShowAssumptions((v) => !v)}
              className="w-full flex items-center justify-between text-[12px] font-medium text-graphite/70 hover:text-pine cursor-pointer"
            >
              <span>Model assumptions (illustrative benchmark)</span>
              {showAssumptions ? <ChevronUp className="w-4 h-4 text-copper" /> : <ChevronDown className="w-4 h-4 text-copper" />}
            </button>
            {showAssumptions && (
              <p className="animate-reveal text-[11.5px] text-graphite/68 leading-relaxed mt-2">
                Loaded engineering week rate:{" "}
                <strong className="font-mono">
                  {currency === "INR" ? "₹2.8 L / week" : "$3,400 / week"}
                </strong>
                . Manual estimates cover discovery, code edits, vendor upgrades, and change-freeze QA. Sidecar estimates include a{" "}
                <strong className="font-mono">
                  {currency === "INR" ? "₹6.5 L" : "$8,000"}
                </strong>{" "}
                operations allowance. RBI Q-SAFE Dec 2026 report is a committee proposal for public comment.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
