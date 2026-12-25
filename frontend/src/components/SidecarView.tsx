import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { TRAFFIC_MODE_ORDER, TRAFFIC_MODES } from "../data/trafficModes";
import { FIPS_OBJECT_SIZES } from "../data/trustgraphData";
import type { TrafficModeId } from "../types/scan";
import { GlossaryChip } from "./GlossaryChip";

interface SidecarViewProps {
  plainMode: boolean;
}

export function SidecarView({ plainMode }: SidecarViewProps) {
  const [modeId, setModeId] = useState<TrafficModeId>("aegis_hybrid");
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayNonce, setReplayNonce] = useState(0);

  const spec = TRAFFIC_MODES[modeId];
  const packetIndices =
    modeId === "classical"
      ? [0]
      : modeId === "naive_pqc"
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        : [0, 1, 2];

  const maxFipsBytes = 3309;

  return (
    <div className="animate-reveal space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-copper block mb-1.5">
            Module 02 · Packet &amp; Handshake Lab
          </span>
          <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] text-pine leading-tight">
            Zero-Code Sidecar Traffic Simulator
          </h1>
          <p className="text-[14.5px] text-graphite/72 mt-1 max-w-[680px]">
            {plainMode
              ? "Switch between three modes to watch packets squeeze through a 1,500-byte network doorway—and see why a drop-in Rust guard avoids traffic jams and rewrites."
              : "Compares classical TLS (RSA-2048 + ECDHE), naive uncached ML-KEM-768 + ML-DSA-65 exceeding TCP MTU, and the AegisPQC hybrid proxy with TLS 1.3 PSK session ticket caching."}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(30,34,32,0.16)] bg-surface px-3.5 py-2 text-[12.5px] font-semibold text-pine hover:border-pine cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5 text-copper" /> : <Play className="w-3.5 h-3.5 text-copper" />}
            <span>{isPlaying ? "Pause" : "Resume"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPlaying(true);
              setReplayNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-pine px-3.5 py-2 text-[12.5px] font-semibold text-stone hover:bg-pine-deep cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-copper" />
            <span>Replay Burst</span>
          </button>
        </div>
      </div>

      {/* 3-Mode Switcher Cards */}
      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
        role="tablist"
        aria-label="Traffic modes"
      >
        {TRAFFIC_MODE_ORDER.map((id) => {
          const item = TRAFFIC_MODES[id];
          const active = id === modeId;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setModeId(id);
                setReplayNonce((n) => n + 1);
                setIsPlaying(true);
              }}
              className={`rounded-[14px] p-4 text-left border transition-colors duration-150 cursor-pointer ${
                active
                  ? "bg-pine text-stone border-pine shadow-[0_10px_24px_rgba(18,53,44,0.14)]"
                  : "bg-surface text-graphite border-[rgba(30,34,32,0.14)] hover:border-[rgba(18,53,44,0.4)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-display text-[16px] font-bold">
                  {item.shortLabel}
                </span>
                <span
                  className={`font-mono text-[10.5px] font-semibold rounded-full px-2 py-0.5 tnum ${
                    active
                      ? "bg-copper text-surface"
                      : "bg-stone text-pine border border-[rgba(30,34,32,0.14)]"
                  }`}
                >
                  {item.handshakeKb} KB
                </span>
              </div>
              <p
                className={`text-[12px] leading-snug ${
                  active ? "text-stone/90" : "text-graphite/75"
                }`}
              >
                {item.id === "classical"
                  ? "RSA-2048 + ECDHE · ~1.8 ms"
                  : item.id === "naive_pqc"
                    ? "ML-KEM-768 + ML-DSA-65 · ~11.4 ms"
                    : "X25519 + ML-KEM-768 + PSK · ~2.9 ms"}
              </p>
            </button>
          );
        })}
      </div>

      {/* Animated Network Stage */}
      <div className="bento-card overflow-hidden">
        {/* Alert Banner */}
        <div
          key={`hdr-${modeId}`}
          className={`animate-reveal px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b ${
            spec.verdictTone === "critical" || spec.verdictTone === "warning"
              ? "bg-copper text-surface border-copper"
              : "bg-pine text-stone border-pine"
          }`}
        >
          <div className="flex items-center gap-2">
            {spec.verdictTone === "critical" ? (
              <ShieldAlert className="w-4.5 h-4.5 animate-alert-pulse shrink-0" />
            ) : spec.verdictTone === "warning" ? (
              <AlertTriangle className="w-4.5 h-4.5 animate-alert-pulse shrink-0" />
            ) : (
              <ShieldCheck className="w-4.5 h-4.5 text-copper shrink-0" />
            )}
            <span className="font-mono text-[11px] font-semibold tracking-wider uppercase">
              {spec.verdictBadge}
            </span>
          </div>
          <span className="text-[12.5px] font-medium opacity-92">
            {spec.alertHeadline}
          </span>
        </div>

        {/* SVG Simulation Canvas */}
        <div className="dot-canvas p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[11.5px] font-semibold text-pine">
              {spec.title}
            </span>
            <div className="flex items-center gap-2">
              <GlossaryChip termKey="MTU" label="1,500B MTU?" plainMode={plainMode} />
              <GlossaryChip termKey="PSK" label="PSK Cache?" plainMode={plainMode} />
            </div>
          </div>

          <svg
            key={`svg-${modeId}-${replayNonce}-${isPlaying}`}
            viewBox="0 0 860 220"
            className="w-full h-auto"
            role="img"
            aria-label={`Animated packet flow for ${spec.title}`}
          >
            <defs>
              <marker
                id="pineArrow"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#12352C" />
              </marker>
            </defs>

            <line
              x1="158"
              y1="108"
              x2="700"
              y2="108"
              stroke="rgba(18,53,44,0.38)"
              strokeWidth="2.5"
              strokeDasharray={spec.exceedsMtu ? "7 5" : undefined}
              markerEnd="url(#pineArrow)"
            />
            <line
              x1="700"
              y1="138"
              x2="162"
              y2="138"
              stroke="rgba(30,34,32,0.18)"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />

            {/* MTU Gate */}
            <g transform="translate(335, 36)">
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="138"
                stroke={spec.exceedsMtu ? "#B84E27" : "#12352C"}
                strokeWidth={spec.exceedsMtu ? "3" : "2"}
                strokeDasharray="6 4"
              />
              <rect
                x="-70"
                y="-20"
                width="140"
                height="24"
                rx="12"
                fill={spec.exceedsMtu ? "#B84E27" : "#FFFFFF"}
                stroke={spec.exceedsMtu ? "#B84E27" : "#12352C"}
                strokeWidth="1.3"
              />
              <text
                x="0"
                y="-4"
                textAnchor="middle"
                fill={spec.exceedsMtu ? "#FFFFFF" : "#12352C"}
                fontSize="9.5"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {spec.exceedsMtu ? "MTU EXCEEDED (1,500 B)" : "1,500 B TCP MTU GATE"}
              </text>

              {spec.exceedsMtu && (
                <g transform="translate(0, 152)">
                  <rect x="-80" y="-12" width="160" height="24" rx="12" fill="#B84E27" />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    11 FRAGMENTS · TIMEOUT!
                  </text>
                </g>
              )}
            </g>

            {/* Animated Packets */}
            {packetIndices.map((idx) => {
              const beginDelay =
                modeId === "naive_pqc"
                  ? idx * 0.24
                  : modeId === "aegis_hybrid"
                    ? idx * 0.55
                    : 0;
              const yOffset =
                modeId === "naive_pqc"
                  ? ((idx % 3) - 1) * 14
                  : modeId === "aegis_hybrid"
                    ? (idx - 1) * 7
                    : 0;
              const width =
                modeId === "classical" ? 40 : modeId === "naive_pqc" ? 26 : 48;
              const fill =
                modeId === "classical"
                  ? "#B84E27"
                  : modeId === "naive_pqc"
                    ? idx % 2 === 0
                      ? "#B84E27"
                      : "#1E2220"
                    : idx === 1
                      ? "#B84E27"
                      : "#12352C";

              return (
                <g key={`p-${idx}`} transform={`translate(0, ${yOffset})`}>
                  <rect
                    x="0"
                    y="98"
                    width={width}
                    height="20"
                    rx="6"
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                  >
                    {isPlaying ? (
                      <animate
                        attributeName="x"
                        from="145"
                        to="672"
                        dur={`${spec.packetDurationSec}s`}
                        begin={`${beginDelay}s`}
                        repeatCount="indefinite"
                      />
                    ) : (
                      <set
                        attributeName="x"
                        to={String(190 + idx * (modeId === "naive_pqc" ? 36 : 130))}
                      />
                    )}
                    {isPlaying && (
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0"
                        keyTimes="0;0.08;0.9;1"
                        dur={`${spec.packetDurationSec}s`}
                        begin={`${beginDelay}s`}
                        repeatCount="indefinite"
                      />
                    )}
                  </rect>
                  <text
                    y="112"
                    fill="#FFFFFF"
                    fontSize="8.5"
                    fontWeight="600"
                    fontFamily="'JetBrains Mono', monospace"
                    textAnchor="middle"
                  >
                    {isPlaying ? (
                      <animate
                        attributeName="x"
                        from={String(145 + width / 2)}
                        to={String(672 + width / 2)}
                        dur={`${spec.packetDurationSec}s`}
                        begin={`${beginDelay}s`}
                        repeatCount="indefinite"
                      />
                    ) : (
                      <set
                        attributeName="x"
                        to={String(
                          190 + idx * (modeId === "naive_pqc" ? 36 : 130) + width / 2
                        )}
                      />
                    )}
                    {modeId === "classical"
                      ? "1.4K"
                      : modeId === "naive_pqc"
                        ? `F${idx + 1}`
                        : idx === 0
                          ? "HYBR"
                          : idx === 1
                            ? "PSK"
                            : "TLS"}
                  </text>
                </g>
              );
            })}

            {/* Client */}
            <g transform="translate(86, 114)">
              <rect
                x="-68"
                y="-44"
                width="136"
                height="88"
                rx="12"
                fill="#FFFFFF"
                stroke="#12352C"
                strokeWidth="1.6"
              />
              <text y="-16" textAnchor="middle" fill="#B84E27" fontSize="9.5" fontWeight="600" fontFamily="'JetBrains Mono', monospace">
                CLIENT / APP
              </text>
              <text y="5" textAnchor="middle" fill="#12352C" fontSize="14.5" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">
                Mobile &amp; API
              </text>
              <text y="25" textAnchor="middle" fill="#4E5552" fontSize="10" fontFamily="'JetBrains Mono', monospace">
                {spec.handshakeKb} KB Handshake
              </text>
            </g>

            {/* Sidecar */}
            {spec.sidecarActive ? (
              <g transform="translate(536, 114)">
                <rect
                  x="-78"
                  y="-54"
                  width="156"
                  height="108"
                  rx="14"
                  fill="#12352C"
                  stroke="#B84E27"
                  strokeWidth="2.2"
                />
                <text y="-28" textAnchor="middle" fill="#C9D6D2" fontSize="9" fontFamily="'JetBrains Mono', monospace">
                  RUST ZERO-CODE PROXY
                </text>
                <text y="-4" textAnchor="middle" fill="#FFFFFF" fontSize="14.5" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">
                  AegisPQC Sidecar
                </text>
                <text y="16" textAnchor="middle" fill="#E3EAE7" fontSize="10" fontFamily="'JetBrains Mono', monospace">
                  X25519 + ML-KEM-768
                </text>
                <rect x="-54" y="27" width="108" height="20" rx="10" fill="#B84E27" />
                <text y="40" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600" fontFamily="'JetBrains Mono', monospace">
                  PSK CACHE · HIT
                </text>
              </g>
            ) : (
              <g transform="translate(536, 114)">
                <rect
                  x="-66"
                  y="-34"
                  width="132"
                  height="68"
                  rx="12"
                  fill="rgba(255,255,255,0.8)"
                  stroke="rgba(30,34,32,0.28)"
                  strokeWidth="1.2"
                  strokeDasharray="5 4"
                />
                <text y="-3" textAnchor="middle" fill="#4E5552" fontSize="11" fontWeight="600" fontFamily="'Plus Jakarta Sans', sans-serif">
                  No Sidecar Active
                </text>
                <text y="15" textAnchor="middle" fill="#68706C" fontSize="9.5" fontFamily="'JetBrains Mono', monospace">
                  {modeId === "classical" ? "Direct Legacy Path" : "Direct Raw PQC"}
                </text>
              </g>
            )}

            {/* Backend */}
            <g transform="translate(772, 114)">
              <rect
                x="-70"
                y="-44"
                width="140"
                height="88"
                rx="12"
                fill="#FFFFFF"
                stroke={modeId === "naive_pqc" ? "#B84E27" : "#12352C"}
                strokeWidth="1.6"
              />
              <text y="-16" textAnchor="middle" fill="#B84E27" fontSize="9.5" fontWeight="600" fontFamily="'JetBrains Mono', monospace">
                {spec.sidecarActive ? "UNTOUCHED" : "LEGACY SERVICE"}
              </text>
              <text y="5" textAnchor="middle" fill="#12352C" fontSize="14.5" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">
                Core Backend
              </text>
              <text
                y="25"
                textAnchor="middle"
                fill={modeId === "naive_pqc" ? "#B84E27" : "#4E5552"}
                fontSize="10"
                fontWeight="600"
                fontFamily="'JetBrains Mono', monospace"
              >
                {spec.backendChanges}
              </text>
            </g>
          </svg>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[rgba(30,34,32,0.1)] divide-x divide-y lg:divide-y-0 divide-[rgba(30,34,32,0.09)]">
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55">
              Handshake Size
            </p>
            <p className="font-display text-[25px] font-bold text-pine tnum">
              ~{spec.handshakeKb} KB
            </p>
            <p className="font-mono text-[10.5px] text-graphite/55 tnum">
              {spec.handshakeBytes.toLocaleString()} bytes
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55">
              Latency Overhead
            </p>
            <p className="font-display text-[25px] font-bold text-pine tnum">
              ~{spec.latencyMs} ms
            </p>
            <p className="text-[11.5px] text-graphite/60">
              {modeId === "classical"
                ? "Fast, quantum-breakable"
                : modeId === "naive_pqc"
                  ? "Middlebox stall risk"
                  : "Production-grade"}
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55">
              TCP Segments
            </p>
            <p className="font-display text-[25px] font-bold text-pine tnum">
              {spec.tcpPackets} {spec.tcpPackets === 1 ? "packet" : "packets"}
            </p>
            <p className="text-[11.5px] text-graphite/60">
              {spec.exceedsMtu ? "Exceeds 1,500 B MTU" : "Smooth MTU fit"}
            </p>
          </div>
          <div className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-graphite/55">
              Backend Diff
            </p>
            <p className="font-display text-[20px] font-bold text-pine flex items-center gap-1.5 mt-0.5">
              {spec.sidecarActive && (
                <CheckCircle2 className="w-4.5 h-4.5 text-copper shrink-0" />
              )}
              <span>{spec.backendChanges}</span>
            </p>
            <p className="text-[11.5px] text-graphite/60">
              {spec.sidecarActive ? "Drop-in Rust proxy" : modeId === "naive_pqc" ? "Stack overhaul" : "No PQC layer"}
            </p>
          </div>
        </div>
      </div>

      {/* Breakdown + FIPS Object Sizes */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6 bento-card p-5 space-y-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-copper">
            {plainMode ? "What's Happening (Simple)" : "Technical Summary"}
          </p>
          <p className="text-[14px] text-graphite/82 leading-relaxed">
            {plainMode ? spec.plainEnglish : spec.alertDetail}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {spec.wireBreakdown.map((w) => (
              <div key={w.label} className="stone-tray p-3">
                <p className="font-mono text-[9.5px] uppercase text-graphite/55">
                  {w.label}
                </p>
                <p className="font-mono text-[13px] font-bold text-pine tnum mt-0.5">
                  {w.size}
                </p>
                <p className="text-[11px] text-graphite/62 mt-0.5 leading-snug">
                  {w.note}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-6 bento-card p-5">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-[18px] font-bold text-pine">
                Why raw PQC overflows packets
              </h2>
              <p className="text-[11.5px] text-graphite/60">
                Standard object sizes in bytes (FIPS 203/204, RFC 7748, PKCS #1)
              </p>
            </div>
            <span className="font-mono text-[10px] rounded-full bg-stone px-2 py-0.5 text-pine border border-[rgba(30,34,32,0.12)]">
              Bytes
            </span>
          </div>
          <div className="space-y-3">
            {FIPS_OBJECT_SIZES.map((obj) => (
              <div key={obj.name}>
                <div className="flex justify-between text-[12px] mb-1">
                  <span>
                    <strong className="font-mono text-pine">{obj.name}</strong>{" "}
                    <span className="text-graphite/60">{obj.kind}</span>
                  </span>
                  <span className="font-mono font-semibold text-graphite tnum">
                    {obj.bytes.toLocaleString()} B
                  </span>
                </div>
                <div className="h-3 rounded-full bg-stone overflow-hidden">
                  <div
                    className={`h-full rounded-full ${obj.pqc ? "bg-copper" : "bg-pine"}`}
                    style={{ width: `${Math.max(2, (obj.bytes / maxFipsBytes) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
