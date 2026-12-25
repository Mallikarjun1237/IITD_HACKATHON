import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  HelpCircle,
  Lock,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  DEPENDENCY_EDGES,
  DEPENDENCY_NODES,
  RBI_SURVEY_STATS,
  SLIDE8_CLAIMS,
  WORKFLOW_STEPS,
} from "../data/trustgraphData";
import type { ClaimVerdict } from "../types/scan";
import type { ViewId } from "../types/view";

interface OverviewViewProps {
  plainMode: boolean;
  onSelectView: (view: ViewId) => void;
}

type RoleKey = "exec" | "security" | "builder";

const ROLE_LENSES: Record<
  RoleKey,
  { label: string; headline: string; body: string; payoff: string }
> = {
  exec: {
    label: "Executive / Non-Tech",
    headline: "Know which vendor locks are truly safe—before you renew.",
    body: "Imagine hiring a vault maker who claims it's future-proof. TrustGraph inspects the real lock on live traffic, flags gaps in plain English, and adds a protective upgrade without rewriting old banking software.",
    payoff: "Turns vague vendor claims into board-ready proof.",
  },
  security: {
    label: "Bank CISO / Auditor",
    headline: "Reconcile vendor CBOM declarations against live wire evidence.",
    body: "Probe test endpoints for TLS 1.3 hybrid key-shares (X25519MLKEM768) and X.509 algorithms, stamp every claim VERIFIED / CONTRADICTED / UNVERIFIABLE, and export CycloneDX v1.6 CBOM artifacts mapped to RBI Q-SAFE.",
    payoff: "Evidence IDs with source, timestamp, and blast-radius graph.",
  },
  builder: {
    label: "Developer / Infra",
    headline: "Ship hybrid post-quantum TLS in front of legacy APIs with zero diffs.",
    body: "Skip the painful multi-year crypto refactor. The AegisPQC Rust sidecar terminates X25519MLKEM768 with TLS 1.3 PSK caching (~3.1 KB / ~2.9 ms) and blocks MITM cipher downgrades fail-closed via YAML policy.",
    payoff: "0 lines changed inside core banking containers.",
  },
};

const SECTORS = [
  {
    id: "banks",
    label: "Banks & Core",
    risk: "Long-lived KYC & account ledgers (10+ yrs)",
    solution: "Verify third-party core-banking claims & wrap TLS 1.2 APIs before 2029.",
    icon: Building2,
  },
  {
    id: "payments",
    label: "UPI & Fintech",
    risk: "High-volume, latency-sensitive payment switches",
    solution: "Avoid 14.8 KB MTU timeouts using AegisPQC PSK-cached hybrid handshakes (~2.9 ms).",
    icon: Smartphone,
  },
  {
    id: "nbfcs",
    label: "Co-op Banks & NBFCs",
    risk: "6 of 9 responding co-op banks have no CBOM yet",
    solution: "Affordable, zero-login verification across hosted vendor stacks with minimal staff.",
    icon: ShieldCheck,
  },
  {
    id: "health",
    label: "Health & Telecom",
    risk: "20+ year patient record shelf-life & 5G edge links",
    solution: "Reusable evidence profiles protect long-horizon privacy beyond finance.",
    icon: Activity,
  },
];

function VerdictPill({ verdict }: { verdict: ClaimVerdict | "PROTECTED" }) {
  if (verdict === "VERIFIED" || verdict === "PROTECTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(18,53,44,0.1)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-pine">
        <CheckCircle2 className="w-3 h-3" />
        {verdict}
      </span>
    );
  }
  if (verdict === "CONTRADICTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-copper px-2.5 py-0.5 font-mono text-[10px] font-semibold text-surface">
        <AlertTriangle className="w-3 h-3" />
        {verdict}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(30,34,32,0.28)] bg-stone px-2.5 py-0.5 font-mono text-[10px] font-semibold text-graphite/80">
      <HelpCircle className="w-3 h-3 text-copper" />
      {verdict}
    </span>
  );
}

