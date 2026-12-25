import type { ScanResult } from "../types/scan";
import type { MoscaResult } from "./mosca";

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function mapKexOid(group: string): string | undefined {
  const g = group.toUpperCase();
  if (g.includes("X25519MLKEM768")) return "1.3.6.1.4.1.2.267.12.6.5";
  if (g.includes("MLKEM768") || g.includes("ML-KEM-768")) return "2.16.840.1.101.3.4.4.2";
  if (g.includes("X25519")) return "1.3.101.110";
  if (g.includes("SECP256R1") || g.includes("P-256")) return "1.2.840.10045.3.1.7";
  if (g.includes("SECP384R1") || g.includes("P-384")) return "1.3.132.0.34";
  return undefined;
}

function mapCertOid(algoLabel: string): string | undefined {
  const a = algoLabel.toUpperCase();
  if (a.includes("RSA")) return "1.2.840.113549.1.1.1";
  if (a.includes("ECDSA")) return "1.2.840.10045.2.1";
  if (a.includes("ED25519")) return "1.3.101.112";
  if (a.includes("ML-DSA-65")) return "2.16.840.1.101.3.4.3.18";
  return undefined;
}

/**
 * Generates a structurally valid CycloneDX v1.6 Cryptographic Bill of Materials (CBOM)
 * JSON object directly in the browser from the active TrustGraph scan result & Mosca parameters.
 */
