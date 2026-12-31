/**
 * Deterministic 7-check API Key Security Posture rubric (+ informational allowed_origins).
 *
 * Mirrors backend `GET /api/v1/integrations/apikeys/{id}/insights` weights exactly
 * (`15/20/20/15/10/10/10`) so live Create/Edit previews match persisted detail scores 1:1.
 * FLS-restricted fields return `status: "restricted"` with `weight: 0` and are excluded
 * from `maxScore` so hidden controls can never be inferred from the computed score.
 */

import type { ApiKeyUseCase } from "./ApiKeyMetadata";

export type SecurityPostureStatus = "pass" | "warn" | "fail" | "info" | "restricted";
export type SecurityPostureGrade = "strong" | "good" | "fair" | "weak";
export type SecurityPostureSeverity = "high" | "medium" | "low";

export type SecurityPostureCheckId =
  | "active_lifecycle"
  | "expiration_bounded"
  | "ip_allowlist"
  | "least_privilege_scopes"
  | "rate_limit_configured"
  | "monthly_quota_configured"
  | "rotation_freshness"
  | "allowed_origins";

export type SecurityPostureRecommendationCode =
  | "KEY_INACTIVE"
  | "SET_EXPIRATION"
  | "EXPIRING_SOON"
  | "ADD_IP_ALLOWLIST"
  | "TIGHTEN_SCOPES"
  | "SET_RATE_LIMIT"
  | "SET_MONTHLY_QUOTA"
  | "ROTATE_KEY"
  | "SET_ALLOWED_ORIGINS";

export type SecurityPostureActionTarget =
  | "lifecycle"
  | "expiration"
  | "ip_allowlist"
  | "scopes"
  | "limits"
  | "allowed_origins";

export interface ApiKeySecurityPostureCheck {
  readonly id: SecurityPostureCheckId;
  readonly status: SecurityPostureStatus;
  readonly earnedPoints: number;
  readonly weight: number;
  readonly detailValue?: string | number | null;
}

export interface ApiKeySecurityPostureRecommendation {
  readonly code: SecurityPostureRecommendationCode;
  readonly severity: SecurityPostureSeverity;
  readonly actionTarget: SecurityPostureActionTarget;
}

export interface ApiKeySecurityPosture {
  readonly score: number;
  readonly maxScore: number;
  readonly grade: SecurityPostureGrade;
  readonly checks: ApiKeySecurityPostureCheck[];
  readonly recommendations: ApiKeySecurityPostureRecommendation[];
}

export interface ApiKeySecurityPostureInput {
  readonly isCurrentlyActive?: boolean;
  /** Number of whole/fractional days until expiry; null means no expiration. */
  readonly expiresInDays?: number | null;
  readonly expiresAt?: string | null;
  readonly ipWhitelist?: string | null;
  readonly scopes?: readonly string[] | string | null;
  readonly rateLimitPerMinute?: number | null;
  readonly monthlyQuota?: number | null;
  readonly allowedOrigins?: string | readonly string[] | null;
  /** Age in days since `modifiedAt ?? createdAt`; defaults to `0` for new unsaved drafts. */
  readonly ageDays?: number | null;
  readonly useCase?: ApiKeyUseCase | null;
  /** FLS helper from `useIsApiKeyFieldRestricted()` (apikeys ∪ integrations). */
  readonly isFieldRestricted?: (field: string) => boolean;
  /** Optional clock override for deterministic unit tests. */
  readonly nowMs?: number;
}

const DAY_MS = 86_400_000;

function parseScopes(scopes: ApiKeySecurityPostureInput["scopes"]): string[] {
  if (!scopes) return [];
  const raw = typeof scopes === "string" ? scopes.split(",") : scopes;
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of raw) {
    const code = entry.trim();
    const key = code.toLowerCase();
    if (code && !seen.has(key)) {
      seen.add(key);
      result.push(code);
    }
  }
  return result;
}