const MODULE_LAUNCHERS: {
  id: ViewId;
  code: string;
  title: string;
  metric: string;
  desc: string;
  icon: typeof Radar;
}[] = [
  {
    id: "scanner",
    code: "Module 01",
    title: "Live TLS & CBOM Scanner",
    metric: "Real socket probe",
    desc: "Inspect any public domain or preset, tune the Mosca slider, and download CycloneDX v1.6 JSON.",
    icon: Radar,
  },
  {
    id: "sidecar",
    code: "Module 02",
    title: "Sidecar Traffic Simulator",
    metric: "14.8 KB → 3.1 KB",
    desc: "Watch packets cross a 1,500 B MTU gate across Classical, Raw PQC, and AegisPQC Hybrid modes.",
    icon: Activity,
  },
  {
    id: "downgrade",
    code: "Module 03",
    title: "Anti-Downgrade Playground",
    metric: "Live YAML policy",
    desc: "Fire a simulated MITM key-share stripping attack and inspect fail-closed JSON audit logs.",
    icon: ShieldAlert,
  },
  {
    id: "roi",
    code: "Module 04",
    title: "Enterprise ROI Calculator",
    metric: "124 wks → 4 wks",
    desc: "Adjust microservices & legacy age to check cost saved against India’s 2029 target runway.",
    icon: Calculator,
  },
];

