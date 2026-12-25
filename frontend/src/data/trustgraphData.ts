import type { ClaimVerdict } from "../types/scan";

export interface GlossaryItem {
  term: string;
  short: string;
  analogy: string;
  detail: string;
}

export const GLOSSARY: Record<string, GlossaryItem> = {
  HNDL: {
    term: "Harvest Now, Decrypt Later",
    short: "Steal encrypted data today, unlock it once quantum computers mature.",
    analogy: "Like locking a vault with a padlock that's strong today, while thieves record copies of the locked box waiting for a master key.",
    detail: "Banking KYC, health records, and defense secrets that must stay private for 10+ years are already at risk today.",
  },
  MLKEM: {
    term: "ML-KEM-768 (FIPS 203)",
    short: "NIST's newly standardized quantum-resistant key-exchange lock.",
    analogy: "A shared-secret puzzle based on high-dimensional grids that even quantum computers cannot shortcut.",
    detail: "Public key is 1,184 bytes (37× larger than X25519's 32 bytes), finalized by NIST in August 2024.",
  },
  HYBRID: {
    term: "Hybrid X25519MLKEM768",
    short: "Uses BOTH today's proven lock AND tomorrow's quantum-safe lock together.",
    analogy: "Putting two different deadbolts on the same door—an attacker must break both to get in.",
    detail: "Ensures you never lose classical security while gaining immediate post-quantum confidentiality.",
  },
  CBOM: {
    term: "CycloneDX v1.6 CBOM",
    short: "A standardized digital ingredient label for every lock, key, and certificate.",
    analogy: "Just like a food nutrition label lists allergens, a CBOM lists every weak algorithm hiding inside software.",
    detail: "Machine-readable JSON format so banks, auditors, and regulators can automatically verify readiness.",
  },
  MTU: {
    term: "1,500-Byte TCP MTU",
    short: "The standard maximum size of a single packet crossing the internet.",
    analogy: "If a parcel is bigger than a doorway, it must be cut into boxes and reassembled—risking stuck or dropped deliveries.",
    detail: "Naive raw PQC handshakes (~14.8 KB) span ~10+ packets, breaking older firewalls and payment middleboxes.",
  },
  PSK: {
    term: "TLS 1.3 PSK Caching",
    short: "Reusing a verified session ticket so repeat connections skip the heavy handshake.",
    analogy: "Showing a stamped wrist-band at re-entry instead of repeating a full passport check every visit.",
    detail: "Used by the AegisPQC sidecar to compress overhead to ~3.1 KB and ~2.9 ms for busy payment traffic.",
  },
  MITM: {
    term: "MITM Cipher-Downgrade",
    short: "An attacker sitting in the middle quietly deletes the strong lock option.",
    analogy: "Like someone crossing out 'bank vault' on a delivery form so the courier silently falls back to a flimsy latch.",
    detail: "Without an explicit anti-downgrade policy, both sides silently agree to crackable RSA/classical TLS.",
  },
  MOSCA: {
    term: "Mosca Theorem (X + Y > Z)",
    short: "If secret shelf-life + upgrade time exceeds quantum arrival time, act now.",
    analogy: "If milk stays fresh 10 days, building a new fridge takes 3 days, and the power fails in 10 days—you're already late.",
    detail: "Formulated by Dr. Michele Mosca: X = years data must stay secret, Y = years to migrate, Z = years until CRQC.",
  },
};

