import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ShieldBan,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import type { TelemetryEvent } from "../types/scan";
import { GlossaryChip } from "./GlossaryChip";

interface DowngradeViewProps {
  plainMode: boolean;
}

function makeSessionId(): string {
  const chars = "0123456789ABCDEF";
  let out = "SID-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function DowngradeView({ plainMode }: DowngradeViewProps) {
  const [enforceHybridOnly, setEnforceHybridOnly] = useState(true);
  const [blockedCount, setBlockedCount] = useState(0);
  const [exposedCount, setExposedCount] = useState(0);
  const [cleanCount, setCleanCount] = useState(1);
  const [outcome, setOutcome] = useState<"idle" | "blocked" | "downgraded" | "clean">("idle");
  const [copied, setCopied] = useState(false);
  const [bump, setBump] = useState(0);
  const [events, setEvents] = useState<TelemetryEvent[]>([
    {
      id: "evt-seed",
      timestamp: "2026-12-25T11:40:12.401Z",
      event_type: "HANDSHAKE_VERIFIED",
      severity: "INFO",
      policy_enforce_hybrid_only: true,
      client_offered: ["X25519MLKEM768", "X25519"],
      wire_after_mitm: ["X25519MLKEM768", "X25519"],
      action_taken: "ALLOW_HYBRID_SESSION",
      reason: "Hybrid key_share X25519MLKEM768 verified intact.",
      outcome_plain: "Normal quantum-safe session established.",
      session_id: "SID-8A2C91",
      latency_ms: 2.8,
    },
  ]);

  function fireAttack() {
    const sid = makeSessionId();
    const now = new Date().toISOString();
    if (enforceHybridOnly) {
      setBlockedCount((c) => c + 1);
      setOutcome("blocked");
      setEvents((prev) =>
        [
          {
            id: `evt-${Date.now()}`,
            timestamp: now,
            event_type: "MITM_DOWNGRADE_BLOCKED",
            severity: "BLOCKED" as const,
            policy_enforce_hybrid_only: true,
            client_offered: ["X25519MLKEM768", "X25519", "RSA-2048"],
            wire_after_mitm: ["X25519", "RSA-2048"],
            action_taken: "TERMINATE_HANDSHAKE (alert: handshake_failure)",
            reason: "ML-KEM-768 key_share stripped. Policy forbids classical fallback.",
            outcome_plain: "Attack blocked! Connection dropped before any data moved.",
            session_id: sid,
            latency_ms: 0.4,
          },
          ...prev,
        ].slice(0, 8)
      );
    } else {
      setExposedCount((c) => c + 1);
      setOutcome("downgraded");
      setEvents((prev) =>
        [
          {
            id: `evt-${Date.now()}`,
            timestamp: now,
            event_type: "SILENT_DOWNGRADE_EXPOSED",
            severity: "CRITICAL" as const,
            policy_enforce_hybrid_only: false,
            client_offered: ["X25519MLKEM768", "X25519", "RSA-2048"],
            wire_after_mitm: ["X25519", "RSA-2048"],
            action_taken: "FALLBACK_TO_CLASSICAL_RSA",
            reason: "enforce_hybrid_only=false permitted silent downgrade to crackable RSA.",
            outcome_plain: "Silent downgrade succeeded — traffic is now harvestable for later decryption.",
            session_id: sid,
            latency_ms: 1.9,
          },
          ...prev,
        ].slice(0, 8)
      );
    }
    setBump((b) => b + 1);
  }

  function fireClean() {
    setCleanCount((c) => c + 1);
    setOutcome("clean");
    setBump((b) => b + 1);
    setEvents((prev) =>
      [
        {
          id: `evt-${Date.now()}`,
          timestamp: new Date().toISOString(),
          event_type: "HANDSHAKE_VERIFIED",
          severity: "INFO" as const,
          policy_enforce_hybrid_only: enforceHybridOnly,
          client_offered: ["X25519MLKEM768", "X25519"],
          wire_after_mitm: ["X25519MLKEM768", "X25519"],
          action_taken: "ALLOW_HYBRID_SESSION",
          reason: "Hybrid X25519MLKEM768 present and unmodified.",
          outcome_plain: "Clean protected session admitted.",
          session_id: makeSessionId(),
          latency_ms: 2.9,
        },
        ...prev,
      ].slice(0, 8)
    );
  }

  function copyLatest() {
    if (!events[0]) return;
    navigator.clipboard
      ?.writeText(JSON.stringify(events[0], null, 2))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
  }

  return (
    <div className="animate-reveal space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-copper">
            Module 03 · Policy Enforcement Engine
          </span>
          <GlossaryChip termKey="MITM" label="What is MITM?" plainMode={plainMode} />
        </div>
        <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-pine leading-tight">
          Anti-Downgrade Attack &amp; Policy Playground
        </h1>
        <p className="text-[14.5px] text-graphite/72 mt-1 max-w-[700px]">
          {plainMode
            ? "Flip the YAML switch below between true and false, then simulate an attacker deleting the quantum-safe lock option mid-connection."
            : "Simulates an active MITM stripping ML-KEM-768 from ClientHello. Compare silent fallback to RSA against fail-closed termination and structured JSON security telemetry."}
        </p>
      </div>

      {/* Top Counter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[14px] bg-pine text-stone p-5 flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-stone/65 mb-1">
              Blocked Downgrades
            </p>
            <p key={`b-${blockedCount}`} className="animate-reveal font-display text-[36px] font-bold leading-none tnum">
              {blockedCount}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[rgba(245,246,244,0.12)]">
            <ShieldBan className="w-5 h-5 text-copper" />
          </span>
        </div>

        <div
          className={`rounded-[14px] border p-5 flex items-center justify-between ${
            exposedCount > 0
              ? "bg-copper text-surface border-copper"
              : "bg-surface text-graphite border-[rgba(30,34,32,0.12)]"
          }`}
        >
          <div>
            <p
              className={`font-mono text-[10px] uppercase tracking-[0.12em] mb-1 ${
                exposedCount > 0 ? "text-surface/80" : "text-graphite/55"
              }`}
            >
              Silent Fallbacks Allowed
            </p>
            <p key={`e-${exposedCount}`} className="animate-reveal font-display text-[36px] font-bold leading-none tnum">
              {exposedCount}
            </p>
          </div>
          <span
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              exposedCount > 0 ? "bg-[rgba(255,255,255,0.2)]" : "bg-stone text-copper"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>

        <div className="bento-card p-5 flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-graphite/55 mb-1">
              Clean Hybrid Sessions
            </p>
            <p key={`c-${cleanCount}`} className="animate-reveal font-display text-[36px] font-bold text-pine leading-none tnum">
              {cleanCount}
            </p>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[rgba(18,53,44,0.08)] text-pine">
            <ShieldCheck className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Main Split Console */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: YAML Policy + Attack Buttons + Wire Diff */}
        <div className="xl:col-span-6 flex flex-col gap-4">
          <div className="bento-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[rgba(30,34,32,0.1)] bg-stone">
              <span className="font-mono text-[12px] font-semibold text-pine">
                aegis-policy.yaml
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={enforceHybridOnly}
                onClick={() => setEnforceHybridOnly((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                  enforceHybridOnly
                    ? "bg-pine text-stone"
                    : "bg-copper text-surface"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-surface" />
                enforce_hybrid_only: {enforceHybridOnly ? "true" : "false"}
              </button>
            </div>
            <div className="bg-graphite text-stone p-4 font-mono text-[12px] leading-relaxed overflow-x-auto">
              <div><span className="text-stone/50">sidecar:</span> aegispqc-rust-v1.4</div>
              <div><span className="text-stone/50">tls.min_version:</span> &quot;1.3&quot;</div>
              <div><span className="text-stone/50">tls.allowed_groups:</span> [&quot;X25519MLKEM768&quot;]</div>
              <div className="flex items-center gap-2 my-1">
                <span className="text-stone/50">tls.enforce_hybrid_only:</span>
                <button
                  type="button"
                  onClick={() => setEnforceHybridOnly((v) => !v)}
                  className={`rounded-md px-2 py-0.5 font-semibold text-[11.5px] cursor-pointer ${
                    enforceHybridOnly
                      ? "bg-stone text-pine"
                      : "bg-copper text-surface"
                  }`}
                >
                  {enforceHybridOnly ? "true" : "false"}
                </button>
                <span className="text-stone/45 text-[10px]">← click</span>
              </div>
              <div>
                <span className="text-stone/50">on_downgrade:</span>{" "}
                <span className={enforceHybridOnly ? "text-stone" : "text-copper"}>
                  {enforceHybridOnly
                    ? '"terminate_and_emit_json_event"'
                    : '"allow_classical_fallback"  # EXPOSED'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={fireAttack}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-copper px-4 py-3 text-[13.5px] font-semibold text-surface hover:bg-copper-deep transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4 shrink-0" />
              <span>Simulate MITM Cipher-Downgrade Attack</span>
            </button>
            <button
              type="button"
              onClick={fireClean}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-pine bg-surface px-4 py-3 text-[13px] font-semibold text-pine hover:bg-[rgba(18,53,44,0.06)] transition-colors cursor-pointer shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Clean Client</span>
            </button>
          </div>

          <div key={`wire-${bump}-${enforceHybridOnly}`} className="animate-reveal bento-card p-4 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper mb-3">
              ClientHello Wire Inspector
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-[11.5px]">
              <div className="stone-tray p-3">
                <p className="text-[9.5px] uppercase text-graphite/50 mb-1.5">1. Client Offers</p>
                <p className="font-bold text-pine">X25519MLKEM768</p>
                <p className="text-graphite/68">X25519</p>
                <p className="text-graphite/55">RSA-2048</p>
              </div>
              <div className="stone-tray p-3 border-[rgba(184,78,39,0.35)]">
                <p className="text-[9.5px] uppercase text-copper font-semibold mb-1.5">
                  {outcome === "clean" ? "2. Clean Wire" : "2. MITM Strips"}
                </p>
                <p
                  className={
                    outcome === "clean"
                      ? "font-bold text-pine"
                      : "line-through text-copper/60 decoration-copper decoration-2"
                  }
                >
                  X25519MLKEM768
                </p>
                <p className="text-graphite/75">X25519</p>
                <p className="text-graphite/62">
                  {outcome === "clean" ? "(intact)" : "RSA forced"}
                </p>
              </div>
              <div
                className={`rounded-[10px] p-3 border ${
                  outcome === "blocked"
                    ? "bg-pine text-stone border-pine"
                    : outcome === "downgraded"
                      ? "bg-copper text-surface border-copper"
                      : "stone-tray"
                }`}
              >
                <p className={`text-[9.5px] uppercase mb-1.5 ${outcome === "blocked" || outcome === "downgraded" ? "opacity-75" : "text-graphite/50"}`}>
                  3. Decision
                </p>
                {outcome === "blocked" && (
                  <>
                    <p className="font-bold flex items-center gap-1">
                      <ShieldBan className="w-3.5 h-3.5 text-copper" />
                      ABORTED
                    </p>
                    <p className="text-[10.5px] text-stone/80 mt-1">Fail-closed</p>
                  </>
                )}
                {outcome === "downgraded" && (
                  <>
                    <p className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      EXPOSED
                    </p>
                    <p className="text-[10.5px] text-surface/85 mt-1">Silent RSA</p>
                  </>
                )}
                {outcome === "clean" && (
                  <>
                    <p className="font-bold text-pine flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-copper" />
                      ADMITTED
                    </p>
                    <p className="text-[10.5px] text-graphite/65 mt-1">Hybrid OK</p>
                  </>
                )}
                {outcome === "idle" && (
                  <>
                    <p className="font-bold text-pine">READY</p>
                    <p className="text-[10.5px] text-graphite/60 mt-1">Run simulation</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Structured JSON Audit Console */}
        <div className="xl:col-span-6 flex flex-col rounded-[14px] bg-graphite text-stone border border-[rgba(30,34,32,0.2)] overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[rgba(245,246,244,0.12)] bg-pine">
            <span className="font-mono text-[11.5px] font-semibold text-stone">
              Security Telemetry Console · JSON
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={copyLatest}
                className="inline-flex items-center gap-1 rounded-lg bg-[rgba(245,246,244,0.12)] px-2.5 py-1 font-mono text-[10.5px] text-stone hover:bg-[rgba(245,246,244,0.2)] cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-copper" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => setEvents([])}
                className="rounded-lg bg-[rgba(245,246,244,0.1)] p-1.5 text-stone/75 hover:text-stone cursor-pointer"
                aria-label="Clear audit log"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 p-3.5 space-y-2.5 max-h-[410px] overflow-y-auto tg-scroll font-mono text-[11px]">
            {events.length === 0 ? (
              <p className="py-12 text-center text-stone/45">
                Console cleared. Fire a simulated MITM downgrade to log telemetry.
              </p>
            ) : (
              events.map((ev) => (
                <div
                  key={ev.id}
                  className={`animate-reveal rounded-xl border p-3 ${
                    ev.severity === "BLOCKED"
                      ? "border-[rgba(245,246,244,0.2)] bg-[rgba(18,53,44,0.72)]"
                      : ev.severity === "CRITICAL"
                        ? "border-copper bg-[rgba(184,78,39,0.22)]"
                        : "border-[rgba(245,246,244,0.1)] bg-[rgba(245,246,244,0.04)]"
                  }`}
                >
                  <div className="flex flex-wrap justify-between gap-2 mb-1">
                    <span className="font-semibold text-stone">
                      <span className="text-copper mr-1.5">[{ev.severity}]</span>
                      {ev.event_type}
                    </span>
                    <span className="text-stone/55 text-[10px]">
                      {ev.session_id} · {ev.latency_ms} ms
                    </span>
                  </div>
                  {plainMode && (
                    <p className="font-sans text-[12px] text-stone/85 mb-1.5">
                      {ev.outcome_plain}
                    </p>
                  )}
                  <pre className="text-[10.5px] leading-snug text-stone/72 whitespace-pre-wrap break-words">
{`{
  "timestamp": "${ev.timestamp}",
  "enforce_hybrid_only": ${ev.policy_enforce_hybrid_only},
  "wire_after_mitm": ${JSON.stringify(ev.wire_after_mitm)},
  "action": "${ev.action_taken}"
}`}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