export function buildCycloneDxCbom(scan: ScanResult, mosca: MoscaResult): Record<string, unknown> {
  const serviceRef = `service:${scan.target}:${scan.port}`;
  const protoRef = `crypto:protocol:${scan.target}:${scan.tls_version}`;
  const kexRef = `crypto:kex:${scan.target}:${scan.key_exchange_group.replace(/\s+/g, "_")}`;
  const certRef = `crypto:cert:${scan.target}:${scan.certificate.sha256_fingerprint}`;
  const sigAlgoRef = `crypto:algo:${scan.target}:${scan.certificate.algorithm_label}`;

  const kexQuantumLevel = scan.assessment.key_exchange_quantum_safe ? 3 : 0;
  const certQuantumLevel = scan.assessment.certificate_quantum_safe ? 3 : 0;
  const kexClassicalLevel = scan.assessment.key_exchange_quantum_safe ? 192 : 128;
  const certClassicalLevel =
    scan.certificate.algorithm === "RSA"
      ? scan.certificate.key_size >= 4096
        ? 152
        : scan.certificate.key_size >= 3072
          ? 128
          : 112
      : scan.certificate.key_size >= 384
        ? 192
        : 128;

  const tlsVersionNum = scan.tls_version.replace(/^TLSv?/i, "") || "1.3";

  return {
    bomFormat: "CycloneDX",
    specVersion: "1.6",
    serialNumber: `urn:uuid:${generateUuidV4()}`,
    version: 1,
    metadata: {
      timestamp: scan.scanned_at || new Date().toISOString(),
      lifecycles: [{ phase: "operations" }],
      tools: {
        components: [
          {
            type: "application",
            author: "TrustGraph — IIT Delhi Hackathon (Cybersecurity Track)",
            name: "TrustGraph Live TLS & CBOM Probe",
            version: "1.0.0",
          },
        ],
      },
      component: {
        type: "service",
        "bom-ref": serviceRef,
        name: scan.sample_label ? `${scan.sample_label} (${scan.target})` : scan.target,
        version: scan.tls_version,
        description: `Network TLS endpoint inspected at ${scan.target}:${scan.port}`,
        properties: [
          { name: "trustgraph:evidence_id", value: scan.evidence_id },
          { name: "trustgraph:probe_source", value: scan.source },
          { name: "trustgraph:probe_method", value: scan.probe_method },
          { name: "trustgraph:openssl_version", value: scan.openssl_version },
          { name: "trustgraph:readiness_tier", value: scan.assessment.readiness_tier },
          { name: "trustgraph:chain_verified", value: String(scan.chain_verified) },
          { name: "trustgraph:handshake_ms", value: String(scan.handshake_ms) },
          { name: "mosca:data_shelf_life_years_X", value: String(mosca.shelfLifeYears) },
          { name: "mosca:migration_time_years_Y", value: String(mosca.migrationYears) },
          { name: "mosca:quantum_horizon_years_Z", value: String(mosca.quantumHorizonYears) },
          { name: "mosca:total_X_plus_Y", value: String(mosca.totalYears) },
          { name: "mosca:verdict", value: mosca.verdictCode },
          { name: "compliance:framework", value: "RBI Q-SAFE Committee Report (Dec 2026) — 2029 Horizon" },
        ],
      },
    },
    components: [
      {
        type: "cryptographic-asset",
        "bom-ref": protoRef,
        name: `${scan.tls_version} Transport Channel`,
        cryptoProperties: {
          assetType: "protocol",
          protocolProperties: {
            type: "tls",
            version: tlsVersionNum,
            cipherSuites: [
              {
                name: scan.cipher_suite,
                algorithms: [kexRef, sigAlgoRef],
                identifiers: [String(scan.cipher_bits)],
              },
            ],
          },
          oid: "1.3.6.1.5.5.7",
        },
        evidence: {
          identity: [
            {
              field: "protocol",
              confidence: scan.source === "live_tls" ? 1.0 : 0.7,
              methods: [
                {
                  technique: scan.source === "live_tls" ? "live-handshake-probe" : "deterministic-baseline",
                  confidence: scan.source === "live_tls" ? 1.0 : 0.7,
                  value: `${scan.tls_version} / ${scan.cipher_suite}`,
                },
              ],
            },
          ],
        },
      },
      {
        type: "cryptographic-asset",
        "bom-ref": kexRef,
        name: scan.key_exchange_group,
        cryptoProperties: {
          assetType: "algorithm",
          algorithmProperties: {
            primitive: scan.assessment.key_exchange_quantum_safe ? "kem" : "key-agree",
            parameterSetIdentifier: scan.key_exchange_group,
            executionEnvironment: "software-plain-ram",
            implementationPlatform: "x86_64",
            classicalSecurityLevel: kexClassicalLevel,
            nistQuantumSecurityLevel: kexQuantumLevel,
          },
          ...(mapKexOid(scan.key_exchange_group) ? { oid: mapKexOid(scan.key_exchange_group) } : {}),
        },
        properties: [
          {
            name: "trustgraph:quantum_safe",
            value: String(scan.assessment.key_exchange_quantum_safe),
          },
          {
            name: "trustgraph:negotiated_group_bits",
            value: scan.key_exchange_bits ?? "N/A",
          },
        ],
      },
      {
        type: "cryptographic-asset",
        "bom-ref": certRef,
        name: `${scan.certificate.subject_cn} Leaf Certificate`,
        cryptoProperties: {
          assetType: "certificate",
          certificateProperties: {
            subjectName: `CN=${scan.certificate.subject_cn}`,
            issuerName: `CN=${scan.certificate.issuer_cn}, O=${scan.certificate.issuer}`,
            notValidBefore: scan.certificate.not_before,
            notValidAfter: scan.certificate.not_after,
            signatureAlgorithmRef: sigAlgoRef,
            subjectPublicKeyRef: sigAlgoRef,
            certificateFormat: "X.509",
            certificateExtension: "crt",
          },
        },
        properties: [
          { name: "trustgraph:serial_number", value: scan.certificate.serial_number },
          { name: "trustgraph:sha256_fingerprint_prefix", value: scan.certificate.sha256_fingerprint },
          { name: "trustgraph:san_count", value: String(scan.certificate.san_count) },
          { name: "trustgraph:days_remaining", value: String(scan.certificate.days_remaining) },
        ],
      },
      {
        type: "cryptographic-asset",
        "bom-ref": sigAlgoRef,
        name: scan.certificate.algorithm_label,
        cryptoProperties: {
          assetType: "algorithm",
          algorithmProperties: {
            primitive: "signature",
            parameterSetIdentifier: String(scan.certificate.key_size),
            curve: scan.certificate.curve ?? undefined,
            classicalSecurityLevel: certClassicalLevel,
            nistQuantumSecurityLevel: certQuantumLevel,
          },
          ...(mapCertOid(scan.certificate.algorithm_label)
            ? { oid: mapCertOid(scan.certificate.algorithm_label) }
            : {}),
        },
        properties: [
          { name: "trustgraph:signature_algorithm", value: scan.certificate.signature_algorithm },
          { name: "trustgraph:quantum_safe", value: String(scan.assessment.certificate_quantum_safe) },
        ],
      },
    ],
    dependencies: [
      { ref: serviceRef, dependsOn: [protoRef, certRef] },
      { ref: protoRef, dependsOn: [kexRef, sigAlgoRef] },
      { ref: certRef, dependsOn: [sigAlgoRef] },
    ],
  };
}

export function downloadCbomJson(scan: ScanResult, mosca: MoscaResult): void {
  const doc = buildCycloneDxCbom(scan, mosca);
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: "application/vnd.cyclonedx+json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const safeHost = scan.target.replace(/[^a-zA-Z0-9.-]/g, "_");
  const a = document.createElement("a");
  a.href = url;
  a.download = `trustgraph-cbom-${safeHost}-v1.6.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