export function OverviewView({ plainMode, onSelectView }: OverviewViewProps) {
  const [role, setRole] = useState<RoleKey>("exec");
  const [lockChoice, setLockChoice] = useState<"classical" | "hybrid" | "sidecar">("hybrid");
  const [activeStep, setActiveStep] = useState<number>(3);
  const [activeClaimIdx, setActiveClaimIdx] = useState<number>(1);
  const [selectedNodeId, setSelectedNodeId] = useState<string>("gw");
  const [activeSectorId, setActiveSectorId] = useState<string>("banks");

  const activeRole = ROLE_LENSES[role];
  const currentStep = WORKFLOW_STEPS[activeStep - 1];
  const selectedNode =
    DEPENDENCY_NODES.find((n) => n.id === selectedNodeId) ?? DEPENDENCY_NODES[2];
  const activeSector =
    SECTORS.find((s) => s.id === activeSectorId) ?? SECTORS[0];

  return (
    <div className="animate-reveal space-y-6">
      {/* Row 1: Asymmetric Bento Hero (NO slide cover!) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Proposal Hub with Interactive Role Switcher */}
        <div className="xl:col-span-8 bento-card p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(18,53,44,0.08)] px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-pine">
                <span className="h-1.5 w-1.5 rounded-full bg-copper" />
                Project Proposal · IIT Delhi Hackathon
              </span>
              <span className="rounded-full border border-[rgba(30,34,32,0.14)] px-2.5 py-1 font-mono text-[10.5px] text-graphite/65">
                Zero-Login Interactive Demo
              </span>
            </div>

            <h1 className="font-display text-[34px] sm:text-[44px] md:text-[50px] font-bold tracking-[-0.03em] text-pine leading-[1.06] mb-4">
              Proof over promises for{" "}
              <span className="text-copper">post-quantum</span> security.
            </h1>

            {/* Role Lens Switcher */}
            <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-2xl sm:rounded-full bg-stone border border-[rgba(30,34,32,0.09)] mb-4">
              {(["exec", "security", "builder"] as RoleKey[]).map((key) => {
                const selected = role === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRole(key)}
                    className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "bg-pine text-stone"
                        : "text-graphite/70 hover:text-pine"
                    }`}
                  >
                    {ROLE_LENSES[key].label}
                  </button>
                );
              })}
            </div>

            <div key={role} className="animate-reveal max-w-[650px]">
              <p className="font-display text-[19px] font-semibold text-graphite leading-snug mb-2">
                {activeRole.headline}
              </p>
              <p className="text-[14.5px] text-graphite/76 leading-relaxed mb-3">
                {activeRole.body}
              </p>
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-pine">
                <CheckCircle2 className="w-4 h-4 text-copper shrink-0" />
                {activeRole.payoff}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-7 pt-5 border-t border-[rgba(30,34,32,0.09)]">
            <button
              type="button"
              onClick={() => onSelectView("scanner")}
              className="inline-flex items-center gap-2 rounded-xl bg-pine px-5 py-2.5 text-[13.5px] font-semibold text-stone hover:bg-pine-deep transition-colors cursor-pointer"
            >
              <Radar className="w-4 h-4 text-copper" />
              <span>Launch Live TLS Scanner</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectView("sidecar")}
              className="inline-flex items-center gap-2 rounded-xl border border-[rgba(18,53,44,0.25)] bg-stone px-4.5 py-2.5 text-[13.5px] font-semibold text-pine hover:border-copper hover:text-copper transition-colors cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              <span>Watch Sidecar Packet Lab</span>
            </button>
          </div>
        </div>

        {/* Right: Deep Forest Pine Interactive Lock Toggle Card */}
        <div className="xl:col-span-4 rounded-[14px] bg-pine text-stone p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-stone/65">
                Interactive Concept
              </span>
              <Lock className="w-4 h-4 text-copper" />
            </div>

            <h2 className="font-display text-[21px] font-semibold leading-snug mb-3">
              Flip the lock on recorded bank traffic
            </h2>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[rgba(245,246,244,0.1)] mb-5">
              <button
                type="button"
                onClick={() => setLockChoice("classical")}
                className={`rounded-lg py-2 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  lockChoice === "classical"
                    ? "bg-copper text-surface"
                    : "text-stone/75 hover:text-stone"
                }`}
              >
                Classical
              </button>
              <button
                type="button"
                onClick={() => setLockChoice("hybrid")}
                className={`rounded-lg py-2 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  lockChoice === "hybrid"
                    ? "bg-stone text-pine"
                    : "text-stone/75 hover:text-stone"
                }`}
              >
                Double Seal
              </button>
              <button
                type="button"
                onClick={() => setLockChoice("sidecar")}
                className={`rounded-lg py-2 px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  lockChoice === "sidecar"
                    ? "bg-stone text-pine"
                    : "text-stone/75 hover:text-stone"
                }`}
              >
                Sidecar
              </button>
            </div>

            <div key={lockChoice} className="animate-reveal space-y-3">
              <div className="rounded-xl bg-[rgba(245,246,244,0.08)] border border-[rgba(245,246,244,0.14)] p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-stone/60 mb-1">
                  {lockChoice === "classical"
                    ? "Exposed Mechanism"
                    : lockChoice === "hybrid"
                      ? "Double-Sealed Mechanism"
                      : "Zero-Code Remediation"}
                </p>
                <p className="font-mono text-[15px] font-semibold text-stone">
                  {lockChoice === "classical"
                    ? "RSA-2048 + X25519"
                    : lockChoice === "hybrid"
                      ? "X25519 + ML-KEM-768"
                      : "AegisPQC Rust Proxy"}
                </p>
                <p className="text-[12.5px] text-stone/78 mt-2 leading-snug">
                  {lockChoice === "classical"
                    ? "Fast today (~1.8 ms), but anyone recording traffic now can decrypt it later with a quantum computer."
                    : lockChoice === "hybrid"
                      ? "Pairs proven classical math with NIST FIPS 203. An attacker must break both locks simultaneously."
                      : "Drops right in front of untouched legacy core-banking services—no rewrite needed, ~2.9 ms overhead."}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[rgba(245,246,244,0.06)] px-4 py-3">
                <span className="text-[12px] text-stone/70">Status Verdict</span>
                <span
                  className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    lockChoice === "classical"
                      ? "bg-copper text-surface"
                      : "bg-stone text-pine"
                  }`}
                >
                  {lockChoice === "classical"
                    ? "HNDL EXPOSED"
                    : lockChoice === "hybrid"
                      ? "QUANTUM-SAFE KEX"
                      : "0 LOC CHANGED"}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-stone/55 mt-5 pt-4 border-t border-[rgba(245,246,244,0.12)]">
            A CBOM lists what vendors claim. TrustGraph proves what actually runs on the wire.
          </p>
        </div>
      </div>

      {/* Row 2: 4 Interactive Module Launcher Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {MODULE_LAUNCHERS.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectView(mod.id)}
              className="bento-card bento-card-hover p-5 text-left flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[rgba(18,53,44,0.08)] text-pine group-hover:bg-pine group-hover:text-stone transition-colors">
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-graphite/35 group-hover:text-copper transition-colors" />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper mb-1">
                  {mod.code}
                </p>
                <h3 className="font-display text-[16.5px] font-bold text-pine leading-snug mb-1.5">
                  {mod.title}
                </h3>
                <p className="text-[12.5px] text-graphite/70 leading-relaxed mb-3">
                  {mod.desc}
                </p>
              </div>
              <span className="inline-flex self-start font-mono text-[11px] font-semibold text-pine bg-stone border border-[rgba(30,34,32,0.1)] rounded-full px-2.5 py-0.5">
                {mod.metric}
              </span>
            </button>
          );
        })}
      </div>

      {/* Row 3: Interactive How-It-Works Pipeline + Dependency Blast-Radius Graph */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: 4-Stage Pipeline Explorer */}
        <div className="xl:col-span-6 bento-card p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper">
                How The Proposal Works
              </p>
              <h2 className="font-display text-[22px] font-bold text-pine">
                Four-step verification pipeline
              </h2>
            </div>
            <span className="font-mono text-[10.5px] text-graphite/55">
              Tap a stage
            </span>
          </div>

          {/* Horizontal Segmented Steps */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-stone border border-[rgba(30,34,32,0.09)] mb-5">
            {WORKFLOW_STEPS.map((s) => {
              const active = activeStep === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveStep(s.id)}
                  className={`rounded-lg px-2.5 py-2 text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-pine text-stone"
                      : "text-graphite/70 hover:text-pine hover:bg-surface"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <div key={currentStep.id} className="animate-reveal space-y-4">
            <div>
              <span className="inline-block font-mono text-[10px] uppercase tracking-wider text-copper bg-[rgba(184,78,39,0.09)] rounded-full px-2.5 py-0.5 mb-2">
                {currentStep.metricBadge}
              </span>
              <h3 className="font-display text-[19px] font-bold text-pine mb-1.5">
                {currentStep.headline}
              </h3>
              <p className="text-[14px] text-graphite/78 leading-relaxed">
                {currentStep.plainSummary}
              </p>
            </div>

            {/* Rich interactive preview tailored to all 4 steps */}
            {activeStep === 1 && (
              <div className="rounded-xl bg-graphite text-stone p-4 font-mono text-[11px] leading-relaxed overflow-x-auto tg-scroll">
                <div className="flex justify-between text-[10px] text-stone/55 pb-2 mb-2 border-b border-[rgba(245,246,244,0.12)]">
                  <span className="text-copper font-semibold">vendor-cbom-intake.json</span>
                  <span>Self-Declared · Unverified</span>
                </div>
<pre>{`{
  "vendor": "PaySwitch India Pvt Ltd",
  "product": "Payment Gateway v4.2",
  "bomFormat": "CycloneDX",
  "specVersion": "1.6",
  "declaredClaims": [
    "Hybrid post-quantum key exchange enabled",
    "Server identity certificates are quantum-safe",
    "Stored keys protected by PQC-ready HSM"
  ],
  "status": "AWAITING LIVE OBSERVATION"
}`}</pre>
              </div>
            )}

            {activeStep === 2 && (
              <div className="space-y-2">
                {[
                  {
                    probe: "OpenSSL 3.5+ Live TLS Handshake",
                    output: "TLSv1.3 · KeyShare: X25519MLKEM768 · Leaf: RSA-2048",
                    tag: "Wire Proof",
                  },
                  {
                    probe: "Code & Package Scan (CBOMkit / Semgrep / Syft)",
                    output: "Detected OpenSSL 3.0.x & legacy JCA RSA provider",
                    tag: "Binary Proof",
                  },
                  {
                    probe: "Internal Hardware Key Storage",
                    output: "Closed vendor SaaS — external scan cannot reach HSM",
                    tag: "Open Question",
                  },
                ].map((ev) => (
                  <div
                    key={ev.probe}
                    className="stone-tray p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-[12.5px] font-semibold text-pine">{ev.probe}</p>
                      <p className="font-mono text-[11px] text-graphite/70 mt-0.5">{ev.output}</p>
                    </div>
                    <span className="self-start sm:self-center shrink-0 rounded-full bg-[rgba(184,78,39,0.1)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-copper">
                      {ev.tag}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {activeStep === 3 && (
              <div className="space-y-2">
                {SLIDE8_CLAIMS.map((row, idx) => {
                  const open = idx === activeClaimIdx;
                  return (
                    <button
                      key={row.vendorSays}
                      type="button"
                      onClick={() => setActiveClaimIdx(idx)}
                      className={`w-full text-left rounded-[10px] border p-3 transition-colors cursor-pointer ${
                        open
                          ? "bg-[rgba(18,53,44,0.06)] border-pine"
                          : "bg-stone border-[rgba(30,34,32,0.12)] hover:border-[rgba(18,53,44,0.3)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-[12.5px] font-semibold text-graphite leading-snug max-w-[330px]">
                          {row.vendorSays}
                        </p>
                        <VerdictPill verdict={row.verdict} />
                      </div>
                      <p className="text-[11.5px] text-graphite/68 mt-1">
                        <strong className="text-pine">Observed:</strong> {row.trustgraphObserves}
                      </p>
                      {open && (
                        <p className="animate-reveal text-[11.5px] text-copper font-medium mt-1.5 pt-1.5 border-t border-[rgba(30,34,32,0.09)]">
                          Next step: {row.nextStep}
                          {plainMode ? ` — ${row.plainMeaning}` : ""}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {activeStep === 4 && (
              <div className="stone-tray p-4 space-y-2.5">
                <p className="text-[13px] text-graphite/82">
                  <strong className="text-pine">Action plan:</strong>{" "}
                  {currentStep.bankAction}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectView("sidecar")}
                    className="rounded-full bg-pine px-3 py-1 text-[11.5px] font-semibold text-stone hover:bg-pine-deep cursor-pointer"
                  >
                    Simulate AegisPQC Sidecar →
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectView("roi")}
                    className="rounded-full border border-copper px-3 py-1 text-[11.5px] font-semibold text-copper hover:bg-[rgba(184,78,39,0.08)] cursor-pointer"
                  >
                    Check 2029 ROI →
                  </button>
                </div>
                <p className="text-[12px] text-graphite/62">
                  “{currentStep.deckQuote}”
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive Banking Dependency Blast-Radius Graph */}
        <div className="xl:col-span-6 bento-card p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper">
                Visual Blast-Radius Map
              </p>
              <h2 className="font-display text-[22px] font-bold text-pine">
                Where weak vendor locks spread
              </h2>
            </div>
            <span className="font-mono text-[10.5px] text-graphite/55 hidden sm:inline">
              Click any node
            </span>
          </div>

          <div className="dot-canvas rounded-xl border border-[rgba(30,34,32,0.1)] p-3 flex-1 flex flex-col justify-between">
            <svg
              viewBox="0 0 550 240"
              className="w-full h-auto max-h-[235px]"
              role="img"
              aria-label="Interactive dependency graph showing cryptography blast radius"
            >
              {DEPENDENCY_EDGES.map((edge) => {
                const a = DEPENDENCY_NODES.find((n) => n.id === edge.from)!;
                const b = DEPENDENCY_NODES.find((n) => n.id === edge.to)!;
                const active = selectedNodeId === a.id || selectedNodeId === b.id;
                return (
                  <line
                    key={`${edge.from}-${edge.to}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={active ? "#B84E27" : "rgba(18,53,44,0.28)"}
                    strokeWidth={active ? 2.6 : 1.5}
                    strokeDasharray={edge.critical ? undefined : "5 4"}
                  />
                );
              })}

              {DEPENDENCY_NODES.map((node) => {
                const selected = node.id === selectedNodeId;
                const isBad = node.verdict === "CONTRADICTED";
                const isOk =
                  node.verdict === "VERIFIED" || node.verdict === "PROTECTED";
                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedNodeId(node.id);
                      }
                    }}
                  >
                    <rect
                      x={-72}
                      y={-27}
                      width={144}
                      height={54}
                      rx={10}
                      fill={selected ? "#12352C" : "#FFFFFF"}
                      stroke={
                        selected
                          ? "#B84E27"
                          : isBad
                            ? "#B84E27"
                            : isOk
                              ? "#12352C"
                              : "rgba(30,34,32,0.35)"
                      }
                      strokeWidth={selected ? 2.4 : 1.4}
                    />
                    <text
                      y={-4}
                      textAnchor="middle"
                      fill={selected ? "#F5F6F4" : "#12352C"}
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="'Space Grotesk', system-ui, sans-serif"
                    >
                      {node.label}
                    </text>
                    <text
                      y={14}
                      textAnchor="middle"
                      fill={selected ? "#F2C6B5" : isBad ? "#B84E27" : "#4E5552"}
                      fontSize="9.5"
                      fontWeight="600"
                      fontFamily="'JetBrains Mono', monospace"
                    >
                      {node.verdict}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Quick pills for mobile / fast clicks */}
            <div className="flex sm:hidden flex-wrap gap-1.5 mt-2">
              {DEPENDENCY_NODES.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNodeId(n.id)}
                  className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold cursor-pointer ${
                    selectedNodeId === n.id
                      ? "bg-pine text-stone"
                      : "bg-surface text-pine border border-[rgba(30,34,32,0.14)]"
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-xl bg-surface border border-[rgba(30,34,32,0.1)] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display text-[14px] font-bold text-pine">
                  {selectedNode.label}{" "}
                  <span className="font-mono text-[11px] font-normal text-copper">
                    {selectedNode.algo}
                  </span>
                </p>
                <p className="text-[12px] text-graphite/72 leading-snug mt-0.5">
                  {selectedNode.impact}
                </p>
              </div>
              <VerdictPill verdict={selectedNode.verdict} />
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Reality Check Bars + Who Benefits */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Survey Benchmarks */}
        <div className="xl:col-span-7 bento-card p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper">
                Why Act Now · RBI Q-SAFE Survey (80 Institutions)
              </p>
              <h2 className="font-display text-[21px] font-bold text-pine">
                The visibility gap across Indian finance
              </h2>
            </div>
            <span className="font-mono text-[10px] text-graphite/50">
              Dec 2026 Proposal
            </span>
          </div>

          <div className="space-y-4">
            {RBI_SURVEY_STATS.map((stat, idx) => {
              const barWidth = idx === 0 ? 84 : idx === 1 ? 56 : idx === 2 ? 39 : 72;
              return (
                <div key={stat.id}>
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <span className="text-[13.5px] font-semibold text-graphite">
                      {stat.label}
                    </span>
                    <span className="font-display text-[18px] font-bold text-pine tnum shrink-0">
                      {stat.figure}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-stone overflow-hidden mb-1">
                    <div
                      className={`h-full rounded-full ${
                        idx === 0 || idx === 3 ? "bg-copper" : "bg-pine"
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <p className="text-[11.5px] text-graphite/62">
                    {plainMode ? stat.plainEnglish : `${stat.sub} — ${stat.source}`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Who Benefits Sector Selector */}
        <div className="xl:col-span-5 bento-card p-6 flex flex-col justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper mb-1">
              Who Uses TrustGraph
            </p>
            <h2 className="font-display text-[21px] font-bold text-pine mb-4">
              Built for institutions &amp; vendors
            </h2>

            <div className="grid grid-cols-2 gap-2 mb-4">
              {SECTORS.map((sec) => {
                const Icon = sec.icon;
                const active = sec.id === activeSectorId;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectorId(sec.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-pine text-stone border-pine"
                        : "bg-stone text-graphite/80 border-transparent hover:border-[rgba(18,53,44,0.25)]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-copper" : "text-pine"
                      }`}
                    />
                    <span className="truncate">{sec.label}</span>
                  </button>
                );
              })}
            </div>

            <div key={activeSector.id} className="animate-reveal stone-tray p-4 space-y-2">
              <p className="text-[12.5px] text-graphite/75">
                <strong className="text-copper">Risk today:</strong>{" "}
                {activeSector.risk}
              </p>
              <p className="text-[13px] text-pine font-medium leading-snug">
                {activeSector.solution}
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-[rgba(30,34,32,0.09)] text-[11.5px] text-graphite/62">
            <strong className="text-pine">Honesty note:</strong> Closed SaaS
            internals cannot be probed externally — TrustGraph keeps them
            marked <span className="font-mono font-semibold">UNVERIFIABLE</span>{" "}
            until independent evidence is supplied.
          </div>
        </div>
      </div>

      {/* Row 5: Proposal Architecture Stack, Feasibility & Closing Thesis */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bento-card p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper mb-1">
            Technical Architecture &amp; Targets
          </p>
          <h2 className="font-display text-[20px] font-bold text-pine mb-4">
            Open-standards stack behind the prototype
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
            {[
              { layer: "Endpoint Probing", tech: "OpenSSL 3.5+ (ML-KEM, ML-DSA), Python ssl" },
              { layer: "Code & Package Scan", tech: "CBOMkit, Semgrep rules, Syft SBOM" },
              { layer: "Data & Graph", tech: "FastAPI, PostgreSQL, CycloneDX v1.6" },
              { layer: "Enforcement Sidecar", tech: "AegisPQC Rust proxy + PSK caching" },
            ].map((row) => (
              <div key={row.layer} className="stone-tray p-3">
                <p className="font-mono text-[10px] uppercase text-copper font-semibold">
                  {row.layer}
                </p>
                <p className="text-pine font-semibold mt-0.5 leading-snug">
                  {row.tech}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 bento-card p-6 flex flex-col justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper mb-1">
              Feasibility &amp; Model
            </p>
            <h2 className="font-display text-[20px] font-bold text-pine mb-2">
              Low-risk rollout, reusable profiles
            </h2>
            <p className="text-[13px] text-graphite/76 leading-relaxed mb-4">
              Uses open tools with zero private keys or customer data leaving the bank.
              Priced as annual SaaS per monitored vendor — start with one bank or NBFC
              pilot, then vendors reuse one verified profile across many buyers.
            </p>
          </div>
          <div className="rounded-xl bg-pine text-stone px-4 py-3 text-[13px] font-medium leading-snug">
            “A CBOM tells a bank what a vendor says. TrustGraph shows what the evidence supports.”
          </div>
        </div>
      </div>
    </div>
  );
}
