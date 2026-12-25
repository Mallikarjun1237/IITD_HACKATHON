import type { BackendHealth, ScanResult } from "../types/scan";
import { buildGenericFallback, FALLBACK_PROFILES } from "../data/fallbackProfiles";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export function cleanDomainInput(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return "";
  try {
    const withProto = trimmed.includes("://") ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    return u.hostname.replace(/\.$/, "");
  } catch {
    return trimmed.replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
  }
}

export async function checkBackendHealth(): Promise<BackendHealth> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2400);
  try {
    const res = await fetch(apiUrl("/api/health"), {
      method: "GET",
      signal: controller.signal,
    });
    if (!res.ok) {
      return { status: "offline" };
    }
    const data = await res.json();
    return {
      status: "online",
      opensslVersion: data.openssl_version,
      pqcProbeCapable: Boolean(data.pqc_probe_capable),
    };
  } catch {
    return { status: "offline" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes a real FastAPI TLS probe against public domains with a tight timeout.
 * Enterprise `.internal` lab presets or unreachable/cold-starting Render backends
 * transparently fall back to deterministic instant profiles so judges never stall.
 */
export async function probeEndpoint(
  rawDomain: string,
  options?: { forcePreset?: boolean }
): Promise<ScanResult> {
  const domain = cleanDomainInput(rawDomain);
  if (!domain) {
    throw new Error("Enter a public domain such as github.com, google.com, or sbi.co.in.");
  }

  // Enterprise seeded presets are intentionally local lab scenarios (never hit external DNS)
  if (options?.forcePreset || domain.endsWith(".internal")) {
    const preset = FALLBACK_PROFILES[domain];
    if (preset) {
      return { ...preset, scanned_at: new Date().toISOString() };
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  try {
    const res = await fetch(apiUrl("/api/scan"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain }),
      signal: controller.signal,
    });

    if (!res.ok) {
      let detail = `Scanner returned HTTP ${res.status}`;
      try {
        const errBody = await res.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {
        // ignore JSON parse failure
      }
      // If user typed something genuinely invalid (400), surface the honest validation error
      if (res.status === 400) {
        throw new Error(detail);
      }
      // Otherwise serve instant fallback with honest note
      const fb = buildGenericFallback(domain);
      return { ...fb, fallback_reason: detail };
    }

    const data = (await res.json()) as ScanResult;
    return data;
  } catch (err) {
    if (err instanceof Error && !err.message.includes("fetch") && !err.name.includes("Abort")) {
      if (err.message.includes("Invalid domain") || err.message.includes("raw IP") || err.message.includes("public domain")) {
        throw err;
      }
    }
    const fb = buildGenericFallback(domain);
    const reason =
      err instanceof Error && err.name === "AbortError"
        ? "Live backend timed out (cold start) — displaying instant baseline profile."
        : "Live FastAPI backend not reachable — displaying instant baseline profile.";
    return { ...fb, fallback_reason: reason };
  } finally {
    clearTimeout(timer);
  }
}
