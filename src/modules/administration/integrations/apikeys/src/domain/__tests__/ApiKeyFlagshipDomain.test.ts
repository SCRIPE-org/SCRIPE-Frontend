import { describe, expect, it } from "vitest";
import { ApiKey } from "../entities/ApiKey";
import { ApiKeyDetail } from "../entities/ApiKeyDetail";
import {
  API_KEY_ENVIRONMENTS,
  API_KEY_ICON_COLORS,
  API_KEY_ICON_KEYS,
  API_KEY_USE_CASES,
  formatApiKeyDisplayPrefix,
  normalizeAllowedOrigins,
  resolveApiKeyOwnerInitials,
  resolveRateLimitProfileId,
  validateAllowedOrigin,
} from "../entities/ApiKeyMetadata";
import { computeApiKeySecurityPosture } from "../entities/ApiKeySecurityPosture";

describe("ApiKey flagship metadata allowlists & origin validation", () => {
  it("exposes the locked closed allowlists for environments, use cases, icons, and tokens", () => {
    expect(API_KEY_ENVIRONMENTS).toEqual(["Production", "Staging", "Development"]);
    expect(API_KEY_USE_CASES).toEqual([
      "system_integration",
      "mobile_app",
      "analytics",
      "automation",
      "connector",
      "testing",
      "custom",
    ]);
    expect(API_KEY_ICON_KEYS).toContain("layers");
    expect(API_KEY_ICON_KEYS).toContain("webhook");
    expect(API_KEY_ICON_COLORS).toEqual([
      "lime",
      "sky",
      "violet",
      "amber",
      "emerald",
      "rose",
      "slate",
    ]);
  });

  it("formats display prefixes from environment without duplicating existing prefixes", () => {
    expect(formatApiKeyDisplayPrefix("7f2a9c4e", "Production")).toBe("sc_live_7f2a9c4e");
    expect(formatApiKeyDisplayPrefix("7f2a9c4e", "Staging")).toBe("sc_stage_7f2a9c4e");
    expect(formatApiKeyDisplayPrefix("7f2a9c4e", "Development")).toBe("sc_dev_7f2a9c4e");
    expect(formatApiKeyDisplayPrefix("sc_stage_7f2a9c4e", "Production")).toBe("sc_stage_7f2a9c4e");
    expect(formatApiKeyDisplayPrefix("7f2a9c4e")).toBe("7f2a9c4e");
    expect(formatApiKeyDisplayPrefix("  ")).toBe("");
  });

  it("resolves rate limit profile IDs and owner initials", () => {
    expect(resolveRateLimitProfileId(null)).toBe("platform_default");
    expect(resolveRateLimitProfileId(60)).toBe("conservative");
    expect(resolveRateLimitProfileId(300)).toBe("standard");
    expect(resolveRateLimitProfileId(1000)).toBe("high_volume");
    expect(resolveRateLimitProfileId(250)).toBe("custom");
    expect(resolveApiKeyOwnerInitials("Seif Moustafa")).toBe("SM");
    expect(resolveApiKeyOwnerInitials("Admin")).toBe("AD");
    expect(resolveApiKeyOwnerInitials("  ")).toBe("");
  });

  it.each([
    { raw: "https://App.Club.COM", env: "Production" as const, expected: "https://app.club.com" },
    {
      raw: "https://app.club.com:8443/",
      env: "Staging" as const,
      expected: "https://app.club.com:8443",
    },
    {
      raw: "http://localhost:3000",
      env: "Development" as const,
      expected: "http://localhost:3000",
    },
    {
      raw: "http://127.0.0.1:5173/",
      env: "Development" as const,
      expected: "http://127.0.0.1:5173",
    },
  ])("accepts canonical origin $raw for $env", ({ raw, env, expected }) => {
    expect(validateAllowedOrigin(raw, env)).toEqual({ ok: true, origin: expected });
  });

  it.each([
    { raw: "", env: "Production" as const, code: "originInvalid" },
    { raw: "null", env: "Production" as const, code: "originInvalid" },
    { raw: "https://*.club.com", env: "Production" as const, code: "originWildcardForbidden" },
    { raw: "http://localhost:3000", env: "Production" as const, code: "originHttpsRequired" },
    { raw: "http://localhost:3000", env: "Staging" as const, code: "originHttpsRequired" },
    { raw: "http://app.club.com", env: "Development" as const, code: "originHttpsRequired" },
    { raw: "https://app.club.com/api", env: "Production" as const, code: "originPathForbidden" },
    { raw: "https://app.club.com?x=1", env: "Production" as const, code: "originPathForbidden" },
    { raw: "https://app.club.com#top", env: "Production" as const, code: "originPathForbidden" },
    {
      raw: "https://user:pass@app.club.com",
      env: "Production" as const,
      code: "originUserInfoForbidden",
    },
    { raw: "https://[fe80::1%25eth0]", env: "Production" as const, code: "originInvalid" },
    { raw: "ftp://app.club.com", env: "Production" as const, code: "originInvalid" },
  ])("rejects invalid origin '$raw' for $env ($code)", ({ raw, env, code }) => {
    expect(validateAllowedOrigin(raw, env)).toEqual({ ok: false, code });
  });

  it("deduplicates origins and enforces max count and serialized length caps", () => {
    const dup = normalizeAllowedOrigins(
      "https://app.club.com, https://APP.club.com, https://portal.club.com",
      "Production",
    );
    expect(dup.origins).toEqual(["https://app.club.com", "https://portal.club.com"]);
    expect(dup.serialized).toBe("https://app.club.com,https://portal.club.com");
    expect(dup.errors).toEqual([{ entry: "https://APP.club.com", code: "originDuplicate" }]);

    const tooMany = normalizeAllowedOrigins(
      Array.from({ length: 51 }, (_, index) => `https://s${index}.club.com`),
      "Production",
    );
    expect(tooMany.errors.some((issue) => issue.code === "originMaxCount")).toBe(true);

    const tooLong = normalizeAllowedOrigins(
      Array.from({ length: 45 }, (_, index) => `https://${"a".repeat(40)}-${index}.club.example`),
      "Production",
    );
    expect(tooLong.errors.some((issue) => issue.code === "originLength")).toBe(true);
  });
});