export interface WorkflowStep {
  id: number;
  label: string;
  headline: string;
  plainSummary: string;
  bankAction: string;
  deckQuote: string;
  metricBadge: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    id: 1,
    label: "1. Declare",
    headline: "Collect the vendor's claim",
    plainSummary:
      "Before renewing a payment switch or core-banking tool, the bank invites the supplier to upload its CBOM—listing which locks, keys, and certificates the product says it uses.",
    bankAction: "No manual spreadsheets: every supplier answer enters one structured schema.",
    deckQuote: "A CBOM tells a bank what a vendor says.",
    metricBadge: "CycloneDX v1.6 Intake",
  },
  {
    id: 2,
    label: "2. Observe",
    headline: "Gather real cryptographic evidence",
    plainSummary:
      "With written permission, TrustGraph connects directly to test endpoints (OpenSSL 3.5+ live TLS handshake) and scans supplied packages to see what is truly running on the wire.",
    bankAction: "No private keys or customer data ever leave the bank or vendor.",
    deckQuote: "Check what is actually in use—not just marketing claims.",
    metricBadge: "Live Handshake + Scan",
  },
  {
    id: 3,
    label: "3. Reconcile",
    headline: "Compare promise against proof",
    plainSummary:
      "Each vendor sentence is matched line by line against observed evidence and stamped VERIFIED, CONTRADICTED, or UNVERIFIABLE—with exact timestamp and source so any auditor can check it.",
    bankAction: "Replaces vague 'quantum ready' badges with three honest verdicts.",
    deckQuote: "Every vendor claim becomes proven, contradicted, or open.",
    metricBadge: "Audit-Ready Evidence ID",
  },
  {
    id: 4,
    label: "4. Decide",
    headline: "Turn gaps into contract & sidecar action",
    plainSummary:
      "A dependency graph traces which critical services (UPI, mobile banking, settlement) rely on each weak link. Teams either renegotiate vendor SLAs or drop in the AegisPQC zero-code sidecar.",
    bankAction: "Mapped directly to RBI Q-SAFE recommendations 3, 9, 10, and 13.",
    deckQuote: "Ranked action list refreshed whenever a vendor ships a release.",
    metricBadge: "2027 · 2028 · 2029 Ready",
  },
];

export interface ExampleClaimRow {
  vendorSays: string;
  trustgraphObserves: string;
  verdict: ClaimVerdict;
  nextStep: string;
  plainMeaning: string;
}

/** Exact example from Pitch Deck Slide 8 */
export const SLIDE8_CLAIMS: ExampleClaimRow[] = [
  {
    vendorSays: "“Our payment API uses hybrid post-quantum key exchange.”",
    trustgraphObserves: "The live handshake negotiates X25519MLKEM768.",
    verdict: "VERIFIED",
    nextStep: "Record the evidence; recheck automatically after releases.",
    plainMeaning: "Promise matches reality. This traffic is shielded from Harvest Now, Decrypt Later.",
  },
  {
    vendorSays: "“Our certificates are quantum-safe.”",
    trustgraphObserves: "The server certificate is signed with RSA-2048.",
    verdict: "CONTRADICTED",
    nextStep: "Ask for a dated upgrade plan and add it to the contract.",
    plainMeaning: "Claim does not match the live wire. Caught before procurement sign-off.",
  },
  {
    vendorSays: "“Stored keys are protected by quantum-safe methods.”",
    trustgraphObserves: "Internal key storage cannot be reached by the scan.",
    verdict: "UNVERIFIABLE",
    nextStep: "Request design evidence or an independent audit.",
    plainMeaning: "TrustGraph never guesses—closed internals stay honestly flagged until proven.",
  },
];

export interface GraphNode {
  id: string;
  label: string;
  role: string;
  x: number;
  y: number;
  verdict: ClaimVerdict | "PROTECTED";
  algo: string;
  impact: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  critical: boolean;
}

