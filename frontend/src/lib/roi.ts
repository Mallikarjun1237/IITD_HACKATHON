export type CurrencyCode = "INR" | "USD";

export interface RoiMetrics {
  microservices: number;
  legacyAgeLevel: number;
  legacyAgeLabel: string;
  legacyAgeNote: string;

  manualWeeks: number;
  sidecarWeeks: number;
  weeksSaved: number;
  percentTimeSaved: number;

  manualCalendarMonths: number;
  sidecarCalendarMonths: number;
  manualFinishDate: Date;
  sidecarFinishDate: Date;
  manualFinishLabel: string;
  sidecarFinishLabel: string;
  manualMeets2029: boolean;
  sidecarMeets2029: boolean;

  manualCost: number;
  sidecarCost: number;
  costSaved: number;
  currency: CurrencyCode;
  ratePerWeek: number;
  squadSize: number;

  // Timeline progress positions mapped onto [Dec 2026 .. Dec 2031] (60 months)
  manualTimelinePct: number;
  sidecarTimelinePct: number;
  deadline2027Pct: number;
  deadline2028Pct: number;
  deadline2029Pct: number;
}

const LEGACY_PROFILES: Record<number, { label: string; multiplier: number; note: string }> = {
  1: {
    label: "Modern Cloud-Native",
    multiplier: 0.72,
    note: "Containerized services, uniform TLS 1.3 libraries, active CI/CD.",
  },
  2: {
    label: "Mixed Enterprise",
    multiplier: 0.96,
    note: "Recent APIs alongside older Spring/Node/Python runtimes.",
  },
  3: {
    label: "Mature Core Services",
    multiplier: 1.24,
    note: "Multi-year vendor dependencies, pinned OpenSSL, strict QA cycles.",
  },
  4: {
    label: "Heavy Legacy Stack",
    multiplier: 1.62,
    note: "Dated banking middleware, sparse CBOMs, manual change boards.",
  },
  5: {
    label: "Legacy Monolith",
    multiplier: 2.08,
    note: "Decade-old binaries, undocumented vendor SDKs, high outage risk.",
  },
};

// Base start date matches the deck & current context: Dec 2026
const START_YEAR = 2026;
const START_MONTH_INDEX = 11; // December (0-indexed)
const TOTAL_TIMELINE_MONTHS = 60; // Dec 2026 -> Dec 2031

function addMonths(year: number, monthIdx: number, add: number): Date {
  const total = year * 12 + monthIdx + Math.round(add);
  return new Date(Math.floor(total / 12), total % 12, 1);
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  if (currency === "INR") {
    const crores = amount / 10_000_000;
    if (crores >= 1) {
      return `₹${crores.toFixed(2)} Cr`;
    }
    const lakhs = amount / 100_000;
    return `₹${lakhs.toFixed(1)} L`;
  }
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  return `$${Math.round(amount / 1000).toLocaleString("en-US")}K`;
}

export function calculateRoi(
  microservices: number,
  legacyAgeLevel: number,
  currency: CurrencyCode
): RoiMetrics {
  const profile = LEGACY_PROFILES[legacyAgeLevel] ?? LEGACY_PROFILES[3];

  // Manual refactoring: discovery + code edits + vendor updates + regression QA per service
  const manualWeeks = Math.max(8, Math.round(microservices * profile.multiplier));

  // TrustGraph automated discovery + AegisPQC drop-in sidecar rollout (batched IaC config, 0 backend edits)
  const sidecarWeeks = Math.max(
    2,
    Math.round(1.5 + microservices * 0.02 + legacyAgeLevel * 0.35)
  );

  const weeksSaved = Math.max(0, manualWeeks - sidecarWeeks);
  const percentTimeSaved = Math.round((weeksSaved / manualWeeks) * 100);

  // Typical dedicated cryptography / platform squad size (parallel engineers)
  const squadSize = Math.min(8, Math.max(2, Math.round(1.6 + microservices / 90)));

  // Calendar months accounting for change-freeze windows & sequential regression testing
  const manualCalendarMonths = Number(
    Math.max(2.5, (manualWeeks / squadSize) * 0.28 + legacyAgeLevel * 2.1).toFixed(1)
  );
  const sidecarCalendarMonths = Number(
    Math.max(0.8, (sidecarWeeks / Math.max(2, squadSize - 1)) * 0.28 + 0.6).toFixed(1)
  );

  const manualFinishDate = addMonths(START_YEAR, START_MONTH_INDEX, manualCalendarMonths);
  const sidecarFinishDate = addMonths(START_YEAR, START_MONTH_INDEX, sidecarCalendarMonths);

  // RBI Q-SAFE proposed full adoption milestone: Dec 2029 (36 months from Dec 2026)
  const deadline2029Months = 36;
  const manualMeets2029 = manualCalendarMonths <= deadline2029Months;
  const sidecarMeets2029 = sidecarCalendarMonths <= deadline2029Months;

  // Fully loaded senior security/backend engineering week cost (illustrative benchmark)
  const ratePerWeek = currency === "INR" ? 280_000 : 3_400;
  const manualCost = manualWeeks * ratePerWeek;
  // Include modest TrustGraph/sidecar ops licensing allowance so savings stay honest
  const sidecarOpsAllowance = currency === "INR" ? 650_000 : 8_000;
  const sidecarCost = sidecarWeeks * ratePerWeek + sidecarOpsAllowance;
  const costSaved = Math.max(0, manualCost - sidecarCost);

  const clampPct = (months: number) =>
    Math.max(3, Math.min(100, (months / TOTAL_TIMELINE_MONTHS) * 100));

  return {
    microservices,
    legacyAgeLevel,
    legacyAgeLabel: profile.label,
    legacyAgeNote: profile.note,
    manualWeeks,
    sidecarWeeks,
    weeksSaved,
    percentTimeSaved,
    manualCalendarMonths,
    sidecarCalendarMonths,
    manualFinishDate,
    sidecarFinishDate,
    manualFinishLabel: formatMonthYear(manualFinishDate),
    sidecarFinishLabel: formatMonthYear(sidecarFinishDate),
    manualMeets2029,
    sidecarMeets2029,
    manualCost,
    sidecarCost,
    costSaved,
    currency,
    ratePerWeek,
    squadSize,
    manualTimelinePct: clampPct(manualCalendarMonths),
    sidecarTimelinePct: clampPct(sidecarCalendarMonths),
    deadline2027Pct: (12 / TOTAL_TIMELINE_MONTHS) * 100, // Dec 2027
    deadline2028Pct: (24 / TOTAL_TIMELINE_MONTHS) * 100, // Dec 2028
    deadline2029Pct: (36 / TOTAL_TIMELINE_MONTHS) * 100, // Dec 2029
  };
}