describe("computeApiKeySecurityPosture (7-check deterministic rubric + FLS isolation)", () => {
  const nowMs = Date.parse("2026-12-31T00:00:00Z");

  it("scores 100/100 strong when all 7 real controls pass", () => {
    const posture = computeApiKeySecurityPosture({
      isCurrentlyActive: true,
      expiresAt: "2027-03-31T00:00:00Z",
      ipWhitelist: "203.0.113.0/24",
      scopes: ["read:events", "read:data"],
      rateLimitPerMinute: 300,
      monthlyQuota: 100_000,
      allowedOrigins: "https://app.club.com",
      ageDays: 10,
      nowMs,
    });
    expect(posture.score).toBe(100);
    expect(posture.maxScore).toBe(100);
    expect(posture.grade).toBe("strong");
    expect(posture.recommendations).toEqual([]);
    expect(posture.checks.find((c) => c.id === "allowed_origins")).toEqual({
      id: "allowed_origins",
      status: "pass",
      earnedPoints: 0,
      weight: 0,
      detailValue: "configured",
    });
  });

  it("applies exact partial weights for expiring soon, 6-10 scopes, and 91-180d age", () => {
    const posture = computeApiKeySecurityPosture({
      isCurrentlyActive: true,
      expiresInDays: 7,
      ipWhitelist: null,
      scopes: ["a", "b", "c", "d", "e", "f"],
      rateLimitPerMinute: null,
      monthlyQuota: null,
      ageDays: 120,
      useCase: "mobile_app",
    });
    // 15 (active) + 10 (<=14d) + 0 (ip) + 10 (6-10 scopes) + 0 (rate) + 0 (quota) + 5 (91-180d) = 40
    expect(posture.score).toBe(40);
    expect(posture.maxScore).toBe(100);
    expect(posture.grade).toBe("fair");
    expect(posture.recommendations.map((r) => r.code)).toEqual([
      "EXPIRING_SOON",
      "ADD_IP_ALLOWLIST",
      "TIGHTEN_SCOPES",
      "SET_RATE_LIMIT",
      "SET_MONTHLY_QUOTA",
      "ROTATE_KEY",
      "SET_ALLOWED_ORIGINS",
    ]);
  });

  it("scores wildcard scopes and >180d inactive keys as weak", () => {
    const posture = computeApiKeySecurityPosture({
      isCurrentlyActive: false,
      expiresInDays: null,
      scopes: ["*"],
      ageDays: 200,
    });
    expect(posture.score).toBe(0);
    expect(posture.maxScore).toBe(100);
    expect(posture.grade).toBe("weak");
  });

  it("does not award posture points for zero rateLimitPerMinute or monthlyQuota", () => {
    const posture = computeApiKeySecurityPosture({
      isCurrentlyActive: true,
      expiresInDays: 60,
      ipWhitelist: "203.0.113.0/24",
      scopes: ["read:data"],
      rateLimitPerMinute: 0,
      monthlyQuota: 0,
      ageDays: 5,
    });
    expect(posture.score).toBe(80);
    expect(posture.checks.find((c) => c.id === "rate_limit_configured")).toEqual({
      id: "rate_limit_configured",
      status: "warn",
      earnedPoints: 0,
      weight: 10,
      detailValue: null,
    });
    expect(posture.checks.find((c) => c.id === "monthly_quota_configured")).toEqual({
      id: "monthly_quota_configured",
      status: "warn",
      earnedPoints: 0,
      weight: 10,
      detailValue: null,
    });
  });

  it("excludes FLS-restricted controls from maxScore so hidden state cannot be inferred", () => {
    const restrict = (field: string) => field === "ipWhitelist" || field === "allowedOrigins";
    const withHiddenControlSet = computeApiKeySecurityPosture({
      isCurrentlyActive: true,
      expiresInDays: 60,
      ipWhitelist: "203.0.113.10",
      allowedOrigins: "https://secret.club.com",
      scopes: ["read:data"],
      rateLimitPerMinute: 100,
      monthlyQuota: 1000,
      ageDays: 5,
      isFieldRestricted: restrict,
    });
    const withHiddenControlEmpty = computeApiKeySecurityPosture({
      isCurrentlyActive: true,
      expiresInDays: 60,
      ipWhitelist: null,
      allowedOrigins: null,
      scopes: ["read:data"],
      rateLimitPerMinute: 100,
      monthlyQuota: 1000,
      ageDays: 5,
      isFieldRestricted: restrict,
    });
    expect(withHiddenControlSet).toEqual(withHiddenControlEmpty);
    expect(withHiddenControlSet.score).toBe(80);
    expect(withHiddenControlSet.maxScore).toBe(80);
    expect(withHiddenControlSet.checks.find((c) => c.id === "ip_allowlist")?.status).toBe(
      "restricted",
    );
    expect(withHiddenControlSet.checks.find((c) => c.id === "allowed_origins")?.status).toBe(
      "restricted",
    );
    expect(withHiddenControlSet.recommendations.map((r) => r.code)).not.toContain(
      "ADD_IP_ALLOWLIST",
    );
  });
});

