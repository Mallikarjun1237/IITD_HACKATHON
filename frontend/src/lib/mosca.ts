import type { ScanResult } from "../types/scan";

export type MoscaVerdictCode = "ACT_NOW" | "URGENT_PLAN" | "MONITOR" | "KEX_SHIELDED";

export interface MoscaResult {
  shelfLifeYears: number; // X
  migrationYears: number; // Y
  quantumHorizonYears: number; // Z
  totalYears: number; // X + Y
  marginYears: number; // Z - (X + Y); negative means overdue!
  atRisk: boolean;
  verdictCode: MoscaVerdictCode;
  headline: string;
  plainEnglish: string;
  recommendation: string;
  rbiWindowLabel: string;
}

export function suggestMigrationYears(scan: ScanResult): number {
  if (scan.assessment.readiness_tier === "full_pqc") return 0.5;
  if (scan.assessment.readiness_tier === "hybrid_kex") return 1.5;
  if (scan.assessment.readiness_tier === "legacy_urgent") return 4.5;
  return 3.0;
}

export function evaluateMosca(
  shelfLifeYears: number,
  migrationYears: number,
  quantumHorizonYears: number,
  kexQuantumSafe: boolean
): MoscaResult {
  const totalYears = Number((shelfLifeYears + migrationYears).toFixed(1));
  const marginYears = Number((quantumHorizonYears - totalYears).toFixed(1));
  const atRisk = !kexQuantumSafe && totalYears > quantumHorizonYears;

  if (kexQuantumSafe) {
    return {
      shelfLifeYears,
      migrationYears,
      quantumHorizonYears,
      totalYears,
      marginYears,
      atRisk: false,
      verdictCode: "KEX_SHIELDED",
      headline: "Session traffic shielded today",
      plainEnglish:
        "Because this endpoint already negotiates hybrid post-quantum key exchange, recorded traffic is defended against Harvest Now, Decrypt Later—even for long shelf-life data. Focus next on leaf certificate upgrades.",
      recommendation:
        "Keep anti-downgrade policy enabled and track CA transition to ML-DSA before 2029.",
      rbiWindowLabel: "On Track for 2029",
    };
  }

  if (atRisk) {
    const overdue = Math.abs(marginYears).toFixed(1);
    return {
      shelfLifeYears,
      migrationYears,
      quantumHorizonYears,
      totalYears,
      marginYears,
      atRisk: true,
      verdictCode: "ACT_NOW",
      headline: `Mosca Breach — Act Now (+${overdue} yrs past window)`,
      plainEnglish: `Data captured right now must stay private for ${shelfLifeYears} yrs, and migrating takes ~${migrationYears} yrs (${totalYears} yrs total > ${quantumHorizonYears} yr quantum horizon). You are already inside the Harvest Now, Decrypt Later window.`,
      recommendation:
        "Drop in the AegisPQC zero-code sidecar to cut migration time below 0.5 yrs immediately.",
      rbiWindowLabel: "Misses RBI Q-SAFE 2029 without sidecar",
    };
  }

  if (marginYears <= 2.5) {
    return {
      shelfLifeYears,
      migrationYears,
      quantumHorizonYears,
      totalYears,
      marginYears,
      atRisk: false,
      verdictCode: "URGENT_PLAN",
      headline: `Tight Margin (${marginYears.toFixed(1)} yrs buffer)`,
      plainEnglish: `This endpoint is not yet overdue, but its ${marginYears.toFixed(1)}-year safety buffer evaporates quickly if vendor migration slips or data retention grows.`,
      recommendation:
        "Schedule hybrid TLS gateway upgrade in the RBI Q-SAFE 2028 priority-systems wave.",
      rbiWindowLabel: "Priority Wave · 2028",
    };
  }

  return {
    shelfLifeYears,
    migrationYears,
    quantumHorizonYears,
    totalYears,
    marginYears,
    atRisk: false,
    verdictCode: "MONITOR",
    headline: `Low Immediate Exposure (${marginYears.toFixed(1)} yrs buffer)`,
    plainEnglish: `Short-lived data (${shelfLifeYears} yr shelf-life) expires well before the projected quantum arrival horizon (${quantumHorizonYears} yrs). Still verify claims continuously in case data sensitivity changes.`,
    recommendation:
      "Record CBOM baseline now and monitor certificate renewals ahead of 2029.",
    rbiWindowLabel: "Foundations · 2027",
  };
}
