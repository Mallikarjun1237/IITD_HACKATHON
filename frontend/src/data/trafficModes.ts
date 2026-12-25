import type { TrafficModeId } from "../types/scan";

export interface PacketChunk {
  label: string;
  bytes: number;
  kind: "classical" | "pqc" | "meta";
}

export interface TrafficModeSpec {
  id: TrafficModeId;
  shortLabel: string;
  title: string;
  subtitle: string;
  handshakeKb: number;
  handshakeBytes: number;
  latencyMs: number;
  tcpPackets: number;
  mtuLimitBytes: number;
  exceedsMtu: boolean;
  backendChanges: string;
  sidecarActive: boolean;
  verdictBadge: string;
  verdictTone: "critical" | "warning" | "verified";
  alertHeadline: string;
  alertDetail: string;
  plainEnglish: string;
  packetDurationSec: number;
  chunks: PacketChunk[];
  wireBreakdown: { label: string; size: string; note: string }[];
}

export const TRAFFIC_MODES: Record<TrafficModeId, TrafficModeSpec> = {
  classical: {
    id: "classical",
    shortLabel: "Classical TLS",
    title: "Classical TLS (RSA-2048 + ECDHE)",
    subtitle: "Fast today, quietly exposed to future quantum decryption",
    handshakeKb: 1.4,
    handshakeBytes: 1420,
    latencyMs: 1.8,
    tcpPackets: 1,
    mtuLimitBytes: 1500,
    exceedsMtu: false,
    backendChanges: "None (baseline legacy)",
    sidecarActive: false,
    verdictBadge: "VULNERABLE TO HNDL / SHOR'S ALGORITHM",
    verdictTone: "critical",
    alertHeadline: "Fast (~1.8 ms), yet quantum-breakable",
    alertDetail:
      "Fits cleanly inside a single 1,500-byte TCP packet, which makes dashboards look healthy—but recorded sessions can be decrypted once Shor's algorithm runs at scale.",
    plainEnglish:
      "Today's default lock is lightweight and fast. The catch: anyone secretly copying encrypted banking traffic right now could crack it open later with a quantum computer.",
    packetDurationSec: 1.6,
    chunks: [
      { label: "ClientHello (X25519)", bytes: 32, kind: "classical" },
      { label: "RSA-2048 Cert Sig", bytes: 256, kind: "classical" },
      { label: "TLS Framing + Headers", bytes: 1132, kind: "meta" },
    ],
    wireBreakdown: [
      { label: "X25519 Public Key", size: "32 B", note: "Broken by Shor's algorithm" },
      { label: "RSA-2048 Signature", size: "256 B", note: "Legacy identity proof" },
      { label: "Single-Packet Fit", size: "1,420 / 1,500 B", note: "No TCP fragmentation" },
    ],
  },
  naive_pqc: {
    id: "naive_pqc",
    shortLabel: "Naive Raw PQC",
    title: "Naive Raw PQC (ML-KEM-768 + ML-DSA-65)",
    subtitle: "Heavy uncached post-quantum certs overflow the 1,500-byte TCP MTU",
    handshakeKb: 14.8,
    handshakeBytes: 15155,
    latencyMs: 11.4,
    tcpPackets: 11,
    mtuLimitBytes: 1500,
    exceedsMtu: true,
    backendChanges: "Major rewrite required",
    sidecarActive: false,
    verdictBadge: "MTU EXCEEDED · FRAGMENTATION & TIMEOUT RISK",
    verdictTone: "warning",
    alertHeadline: "14.8 KB handshake overflows 1,500 B MTU (~11 TCP segments)",
    alertDetail:
      "Replacing every key and certificate chain naively with raw ML-KEM-768 + ML-DSA-65 (3,309 B signatures × chain) balloons the handshake across ~11 packets—triggering firewall drops and payment timeouts on legacy middleboxes.",
    plainEnglish:
      "Imagine mailing a sofa through a letter slot. The new quantum-safe certificates are much bigger than old ones, so cramming them in raw splits every connection into many pieces and stalls older bank gear.",
    packetDurationSec: 3.8,
    chunks: [
      { label: "ML-KEM-768 Key Share", bytes: 1184, kind: "pqc" },
      { label: "ML-DSA-65 Leaf + Chain", bytes: 9927, kind: "pqc" },
      { label: "TLS Certs + Extensions", bytes: 4044, kind: "meta" },
    ],
    wireBreakdown: [
      { label: "ML-KEM-768 Key Share", size: "1,184 B", note: "37× larger than X25519" },
      { label: "ML-DSA-65 Signature", size: "3,309 B × chain", note: "13× larger than RSA-2048 sig" },
      { label: "Middlebox Impact", size: "~11 packets", note: "Fragmentation / drop warnings" },
    ],
  },
  aegis_hybrid: {
    id: "aegis_hybrid",
    shortLabel: "AegisPQC Hybrid Proxy",
    title: "AegisPQC Hybrid Proxy (X25519 + ML-KEM-768 + PSK)",
    subtitle: "Rust zero-code sidecar in front of an untouched legacy backend",
    handshakeKb: 3.1,
    handshakeBytes: 3174,
    latencyMs: 2.9,
    tcpPackets: 3,
    mtuLimitBytes: 1500,
    exceedsMtu: false,
    backendChanges: "0 lines changed",
    sidecarActive: true,
    verdictBadge: "QUANTUM-SAFE HYBRID · ZERO BACKEND CHANGES",
    verdictTone: "verified",
    alertHeadline: "Balanced ~3.1 KB / ~2.9 ms with TLS 1.3 PSK session caching",
    alertDetail:
      "AegisPQC terminates hybrid X25519MLKEM768 outside the untouched legacy service, caches session tickets via TLS 1.3 PSK, and keeps certificates compact—slashing overhead by 79% vs. naive raw PQC while guarding against HNDL.",
    plainEnglish:
      "Instead of rebuilding an old core-banking app from scratch, TrustGraph drops a lightweight protective guard (written in Rust) right in front of it. The old app keeps working untouched while traffic becomes quantum-safe.",
    packetDurationSec: 2.1,
    chunks: [
      { label: "X25519 + ML-KEM-768", bytes: 1216, kind: "pqc" },
      { label: "PSK Ticket Reuse", bytes: 380, kind: "classical" },
      { label: "Compact Hybrid Cert", bytes: 1578, kind: "meta" },
    ],
    wireBreakdown: [
      { label: "Hybrid Key Share", size: "32 B + 1,184 B", note: "Double-seal confidentiality" },
      { label: "PSK Session Cache", size: "79% smaller", note: "Vs. naive 14.8 KB raw PQC" },
      { label: "Legacy Backend Diff", size: "0 LOC", note: "Drop-in Rust sidecar proxy" },
    ],
  },
};

export const TRAFFIC_MODE_ORDER: TrafficModeId[] = [
  "classical",
  "naive_pqc",
  "aegis_hybrid",
];