export const DEPENDENCY_NODES: GraphNode[] = [
  {
    id: "upi",
    label: "UPI Switch",
    role: "High-volume payments",
    x: 92,
    y: 72,
    verdict: "PROTECTED",
    algo: "X25519MLKEM768 (via Sidecar)",
    impact: "Protected against HNDL with ~2.9 ms overhead and zero backend code changes.",
  },
  {
    id: "mobile",
    label: "Mobile Banking",
    role: "Customer app API",
    x: 92,
    y: 178,
    verdict: "VERIFIED",
    algo: "TLS 1.3 · X25519MLKEM768",
    impact: "Edge gateway claim verified by live handshake. Re-checked on each vendor release.",
  },
  {
    id: "gw",
    label: "Vendor PayGW",
    role: "3rd-party SDK / Gateway",
    x: 270,
    y: 125,
    verdict: "CONTRADICTED",
    algo: "Leaf cert: RSA-2048",
    impact: "Vendor claimed 'quantum-safe certs', but TrustGraph caught RSA-2048. Action: contract addendum + sidecar wrap.",
  },
  {
    id: "core",
    label: "Legacy Core API",
    role: "Account ledger (2012)",
    x: 455,
    y: 72,
    verdict: "CONTRADICTED",
    algo: "TLS 1.2 · P-256 / RSA-2048",
    impact: "High-sensitivity 10-year KYC data. Priority target for RBI Q-SAFE 2028 milestone.",
  },
  {
    id: "hsm",
    label: "Internal HSM",
    role: "Key custody vault",
    x: 455,
    y: 178,
    verdict: "UNVERIFIABLE",
    algo: "Closed firmware (attestation needed)",
    impact: "Outside external TLS probe reach. Flagged honestly for vendor audit & Q-SAFE Rec. 9.",
  },
];

export const DEPENDENCY_EDGES: GraphEdge[] = [
  { from: "upi", to: "gw", critical: true },
  { from: "mobile", to: "gw", critical: false },
  { from: "gw", to: "core", critical: true },
  { from: "gw", to: "hsm", critical: false },
];

export interface RbiStatCard {
  id: string;
  figure: string;
  label: string;
  sub: string;
  plainEnglish: string;
  source: string;
}

/** Grounded verbatim in Pitch Deck Slides 3 & 5 (RBI Q-SAFE Report survey of 80 entities, Dec 2026) */
export const RBI_SURVEY_STATS: RbiStatCard[] = [
  {
    id: "no-cbom",
    figure: "84%",
    label: "Have no vendor crypto inventory",
    sub: "67 of 80 surveyed institutions",
    plainEnglish: "Most banks cannot list which locks sit inside third-party software, cloud tools, or payment vendors.",
    source: "RBI Q-SAFE Survey (2026) · 80 Entities",
  },
  {
    id: "no-check",
    figure: "45 / 80",
    label: "Run zero PQC checks on network devices",
    sub: "Only 11 have fully automated discovery",
    plainEnglish: "More than half of surveyed institutions have never checked whether their firewalls or switches are quantum-ready.",
    source: "RBI Q-SAFE Survey (2026) · 80 Entities",
  },
  {
    id: "des-3des",
    figure: "31 / 80",
    label: "Still rely on outdated DES / 3DES",
    sub: "Decades-old broken encryption",
    plainEnglish: "Even before quantum computers arrive, nearly 40% still carry legacy locks retired years ago.",
    source: "RBI Q-SAFE Survey (2026) · 80 Entities",
  },
  {
    id: "deadline",
    figure: "2029",
    label: "Proposed full adoption horizon",
    sub: "2027 foundations · 2028 priority systems",
    plainEnglish: "India's RBI Q-SAFE committee proposal (Dec 2026, for public comment) leaves ~3 years to move core financial rails.",
    source: "RBI Q-SAFE Committee Report (9 Dec 2026)",
  },
];

/** Exact cryptographic object sizes from Pitch Deck Slide 10 (FIPS 203/204, RFC 7748, PKCS #1) */
export const FIPS_OBJECT_SIZES = [
  { name: "X25519", kind: "Public key (classical)", bytes: 32, pqc: false },
  { name: "RSA-2048", kind: "Signature (classical)", bytes: 256, pqc: false },
  { name: "ML-KEM-768", kind: "Public key (FIPS 203)", bytes: 1184, pqc: true },
  { name: "ML-DSA-65", kind: "Signature (FIPS 204)", bytes: 3309, pqc: true },
];
