export type ClaimVerdict = "VERIFIED" | "CONTRADICTED" | "UNVERIFIABLE";

export interface ReconciliationClaim {
  id: string;
  claim: string;
  observed: string;
  verdict: ClaimVerdict;
  next_step: string;
}

export interface CertificateDetails {
  algorithm: string;
  algorithm_label: string;
  key_size: number;
  curve: string | null;
  signature_algorithm: string;
  signature_hash: string;
  subject_cn: string;
  issuer: string;
  issuer_cn: string;
  san_count: number;
  serial_number: string;
  sha256_fingerprint: string;
  not_before: string;
  not_after: string;
  days_remaining: number;
}

export type ReadinessTier =
  | "full_pqc"
  | "hybrid_kex"
  | "classical_modern"
  | "legacy_urgent";

export interface ScanAssessment {
  key_exchange_quantum_safe: boolean;
  certificate_quantum_safe: boolean;
  legacy_flag: boolean;
  readiness_tier: ReadinessTier;
  readiness_label: string;
  plain_english_summary: string;
  claims: ReconciliationClaim[];
}

export interface ScanResult {
  target: string;
  port: number;
  resolved_ip: string;
  source: "live_tls" | "fallback_profile";
  probe_method: string;
  openssl_version: string;
  pqc_probe_capable: boolean;
  scanned_at: string;
  evidence_id: string;
  tls_version: string;
  cipher_suite: string;
  cipher_bits: number;
  key_exchange_group: string;
  key_exchange_bits: string | null;
  handshake_ms: number;
  chain_verified: boolean;
  verify_error: string | null;
  certificate: CertificateDetails;
  assessment: ScanAssessment;
  is_preset: boolean;
  sample_label: string | null;
  default_shelf_life_years: number;
  notes: string;
  fallback_reason?: string;
}

export interface BackendHealth {
  status: "online" | "offline" | "checking";
  opensslVersion?: string;
  pqcProbeCapable?: boolean;
}

export type TrafficModeId = "classical" | "naive_pqc" | "aegis_hybrid";

export interface TelemetryEvent {
  id: string;
  timestamp: string;
  event_type: string;
  severity: "CRITICAL" | "WARN" | "BLOCKED" | "INFO";
  policy_enforce_hybrid_only: boolean;
  client_offered: string[];
  wire_after_mitm: string[];
  action_taken: string;
  reason: string;
  outcome_plain: string;
  session_id: string;
  latency_ms: number;
}
