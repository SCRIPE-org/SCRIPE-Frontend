/**
 * Deterministic 5-check Webhook Security & Operational Health rubric (100 points total).
 *
 * Weights strictly match the flagship design blueprint (`25/25/20/15/15`).
 * FLS-restricted fields return `status: "restricted"` with `weight: 0` and are excluded
 * from `maxScore` so hidden controls can never be inferred from the computed score.
 */

export type WebhookPostureStatus = "pass" | "warn" | "fail" | "info" | "restricted";
export type WebhookPostureGrade = "strong" | "good" | "fair" | "weak";
export type WebhookPostureSeverity = "high" | "medium" | "low";

export type WebhookPostureCheckId =
  | "https_tls"
  | "hmac_signing"
  | "scoped_events"
  | "retry_and_circuit_breaker"
  | "delivery_health";

export type WebhookPostureRecommendationCode =
  | "USE_HTTPS"
  | "NARROW_EVENTS"
  | "TUNE_RETRIES"
  | "CHECK_DELIVERIES"
  | "ENDPOINT_UNHEALTHY";

export type WebhookPostureActionTarget = "endpoint" | "events" | "retries" | "health";

export interface WebhookSecurityPostureCheck {
  readonly id: WebhookPostureCheckId;
  readonly status: WebhookPostureStatus;
  readonly earnedPoints: number;
  readonly weight: number;
  readonly detailValue?: string | number | null;
}

export interface WebhookSecurityPostureRecommendation {
  readonly code: WebhookPostureRecommendationCode;
  readonly severity: WebhookPostureSeverity;
  readonly actionTarget: WebhookPostureActionTarget;
}

export interface WebhookSecurityPosture {
  readonly score: number;
  readonly maxScore: number;
  readonly grade: WebhookPostureGrade;
  readonly checks: WebhookSecurityPostureCheck[];
  readonly recommendations: WebhookSecurityPostureRecommendation[];
}

export interface WebhookSecurityPostureInput {
  readonly url?: string | null;
  readonly events?: readonly string[] | null;
  readonly maxRetries?: number | null;
  readonly maxConsecutiveFailures?: number | null;
  readonly isActive?: boolean;
  readonly consecutiveFailures?: number | null;
  readonly totalDeliveries?: number | null;
  readonly successRatePct?: number | null;
  readonly isFieldRestricted?: (field: string) => boolean;
}

function isStrictHttpsUrl(rawUrl: string | null | undefined): boolean {
  const trimmed = rawUrl?.trim() ?? "";
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password && !!parsed.host;
  } catch {
    return false;
  }
}

export function resolveWebhookPostureGrade(score: number, maxScore: number): WebhookPostureGrade {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 80) return "strong";
  if (pct >= 60) return "good";
  if (pct >= 40) return "fair";
  return "weak";
}