function hasNonEmptyList(value: string | readonly string[] | null | undefined): boolean {
  if (!value) return false;
  const list = typeof value === "string" ? value.split(/[,،\r\n]+/) : value;
  return list.some((item) => item.trim().length > 0);
}

function resolveExpiresInDays(input: ApiKeySecurityPostureInput): number | null {
  if (input.expiresInDays !== undefined) return input.expiresInDays;
  if (!input.expiresAt) return null;
  const parsed = Date.parse(input.expiresAt);
  if (!Number.isFinite(parsed)) return null;
  const nowMs = input.nowMs ?? Date.now();
  return (parsed - nowMs) / DAY_MS;
}

export function resolveSecurityPostureGrade(score: number, maxScore: number): SecurityPostureGrade {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 80) return "strong";
  if (pct >= 60) return "good";
  if (pct >= 40) return "fair";
  return "weak";
}

export function computeApiKeySecurityPosture(
  input: ApiKeySecurityPostureInput,
): ApiKeySecurityPosture {
  const restricted = input.isFieldRestricted ?? (() => false);
  const lifecycleRestricted = ["status", "isActive", "expiresAt", "revokedAt"].some(restricted);
  const checks: ApiKeySecurityPostureCheck[] = [];
  const recommendations: ApiKeySecurityPostureRecommendation[] = [];

  // 1. active_lifecycle (15)
  if (lifecycleRestricted) {
    checks.push({ id: "active_lifecycle", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const active = input.isCurrentlyActive ?? true;
    checks.push({
      id: "active_lifecycle",
      status: active ? "pass" : "fail",
      earnedPoints: active ? 15 : 0,
      weight: 15,
    });
    if (!active) {
      recommendations.push({
        code: "KEY_INACTIVE",
        severity: "high",
        actionTarget: "lifecycle",
      });
    }
  }

  // 2. expiration_bounded (20)
  if (restricted("expiresAt")) {
    checks.push({ id: "expiration_bounded", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const days = resolveExpiresInDays(input);
    if (days !== null && days > 14) {
      checks.push({
        id: "expiration_bounded",
        status: "pass",
        earnedPoints: 20,
        weight: 20,
        detailValue: Math.ceil(days),
      });
    } else if (days !== null && days > 0) {
      checks.push({
        id: "expiration_bounded",
        status: "warn",
        earnedPoints: 10,
        weight: 20,
        detailValue: Math.ceil(days),
      });
      recommendations.push({
        code: "EXPIRING_SOON",
        severity: "medium",
        actionTarget: "expiration",
      });
    } else {
      checks.push({
        id: "expiration_bounded",
        status: "fail",
        earnedPoints: 0,
        weight: 20,
        detailValue: days === null ? null : 0,
      });
      recommendations.push({
        code: "SET_EXPIRATION",
        severity: "high",
        actionTarget: "expiration",
      });
    }
  }

  // 3. ip_allowlist (20)
  if (restricted("ipWhitelist")) {
    checks.push({ id: "ip_allowlist", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const configured = hasNonEmptyList(input.ipWhitelist);
    checks.push({
      id: "ip_allowlist",
      status: configured ? "pass" : "warn",
      earnedPoints: configured ? 20 : 0,
      weight: 20,
    });
    if (!configured) {
      recommendations.push({
        code: "ADD_IP_ALLOWLIST",
        severity: "medium",
        actionTarget: "ip_allowlist",
      });
    }
  }

  // 4. least_privilege_scopes (15)
  if (restricted("scopes")) {
    checks.push({ id: "least_privilege_scopes", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const scopeList = parseScopes(input.scopes);
    const hasWildcard = scopeList.some((scope) => scope === "*" || scope.includes("*"));
    if (!hasWildcard && scopeList.length >= 1 && scopeList.length <= 5) {
      checks.push({
        id: "least_privilege_scopes",
        status: "pass",
        earnedPoints: 15,
        weight: 15,
        detailValue: scopeList.length,
      });
    } else if (!hasWildcard && scopeList.length >= 6 && scopeList.length <= 10) {
      checks.push({
        id: "least_privilege_scopes",
        status: "warn",
        earnedPoints: 10,
        weight: 15,
        detailValue: scopeList.length,
      });
      recommendations.push({
        code: "TIGHTEN_SCOPES",
        severity: "low",
        actionTarget: "scopes",
      });
    } else {
      checks.push({
        id: "least_privilege_scopes",
        status: "fail",
        earnedPoints: 0,
        weight: 15,
        detailValue: scopeList.length,
      });
      recommendations.push({
        code: "TIGHTEN_SCOPES",
        severity: hasWildcard || scopeList.length > 10 ? "high" : "medium",
        actionTarget: "scopes",
      });
    }
  }

  // 5. rate_limit_configured (10)
  if (restricted("rateLimitPerMinute")) {
    checks.push({ id: "rate_limit_configured", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const configured = input.rateLimitPerMinute != null && input.rateLimitPerMinute > 0;
    checks.push({
      id: "rate_limit_configured",
      status: configured ? "pass" : "warn",
      earnedPoints: configured ? 10 : 0,
      weight: 10,
      detailValue: configured ? input.rateLimitPerMinute : null,
    });
    if (!configured) {
      recommendations.push({
        code: "SET_RATE_LIMIT",
        severity: "low",
        actionTarget: "limits",
      });
    }
  }

  // 6. monthly_quota_configured (10)
  if (restricted("monthlyQuota")) {
    checks.push({
      id: "monthly_quota_configured",
      status: "restricted",
      earnedPoints: 0,
      weight: 0,
    });
  } else {
    const configured = input.monthlyQuota != null && input.monthlyQuota > 0;
    checks.push({
      id: "monthly_quota_configured",
      status: configured ? "pass" : "warn",
      earnedPoints: configured ? 10 : 0,
      weight: 10,
      detailValue: configured ? input.monthlyQuota : null,
    });
    if (!configured) {
      recommendations.push({
        code: "SET_MONTHLY_QUOTA",
        severity: "low",
        actionTarget: "limits",
      });
    }
  }

  // 7. rotation_freshness (10)
  const ageDays = input.ageDays ?? 0;
  if (ageDays <= 90) {
    checks.push({
      id: "rotation_freshness",
      status: "pass",
      earnedPoints: 10,
      weight: 10,
      detailValue: Math.max(0, Math.floor(ageDays)),
    });
  } else if (ageDays <= 180) {
    checks.push({
      id: "rotation_freshness",
      status: "warn",
      earnedPoints: 5,
      weight: 10,
      detailValue: Math.floor(ageDays),
    });
    recommendations.push({
      code: "ROTATE_KEY",
      severity: "medium",
      actionTarget: "lifecycle",
    });
  } else {
    checks.push({
      id: "rotation_freshness",
      status: "fail",
      earnedPoints: 0,
      weight: 10,
      detailValue: Math.floor(ageDays),
    });
    recommendations.push({
      code: "ROTATE_KEY",
      severity: "high",
      actionTarget: "lifecycle",
    });
  }

  // Informational non-penalizing check: allowed_origins (weight 0)
  if (restricted("allowedOrigins")) {
    checks.push({ id: "allowed_origins", status: "restricted", earnedPoints: 0, weight: 0 });
  } else {
    const hasOrigins = hasNonEmptyList(input.allowedOrigins);
    checks.push({
      id: "allowed_origins",
      status: hasOrigins ? "pass" : "info",
      earnedPoints: 0,
      weight: 0,
      detailValue: hasOrigins ? "configured" : "not_configured",
    });
    if (!hasOrigins && input.useCase === "mobile_app") {
      recommendations.push({
        code: "SET_ALLOWED_ORIGINS",
        severity: "low",
        actionTarget: "allowed_origins",
      });
    }
  }

  const score = checks.reduce((sum, check) => sum + check.earnedPoints, 0);
  const maxScore = checks.reduce((sum, check) => sum + check.weight, 0);
  return {
    score,
    maxScore,
    grade: resolveSecurityPostureGrade(score, maxScore),
    checks,
    recommendations,
  };
}
