import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Download,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  Search,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { BackendHealth, ClaimVerdict, ScanResult } from "../types/scan";
import {
  ENTERPRISE_PRESETS,
  FALLBACK_PROFILES,
  PUBLIC_SAMPLES,
} from "../data/fallbackProfiles";
import { probeEndpoint } from "../lib/scannerApi";
import { evaluateMosca, suggestMigrationYears } from "../lib/mosca";
import { buildCycloneDxCbom, downloadCbomJson } from "../lib/cbom";
import { GlossaryChip } from "./GlossaryChip";

interface ScannerViewProps {
  plainMode: boolean;
  health: BackendHealth;
}

const SHELF_LIFE_PRESETS = [
  { years: 1, label: "1y Telemetry" },
  { years: 5, label: "5y API" },
  { years: 10, label: "10y KYC" },
  { years: 20, label: "20y Health" },
];

function VerdictBadge({ verdict }: { verdict: ClaimVerdict }) {
  if (verdict === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(18,53,44,0.1)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-pine">
        <CheckCircle2 className="w-3 h-3" />
        VERIFIED
      </span>
    );
  }
  if (verdict === "CONTRADICTED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-copper px-2.5 py-0.5 font-mono text-[10px] font-semibold text-surface">
        <AlertTriangle className="w-3 h-3" />
        CONTRADICTED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(30,34,32,0.28)] bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold text-graphite/75">
      <HelpCircle className="w-3 h-3 text-copper" />
      UNVERIFIABLE
    </span>
  );
}