export function computeWebhookSecurityPosture(
  input: WebhookSecurityPostureInput,
): WebhookSecurityPosture {
  const restricted = input.isFieldRestricted ?? (() => false);
  const checks: WebhookSecurityPostureCheck[] = [];
  const recommendations: WebhookSecurityPostureRecommendation[] = [];

  // 1. https_tls (25)
  if (restricted("url")) {
    checks.push({ id: "https_tls", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const httpsOk = isStrictHttpsUrl(input.url);
    checks.push({
      id: "https_tls",
      status: httpsOk ? "pass" : "fail",
      earnedPoints: httpsOk ? 25 : 0,
      weight: 25,
    });
    if (!httpsOk) {
      recommendations.push({
        code: "USE_HTTPS",
        severity: "high",
        actionTarget: "endpoint",
      });
    }
  }

  // 2. hmac_signing (25) — platform always signs with HMAC-SHA256 (X-Webhook-Signature).
  checks.push({
    id: "hmac_signing",
    status: "pass",
    earnedPoints: 25,
    weight: 25,
    detailValue: "HMAC-SHA256",
  });

  // 3. scoped_events (20)
  if (restricted("events")) {
    checks.push({ id: "scoped_events", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const uniqueEvents = Array.from(
      new Set((input.events ?? []).map((evt) => evt.trim().toLowerCase()).filter(Boolean)),
    );
    const hasWildcard = uniqueEvents.some((evt) => evt === "*" || evt.includes("*"));
    if (!hasWildcard && uniqueEvents.length >= 1 && uniqueEvents.length <= 12) {
      checks.push({
        id: "scoped_events",
        status: "pass",
        earnedPoints: 20,
        weight: 20,
        detailValue: uniqueEvents.length,
      });
    } else if (!hasWildcard && uniqueEvents.length > 12) {
      checks.push({
        id: "scoped_events",
        status: "warn",
        earnedPoints: 10,
        weight: 20,
        detailValue: uniqueEvents.length,
      });
      recommendations.push({
        code: "NARROW_EVENTS",
        severity: "low",
        actionTarget: "events",
      });
    } else {
      checks.push({
        id: "scoped_events",
        status: "fail",
        earnedPoints: 0,
        weight: 20,
        detailValue: uniqueEvents.length,
      });
      recommendations.push({
        code: "NARROW_EVENTS",
        severity: hasWildcard ? "high" : "medium",
        actionTarget: "events",
      });
    }
  }

  // 4. retry_and_circuit_breaker (15)
  if (restricted("maxRetries") || restricted("maxConsecutiveFailures")) {
    checks.push({
      id: "retry_and_circuit_breaker",
      status: "restricted",
      earnedPoints: 0,
      weight: 0,
    });
  } else {
    const maxRetries = input.maxRetries ?? 3;
    const maxConsecutiveFailures = input.maxConsecutiveFailures ?? 10;
    if (maxRetries >= 1 && maxConsecutiveFailures >= 1 && maxConsecutiveFailures <= 25) {
      checks.push({
        id: "retry_and_circuit_breaker",
        status: "pass",
        earnedPoints: 15,
        weight: 15,
        detailValue: `${maxRetries}/${maxConsecutiveFailures}`,
      });
    } else if (maxRetries >= 1 && maxConsecutiveFailures <= 50) {
      checks.push({
        id: "retry_and_circuit_breaker",
        status: "warn",
        earnedPoints: 8,
        weight: 15,
        detailValue: `${maxRetries}/${maxConsecutiveFailures}`,
      });
      recommendations.push({
        code: "TUNE_RETRIES",
        severity: "low",
        actionTarget: "retries",
      });
    } else {
      checks.push({
        id: "retry_and_circuit_breaker",
        status: "fail",
        earnedPoints: 0,
        weight: 15,
        detailValue: `${maxRetries}/${maxConsecutiveFailures}`,
      });
      recommendations.push({
        code: "TUNE_RETRIES",
        severity: "medium",
        actionTarget: "retries",
      });
    }
  }

  // 5. delivery_health (15)
  if (
    restricted("isActive") ||
    restricted("consecutiveFailures") ||
    restricted("totalDeliveries") ||
    restricted("successRate") ||
    restricted("successRatePct")
  ) {
    checks.push({ id: "delivery_health", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const active = input.isActive ?? true;
    const consecutive = input.consecutiveFailures ?? 0;
    const total = input.totalDeliveries ?? 0;
    const rate = input.successRatePct ?? 100;
    if (active && consecutive === 0 && (total === 0 || rate >= 95)) {
      checks.push({
        id: "delivery_health",
        status: "pass",
        earnedPoints: 15,
        weight: 15,
        detailValue: total === 0 ? null : rate,
      });
    } else if (active && rate >= 80) {
      checks.push({
        id: "delivery_health",
        status: "warn",
        earnedPoints: 8,
        weight: 15,
        detailValue: rate,
      });
      recommendations.push({
        code: "CHECK_DELIVERIES",
        severity: "medium",
        actionTarget: "health",
      });
    } else {
      checks.push({
        id: "delivery_health",
        status: "fail",
        earnedPoints: 0,
        weight: 15,
        detailValue: total === 0 ? null : rate,
      });
      recommendations.push({
        code: "ENDPOINT_UNHEALTHY",
        severity: "high",
        actionTarget: "health",
      });
    }
  }

  const score = checks.reduce((sum, check) => sum + check.earnedPoints, 0);
  const maxScore = checks.reduce((sum, check) => sum + check.weight, 0);
  return {
    score,
    maxScore,
    grade: resolveWebhookPostureGrade(score, maxScore),
    checks,
    recommendations,
  };
}
