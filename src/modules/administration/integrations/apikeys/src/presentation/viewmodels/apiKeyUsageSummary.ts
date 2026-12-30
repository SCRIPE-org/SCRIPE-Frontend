import type { ApiKeyStats } from "../../domain/entities/ApiKeyStats";

type Restricted = (field: string) => boolean;

export function canShowApiKeyQuota(restricted: Restricted) {
  return !["monthlyQuota", "currentMonthHits", "monthlyQuotaUsedPercent"].some(restricted);
}

/** Project permissions before comparing independent usage counters or inferring first use. */
export function apiKeyUsageSummary(stats: ApiKeyStats, restricted: Restricted) {
  if (
    ["totalHits", "totalSuccessHits", "totalFailureHits", "successRatePercent"].some(restricted)
  ) {
    return { state: "hidden" } as const;
  }

  const { totalHits, totalSuccessHits, totalFailureHits, successRatePercent } = stats;
  if (
    totalHits == null ||
    totalSuccessHits == null ||
    totalFailureHits == null ||
    successRatePercent == null
  ) {
    return { state: "hidden" } as const;
  }

  const blocked = restricted("blockedHits") ? null : stats.blockedHits;
  if (totalHits === 0) {
    const activity =
      totalSuccessHits > 0 ||
      totalFailureHits > 0 ||
      successRatePercent !== 0 ||
      (blocked ?? 0) > 0 ||
      (!restricted("currentMinuteHits") && (stats.currentMinuteHits ?? 0) > 0) ||
      (canShowApiKeyQuota(restricted) && (stats.currentMonthHits ?? 0) > 0);
    return { state: activity ? "unconfirmed" : "unused" } as const;
  }

  // Redirects count only toward total. The API rounds to one decimal, including midpoint ties.
  const expected = (totalSuccessHits / totalHits) * 100;
  const tolerance = 0.05 + Number.EPSILON * 100;
  if (
    totalSuccessHits > totalHits - totalFailureHits ||
    Math.abs(expected - successRatePercent) > tolerance
  ) {
    return { state: "unconfirmed" } as const;
  }

  return {
    state: "confirmed",
    totalSuccessHits,
    totalFailureHits,
    successRatePercent,
    // Blocked requests are already part of failures.
    blockedHits: blocked != null && blocked <= totalFailureHits ? blocked : null,
  } as const;
}