describe("ApiKey and ApiKeyDetail flagship getters", () => {
  it("exposes additive flagship metadata cleanly", () => {
    const key = new ApiKey({
      id: "enc-1",
      name: "Partner Sync",
      description: "Nightly sync",
      prefix: "7f2a9c4e",
      scopes: "read:data,read:events",
      createdAt: "2026-12-01T00:00:00Z",
      lastUsedAt: "2026-12-30T12:00:00Z",
      environment: "Staging",
      useCase: "connector",
      iconKey: "plug",
      iconColor: "violet",
      ownerUserId: "enc-owner",
      ownerName: "Seif Moustafa",
      ownerInitials: "SM",
      notifyOnExpiry: true,
      notifyOnUnusualActivity: true,
    });
    expect(key.environment).toBe("Staging");
    expect(key.useCase).toBe("connector");
    expect(key.iconKey).toBe("plug");
    expect(key.iconColor).toBe("violet");
    expect(key.description).toBe("Nightly sync");
    expect(key.ownerInitials).toBe("SM");

    const detail = new ApiKeyDetail({
      id: "enc-1",
      name: "Partner Sync",
      prefix: "7f2a9c4e",
      createdAt: "2026-12-01T00:00:00Z",
      lastUsedAt: null,
      lastUsedFromIp: null,
      allowedOrigins: "https://app.club.com, https://portal.club.com",
      environment: "Production",
    });
    expect(detail.allowedOriginsArray).toEqual(["https://app.club.com", "https://portal.club.com"]);
    expect(detail.environment).toBe("Production");
  });
});