export function ScannerView({ plainMode, health }: ScannerViewProps) {
  const initialScan = FALLBACK_PROFILES["sbi.co.in"];
  const [inputDomain, setInputDomain] = useState("sbi.co.in");
  const [scan, setScan] = useState<ScanResult>(initialScan);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [shelfLifeYears, setShelfLifeYears] = useState(
    initialScan.default_shelf_life_years
  );
  const [migrationYears, setMigrationYears] = useState(
    suggestMigrationYears(initialScan)
  );
  const [quantumHorizonYears, setQuantumHorizonYears] = useState(10);
  const [showFineTune, setShowFineTune] = useState(false);
  const [showCbomPreview, setShowCbomPreview] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const mosca = useMemo(
    () =>
      evaluateMosca(
        shelfLifeYears,
        migrationYears,
        quantumHorizonYears,
        scan.assessment.key_exchange_quantum_safe
      ),
    [
      shelfLifeYears,
      migrationYears,
      quantumHorizonYears,
      scan.assessment.key_exchange_quantum_safe,
    ]
  );

  const cbomJson = useMemo(() => {
    if (!showCbomPreview) return "";
    return JSON.stringify(buildCycloneDxCbom(scan, mosca), null, 2);
  }, [showCbomPreview, scan, mosca]);

  async function runScan(target: string, forcePreset = false) {
    setErrorMsg(null);
    setLoading(true);
    setDownloaded(false);
    setInputDomain(target);
    try {
      const result = await probeEndpoint(target, { forcePreset });
      setScan(result);
      setShelfLifeYears(result.default_shelf_life_years);
      setMigrationYears(suggestMigrationYears(result));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Unable to scan domain.");
    } finally {
      setLoading(false);
    }
  }

  function handleDownload() {
    downloadCbomJson(scan, mosca);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2600);
  }

  const gaugeMax = Math.max(
    20,
    Math.ceil(Math.max(mosca.totalYears, quantumHorizonYears) * 1.18)
  );
  const xPct = Math.min(100, (shelfLifeYears / gaugeMax) * 100);
  const yPct = Math.min(100 - xPct, (migrationYears / gaugeMax) * 100);
  const zPct = Math.min(97, (quantumHorizonYears / gaugeMax) * 100);

  return (
    <div className="animate-reveal space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-copper mb-1.5">
            Module 01 · Live Backend Hook
          </span>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-pine leading-tight">
            Live Domain &amp; Endpoint Scanner
          </h1>
          <p className="text-[14.5px] text-graphite/72 mt-1 max-w-[660px]">
            {plainMode
              ? "Check the real encryption lock on any public website or sample bank system—then adjust how long its data stays secret to test its quantum risk."
              : "Performs a real FastAPI TLS handshake (OpenSSL s_client + cryptography X.509 parser) with instant deterministic fallback profiles and CycloneDX v1.6 CBOM export."}
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 self-start sm:self-end rounded-xl border border-[rgba(30,34,32,0.12)] bg-surface px-3.5 py-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              health.status === "online" ? "bg-pine" : "bg-copper"
            }`}
          />
          <div className="leading-tight">
            <span className="block text-[12px] font-semibold text-pine">
              {health.status === "online"
                ? "FastAPI Probe Online"
                : health.status === "checking"
                  ? "Checking Probe…"
                  : "Instant Baseline Mode"}
            </span>
            <span className="block font-mono text-[10px] text-graphite/55">
              {health.status === "online"
                ? health.pqcProbeCapable
                  ? "OpenSSL 3.5+ ML-KEM capable"
                  : health.opensslVersion && health.opensslVersion !== "Unavailable"
                    ? health.opensslVersion
                    : "Python ssl + X.509 (no OpenSSL CLI)"
                : "Zero-wait fallback active"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Split-Pane Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Probe Controls + Mosca + Export */}
        <div className="xl:col-span-5 space-y-4">
          {/* Target Form & Quick Picks */}
          <div className="bento-card p-5 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runScan(inputDomain);
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <label htmlFor="scanner-domain" className="sr-only">
                Public domain
              </label>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-graphite/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="scanner-domain"
                  type="text"
                  value={inputDomain}
                  onChange={(e) => setInputDomain(e.target.value)}
                  placeholder="github.com, google.com, sbi.co.in"
                  className="w-full rounded-xl border border-[rgba(30,34,32,0.16)] bg-stone pl-9 pr-3 py-2.5 font-mono text-[13px] text-graphite placeholder:text-graphite/40 focus:border-pine focus:bg-surface"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-[13px] font-semibold text-stone hover:bg-pine-deep transition-colors disabled:opacity-65 cursor-pointer shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-copper" />
                ) : (
                  <Lock className="w-4 h-4 text-copper" />
                )}
                <span>{loading ? "Probing…" : "Scan"}</span>
              </button>
            </form>

            {errorMsg && (
              <div className="rounded-xl border border-copper bg-[rgba(184,78,39,0.08)] px-3 py-2 text-[12px] text-copper flex items-center justify-between gap-2">
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-graphite/55 mb-2 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-copper" />
                Public Domains
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PUBLIC_SAMPLES.map((opt) => {
                  const active = scan.target === opt.target;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={loading}
                      onClick={() => void runScan(opt.target)}
                      className={`rounded-full px-3 py-1 font-mono text-[11.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-pine text-stone"
                          : "bg-stone text-graphite/80 border border-[rgba(30,34,32,0.12)] hover:border-pine"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[rgba(30,34,32,0.09)]">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-graphite/55 mb-2 flex items-center gap-1.5">
                <Server className="w-3.5 h-3.5 text-copper" />
                Enterprise Lab Presets
              </p>
              <div className="space-y-1.5">
                {ENTERPRISE_PRESETS.map((p) => {
                  const active = scan.target === p.target;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={loading}
                      onClick={() => void runScan(p.target, true)}
                      className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? "bg-pine text-stone border-pine"
                          : "bg-stone text-graphite border-transparent hover:border-[rgba(18,53,44,0.28)]"
                      }`}
                    >
                      <span className="text-[12.5px] font-semibold">
                        {p.label}
                      </span>
                      <span
                        className={`font-mono text-[10px] truncate ${
                          active ? "text-stone/75" : "text-graphite/55"
                        }`}
                      >
                        {p.shortDesc.split(" · ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Mosca Slider Card */}
          <div className="bento-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-[17px] font-bold text-pine whitespace-nowrap">
                  Mosca Risk
                </h2>
                <span className="font-mono text-[11px] font-semibold text-copper whitespace-nowrap">
                  (X + Y &gt; Z)
                </span>
                <GlossaryChip termKey="MOSCA" label="?" plainMode={plainMode} />
              </div>
              <button
                type="button"
                onClick={() => setShowFineTune((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full border border-[rgba(30,34,32,0.14)] px-2.5 py-1 text-[11px] font-medium text-graphite/75 hover:border-pine cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 text-copper" />
                {showFineTune ? "Hide Y/Z" : "Tune Y/Z"}
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2 mb-2">
                <label
                  htmlFor="mosca-x"
                  className="text-[13px] font-semibold text-graphite"
                >
                  Data Shelf-Life <span className="font-mono text-copper">(X)</span>
                </label>
                <span className="font-display text-[22px] font-bold text-pine tnum">
                  {shelfLifeYears} {shelfLifeYears === 1 ? "yr" : "yrs"}
                </span>
              </div>
              <input
                id="mosca-x"
                type="range"
                min={1}
                max={25}
                step={1}
                value={shelfLifeYears}
                onChange={(e) => setShelfLifeYears(Number(e.target.value))}
                className="tg-slider"
              />
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {SHELF_LIFE_PRESETS.map((p) => (
                  <button
                    key={p.years}
                    type="button"
                    onClick={() => setShelfLifeYears(p.years)}
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[10.5px] cursor-pointer transition-colors ${
                      shelfLifeYears === p.years
                        ? "bg-copper text-surface"
                        : "bg-stone text-graphite/70 border border-[rgba(30,34,32,0.12)] hover:border-copper"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {showFineTune && (
              <div className="animate-reveal stone-tray p-3.5 grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11.5px] mb-1">
                    <span className="font-medium">Migration Y</span>
                    <span className="font-mono font-semibold text-pine tnum">
                      {migrationYears}y
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={8}
                    step={0.5}
                    value={migrationYears}
                    onChange={(e) => setMigrationYears(Number(e.target.value))}
                    className="tg-slider"
                    aria-label="Migration years"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11.5px] mb-1">
                    <span className="font-medium">Horizon Z</span>
                    <span className="font-mono font-semibold text-pine tnum">
                      {quantumHorizonYears}y
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={15}
                    step={1}
                    value={quantumHorizonYears}
                    onChange={(e) => setQuantumHorizonYears(Number(e.target.value))}
                    className="tg-slider"
                    aria-label="Quantum horizon years"
                  />
                </div>
              </div>
            )}

            {/* Gauge with non-overlapping Z pill below track */}
            <div>
              <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] mb-1.5 tnum">
                <span>
                  X ({shelfLifeYears}y) + Y ({migrationYears}y) ={" "}
                  <strong className="text-pine">{mosca.totalYears}y</strong>
                </span>
                <span className="text-copper font-semibold">
                  Horizon Z = {quantumHorizonYears}y
                </span>
              </div>
              <div className="relative pt-0.5 pb-6">
                <div className="relative h-7 rounded-lg bg-stone border border-[rgba(30,34,32,0.12)] overflow-visible">
                  <div
                    className="absolute inset-y-0 left-0 bg-copper rounded-l-lg transition-all duration-200 flex items-center pl-2 text-[10px] font-mono text-surface overflow-hidden whitespace-nowrap"
                    style={{ width: `${xPct}%` }}
                  >
                    {xPct > 22 ? `X:${shelfLifeYears}y` : ""}
                  </div>
                  <div
                    className="absolute inset-y-0 bg-pine transition-all duration-200 flex items-center justify-center text-[10px] font-mono text-stone overflow-hidden"
                    style={{ left: `${xPct}%`, width: `${yPct}%` }}
                  >
                    {yPct > 12 ? "Y" : ""}
                  </div>
                  <div
                    className="absolute -top-1.5 -bottom-1.5 w-[2.5px] bg-graphite z-10 transition-all duration-200"
                    style={{ left: `${zPct}%` }}
                    aria-hidden="true"
                  >
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-graphite px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-stone">
                      Z={quantumHorizonYears}y
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Verdict */}
            <div
              className={`rounded-xl p-3.5 ${
                mosca.atRisk
                  ? "bg-copper text-surface"
                  : mosca.verdictCode === "KEX_SHIELDED"
                    ? "bg-[rgba(18,53,44,0.09)] text-pine border border-[rgba(18,53,44,0.2)]"
                    : "bg-stone text-graphite border border-[rgba(30,34,32,0.12)]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="font-display text-[15px] font-bold">
                  {mosca.headline}
                </span>
                <span
                  className={`font-mono text-[9.5px] font-semibold px-2 py-0.5 rounded-full ${
                    mosca.atRisk
                      ? "bg-[rgba(255,255,255,0.2)] text-surface"
                      : "bg-surface text-pine"
                  }`}
                >
                  {mosca.rbiWindowLabel}
                </span>
              </div>
              <p
                className={`text-[12.5px] leading-snug ${
                  mosca.atRisk ? "text-surface/90" : "text-graphite/75"
                }`}
              >
                {mosca.plainEnglish}
              </p>
            </div>
          </div>

          {/* CycloneDX v1.6 CBOM Download Card */}
          <div className="rounded-[14px] bg-pine text-stone p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone/65">
                CycloneDX v1.6 Output
              </span>
              <GlossaryChip
                termKey="CBOM"
                label="What is CBOM?"
                plainMode={plainMode}
                tone="dark"
              />
            </div>
            <p className="text-[13px] text-stone/80 leading-snug mb-4">
              Download a valid, browser-generated Cryptographic Bill of Materials
              with OIDs, certificate metadata, Mosca X/Y/Z, and evidence hash.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-copper px-4 py-2.5 text-[13px] font-semibold text-surface hover:bg-copper-deep transition-colors cursor-pointer"
              >
                {downloaded ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>Download CBOM (.json)</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowCbomPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(245,246,244,0.28)] px-3.5 py-2.5 text-[12.5px] font-semibold text-stone hover:bg-[rgba(245,246,244,0.1)] cursor-pointer"
              >
                <Code2 className="w-4 h-4 text-copper" />
                <span>{showCbomPreview ? "Hide" : "JSON"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Cryptographic Passport + Claims + Preview */}
        <div
          key={`${scan.target}-${scan.evidence_id}`}
          className="xl:col-span-7 animate-reveal space-y-4"
        >
          {/* Provenance & Endpoint Header Card */}
          <div className="bento-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[rgba(30,34,32,0.09)]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                    scan.source === "live_tls"
                      ? "bg-pine text-stone"
                      : "bg-[rgba(184,78,39,0.12)] text-copper"
                  }`}
                >
                  {scan.source === "live_tls"
                    ? "Live TLS Handshake"
                    : scan.is_preset
                      ? "Seeded Enterprise Lab"
                      : "Instant Baseline Profile"}
                </span>
                <span className="font-mono text-[12.5px] font-semibold text-pine">
                  {scan.sample_label ? `${scan.sample_label} · ` : ""}
                  {scan.target}:{scan.port}
                </span>
              </div>
              <span className="font-mono text-[11px] text-graphite/55">
                ID: {scan.evidence_id}
              </span>
            </div>

            {/* 4 Key Telemetry Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="stone-tray p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55 mb-1">
                  Negotiated Protocol
                </p>
                <p className="font-display text-[26px] font-bold text-pine leading-none mb-1 tnum">
                  {scan.tls_version}
                </p>
                <p className="font-mono text-[11px] text-graphite/75 truncate" title={scan.cipher_suite}>
                  {scan.cipher_suite}
                </p>
                <p className="text-[11.5px] text-graphite/60 mt-1.5">
                  {scan.chain_verified ? "Valid cert chain" : "Chain warning"} ·{" "}
                  <span className="font-mono tnum">{scan.handshake_ms} ms</span>
                </p>
              </div>

              <div
                className={`rounded-[10px] border p-4 ${
                  scan.assessment.key_exchange_quantum_safe
                    ? "bg-[rgba(18,53,44,0.07)] border-[rgba(18,53,44,0.28)]"
                    : "bg-[rgba(184,78,39,0.08)] border-[rgba(184,78,39,0.38)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/65">
                    Key Exchange Group
                  </p>
                  <GlossaryChip
                    termKey={scan.assessment.key_exchange_quantum_safe ? "HYBRID" : "HNDL"}
                    label={scan.assessment.key_exchange_quantum_safe ? "Hybrid" : "Risk?"}
                    plainMode={plainMode}
                  />
                </div>
                <p
                  className={`font-mono font-bold text-pine leading-snug break-words mb-1 ${
                    scan.key_exchange_group.length > 20
                      ? "text-[13.5px]"
                      : "text-[18px]"
                  }`}
                >
                  {scan.key_exchange_group}
                </p>
                <p
                  className={`text-[12px] font-semibold flex items-center gap-1 ${
                    scan.assessment.key_exchange_quantum_safe
                      ? "text-pine"
                      : "text-copper"
                  }`}
                >
                  {scan.assessment.key_exchange_quantum_safe ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Hybrid post-quantum active</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>Classical only (HNDL exposed)</span>
                    </>
                  )}
                </p>
              </div>

              <div className="stone-tray p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55 mb-1">
                  Leaf Certificate
                </p>
                <p className="font-display text-[24px] font-bold text-pine leading-none mb-1 tnum">
                  {scan.certificate.algorithm_label}
                </p>
                <p className="font-mono text-[11px] text-graphite/72">
                  {scan.certificate.key_size} bits · {scan.certificate.signature_hash}
                </p>
                <p className="text-[11.5px] text-graphite/60 mt-1.5">
                  {scan.assessment.certificate_quantum_safe
                    ? "Quantum-safe signature"
                    : "Classical signature"}
                </p>
              </div>

              <div className="stone-tray p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55 mb-1">
                  Issuer &amp; Expiry
                </p>
                <p className="font-display text-[17px] font-bold text-pine leading-snug line-clamp-2 mb-1">
                  {scan.certificate.issuer}
                </p>
                <p className="font-mono text-[11px] text-graphite/72 tnum">
                  {scan.certificate.days_remaining} days left · {scan.certificate.san_count} SANs
                </p>
                <p className="font-mono text-[10px] text-graphite/50 mt-1 truncate">
                  SHA-256: {scan.certificate.sha256_fingerprint}…
                </p>
              </div>
            </div>

            {/* Assessment Summary Strip */}
            <div className="rounded-xl bg-stone border-l-4 border-copper px-4 py-3 text-[13px] text-graphite/82">
              <span className="font-mono text-[10.5px] uppercase tracking-wider font-semibold text-pine block mb-0.5">
                {scan.assessment.readiness_label}
              </span>
              <p className="leading-snug">{scan.assessment.plain_english_summary}</p>
              <p className="font-mono text-[10.5px] text-graphite/52 mt-1.5">
                {scan.fallback_reason ? scan.fallback_reason : scan.notes} · IP: {scan.resolved_ip}
              </p>
            </div>
          </div>

          {/* Claim-vs-Evidence Reconciliation */}
          <div className="bento-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper">
                  TrustGraph Reconciliation
                </p>
                <h2 className="font-display text-[19px] font-bold text-pine">
                  Vendor claim vs. live evidence
                </h2>
              </div>
            </div>

            <div className="space-y-2.5">
              {scan.assessment.claims.map((c) => (
                <div
                  key={c.id}
                  className="stone-tray p-4 flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-[13.5px] font-semibold text-pine leading-snug max-w-[440px]">
                      {c.claim}
                    </p>
                    <VerdictBadge verdict={c.verdict} />
                  </div>
                  <p className="text-[12.5px] text-graphite/75">
                    <strong className="text-graphite">Observed:</strong> {c.observed}
                  </p>
                  <p className="text-[11.5px] text-copper font-medium">
                    Next step: {c.next_step}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Expandable CBOM JSON Preview */}
          {showCbomPreview && (
            <div className="animate-reveal rounded-[14px] bg-graphite text-stone p-4 border border-[rgba(245,246,244,0.12)]">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[rgba(245,246,244,0.14)]">
                <span className="font-mono text-[11.5px] text-copper font-semibold">
                  trustgraph-cbom-{scan.target}-v1.6.json
                </span>
                <button
                  type="button"
                  onClick={() => setShowCbomPreview(false)}
                  className="font-mono text-[11px] text-stone/65 hover:text-stone cursor-pointer"
                >
                  Close ×
                </button>
              </div>
              <pre className="font-mono text-[11px] leading-relaxed text-stone/88 max-h-80 overflow-auto tg-scroll">
                {cbomJson}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
