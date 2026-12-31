import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { ApiKeyMapper } from "../ApiKeyMapper";
import { ApiKeyDetailMapper } from "../ApiKeyDetailMapper";
import { ApiKeyInsightsMapper } from "../ApiKeyInsightsMapper";
import { ApiKeyService } from "../../services/ApiKeyService";
import { ApiKeyDetailService } from "../../services/ApiKeyDetailService";

describe("ApiKey flagship mappers & read services", () => {
  it("normalizes dashboard summary DTOs, drops unknown allowlist values, and preserves null deltaPct", () => {
    const summary = ApiKeyInsightsMapper.toDashboardSummary({
      days: 30,
      totalKeys: 12,
      activeKeys: 9,
      activeSharePct: 75,
      nearLimitCount: 2,
      expiredKeys: 1,
      revokedKeys: 2,
      totalRequestsPeriod: 4800,
      previousPeriodRequests: 0,
      deltaPct: Number.NaN,
      dailyTrend: [
        { date: "2026-12-30", requests: 120, success: 118, errors: 2, avgLatencyMs: 42.5 },
      ],
      topKeys: [
        {
          id: "enc-1",
          name: "Prod Key",
          prefix: "7f2a9c4e",
          environment: 1,
          useCase: "evil_injection",
          iconKey: "<svg>",
          iconColor: "#ff00ff",
          requestsInPeriod: 2400,
          sharePct: 50,
          isNearLimit: true,
          quotaUsedPercent: 85,
        },
      ],
      perKeyUsage: [
        {
          keyId: "enc-1",
          requestsInPeriod: 2400,
          currentCycleHits: 850,
          monthlyQuota: 1000,
          quotaUsedPercent: 85,
          alertThresholdPercent: 80,
          isNearLimit: true,
        },
      ],
      nearLimitKeyIds: ["enc-1", ""],
    });

    expect(summary.deltaPct).toBeNull();
    expect(summary.nearLimitKeyIds).toEqual(["enc-1"]);
    expect(summary.topKeys[0].environment).toBe("Staging");
    expect(summary.topKeys[0].useCase).toBeUndefined();
    expect(summary.topKeys[0].iconKey).toBeUndefined();
    expect(summary.topKeys[0].iconColor).toBeUndefined();
  });

  it("strips redacted audit fields and raw JSON blobs and zeroes FLS-restricted posture checks", () => {
    const rawEvent = {
      encryptedEventId: "evt-1",
      occurredAtUtc: "2026-12-31T00:00:00Z",
      action: "Updated",
      actorDisplayName: "Seif",
      summary: "Updated settings",
      changedFieldNames: [
        "name",
        "KeyHash",
        "key_hash",
        "ipWhitelist",
        "ip_whitelist",
        "allowedOrigins",
        "allowed_origins",
        "owner_email",
        "rateLimitPerMinute",
      ],
      oldValues: '{"secret":"should-never-leak"}',
      newValues: '{"secret":"should-never-leak"}',
      userAgent: "secret-agent",
    };

    const insights = ApiKeyInsightsMapper.toInsights({
      keyId: "enc-1",
      days: 7,
      totalRequests: 500,
      previousPeriodRequests: 400,
      deltaPct: 25,
      successRatePct: 99.4,
      errorRatePct: 0.6,
      blockedHits: 3,
      avgLatencyMs: 65,
      monthlyQuota: 1000,
      currentMonthHits: 500,
      quotaUsedPercent: 50,
      quotaResetDay: 1,
      auditTimeline: [rawEvent as never],
      owner: { userId: "enc-user", displayName: "Seif Moustafa", email: null, initials: "" },
      securityPosture: {
        score: 999,
        maxScore: 999,
        grade: "strong",
        checks: [
          { id: "active_lifecycle", status: "pass", earnedPoints: 15, weight: 15 },
          { id: "ip_allowlist", status: "restricted", earnedPoints: 20, weight: 20 },
        ],
        recommendations: [
          { code: "SET_EXPIRATION", severity: "high", actionTarget: "expiration" },
          { code: "UNKNOWN_CODE", severity: "high", actionTarget: "expiration" },
        ],
      },
    });

    expect(insights.auditTimeline[0]).toEqual({
      encryptedEventId: "evt-1",
      occurredAtUtc: "2026-12-31T00:00:00Z",
      action: "Updated",
      actorDisplayName: "Seif",
      summary: "Updated settings",
      changedFieldNames: ["name", "rateLimitPerMinute"],
    });
    expect(JSON.stringify(insights)).not.toContain("should-never-leak");
    expect(insights.owner?.initials).toBe("SM");
    expect(insights.securityPosture.score).toBe(15);
    expect(insights.securityPosture.maxScore).toBe(15);
    expect(insights.securityPosture.checks[1]).toEqual({
      id: "ip_allowlist",
      status: "restricted",
      earnedPoints: 0,
      weight: 0,
      detailValue: null,
    });
    expect(insights.securityPosture.recommendations).toEqual([
      { code: "SET_EXPIRATION", severity: "high", actionTarget: "expiration" },
    ]);
  });

  it("maps additive list and detail metadata fields backwards-compatibly", () => {
    const entity = ApiKeyMapper.toEntity({
      id: "enc-1",
      name: "Analytics",
      description: "BI pipeline",
      prefix: "abcd1234",
      createdAt: "2026-12-01T00:00:00Z",
      lastUsedAt: "2026-12-31T01:00:00Z",
      environment: 2,
      useCase: "analytics",
      iconKey: "bar-chart-3",
      iconColor: "amber",
      ownerUserId: "enc-owner",
      ownerName: "Owner One",
      notifyOnExpiry: true,
      notifyOnUnusualActivity: false,
    });
    expect(entity.environment).toBe("Development");
    expect(entity.description).toBe("BI pipeline");
    expect(entity.iconKey).toBe("bar-chart-3");

    const detail = ApiKeyDetailMapper.toDetailEntity({
      id: "enc-1",
      name: "Analytics",
      prefix: "abcd1234",
      createdAt: "2026-12-01T00:00:00Z",
      lastUsedAt: null,
      lastUsedFromIp: null,
      environment: "Production",
      allowedOrigins: "https://bi.club.com",
      useCase: "bad_value",
    });
    expect(detail.environment).toBe("Production");
    expect(detail.allowedOrigins).toBe("https://bi.club.com");
    expect(detail.useCase).toBeUndefined();
  });

  it("clamps days to [1, 90] for dashboard summary and insights endpoints", async () => {
    const get = vi.fn().mockResolvedValue({});
    const api = { get } as unknown as IApiService;

    await new ApiKeyService(api).getDashboardSummary({ days: 365, environment: "Staging" });
    expect(get).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/integrations\/apikeys\/dashboard-summary\?.*days=90/),
    );
    expect(get).toHaveBeenLastCalledWith(expect.stringContaining("environment=Staging"));

    await new ApiKeyDetailService(api).getInsights("enc-1", { days: 0 });
    expect(get).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/integrations\/apikeys\/enc-1\/insights\?days=1$/),
    );
  });

  it("maps owner-options strictly to non-PII { userId, displayName, initials } and omits email", () => {
    const mapped = ApiKeyInsightsMapper.toOwnerOptions([
      { userId: "enc-1", displayName: "Seif Moustafa", initials: "", email: "leak@x.com" } as never,
      { userId: "   ", displayName: "Invalid", initials: "XX" },
      { userId: "enc-2", displayName: "Ops Lead", initials: "ol" },
    ]);
    expect(mapped).toEqual([
      { userId: "enc-1", displayName: "Seif Moustafa", initials: "SM" },
      { userId: "enc-2", displayName: "Ops Lead", initials: "OL" },
    ]);
    expect(JSON.stringify(mapped)).not.toContain("leak@x.com");
  });
});
