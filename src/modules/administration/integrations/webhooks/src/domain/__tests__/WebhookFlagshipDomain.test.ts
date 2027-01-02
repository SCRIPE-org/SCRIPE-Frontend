import { describe, expect, it } from "vitest";
import { WebhookSubscription, WebhookSubscriptionListItem } from "../entities/Webhook";
import {
  WEBHOOK_ENVIRONMENTS,
  WEBHOOK_ICON_COLORS,
  WEBHOOK_ICON_KEYS,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  WEBHOOK_USE_CASES,
  extractSafeWebhookHost,
  resolveWebhookOwnerInitials,
} from "../entities/WebhookMetadata";
import { computeWebhookSecurityPosture } from "../entities/WebhookSecurityPosture";

describe("Webhook flagship metadata allowlists and safe host extraction", () => {
  it("exposes locked allowlists and authentic X-Webhook-Signature contract headers", () => {
    expect(WEBHOOK_ENVIRONMENTS).toEqual(["Production", "Staging", "Development"]);
    expect(WEBHOOK_USE_CASES).toEqual([
      "system_integration",
      "mobile_app",
      "analytics",
      "automation",
      "connector",
      "testing",
      "custom",
    ]);
    expect(WEBHOOK_ICON_KEYS).toHaveLength(14);
    expect(WEBHOOK_ICON_COLORS).toEqual([
      "lime",
      "sky",
      "violet",
      "amber",
      "emerald",
      "rose",
      "slate",
    ]);
    expect(WEBHOOK_SIGNATURE_HEADER).toBe("X-Webhook-Signature");
    expect(WEBHOOK_TIMESTAMP_HEADER).toBe("X-Webhook-Timestamp");
  });

  it("extracts strictly scheme and host, stripping paths, queries, tokens, fragments, and userinfo", () => {
    expect(
      extractSafeWebhookHost(
        "https://user:pass@Hooks.Example.COM:8443/v2/events?token=secret#frag",
      ),
    ).toBe("https://hooks.example.com:8443");
    expect(extractSafeWebhookHost("http://localhost:3000/hook?apiKey=123")).toBe(
      "http://localhost:3000",
    );
    expect(extractSafeWebhookHost("ftp://hooks.example.com/events")).toBe("");
    expect(extractSafeWebhookHost("not-a-url")).toBe("");
    expect(extractSafeWebhookHost(null)).toBe("");
  });

  it("resolves owner initials safely and prefers explicit name in displayName", () => {
    expect(resolveWebhookOwnerInitials("Seif Moustafa")).toBe("SM");
    expect(resolveWebhookOwnerInitials("Ops")).toBe("OP");
    expect(resolveWebhookOwnerInitials("  ")).toBe("");

    const sub = new WebhookSubscription({
      id: "wh-1",
      scope: "tenant_only",
      tenantId: "t1",
      tenantName: "Tenant One",
      url: "https://hooks.example.com/events",
      name: "Billing Hook",
      description: "Legacy description",
      environment: "Staging",
      useCase: "connector",
      iconKey: "plug",
      iconColor: "violet",
      events: ["order.paid"],
      isActive: true,
      secret: "••••••••",
      hasPreviousSecret: false,
      previousSecretExpiresAt: null,
      maxRetries: 3,
      consecutiveFailures: 0,
      maxConsecutiveFailures: 10,
      lastDeliveryAt: null,
      lastDeliveryStatus: null,
      totalDeliveries: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
      successRate: 0,
      createdAt: "2026-12-01T00:00:00Z",
      modifiedAt: null,
    });
    expect(sub.displayName).toBe("Billing Hook");
    expect(sub.environment).toBe("Staging");

    const item = new WebhookSubscriptionListItem({
      id: "wh-1",
      scope: "tenant_only",
      tenantName: "Tenant One",
      url: "https://hooks.example.com/events",
      name: "Billing Hook",
      description: "Desc",
      environment: "Development",
      events: ["order.paid"],
      isActive: true,
      lastDeliveryAt: null,
      lastDeliveryStatus: null,
      successRate: 100,
      totalDeliveries: 5,
      successfulDeliveries: 5,
      failedDeliveries: 0,
    });
    expect(item.displayName).toBe("Billing Hook");
    expect(item.environment).toBe("Development");
  });
});

describe("Webhook deterministic 5-check security posture rubric", () => {
  it("scores 100/100 strong when all 5 controls pass", () => {
    const posture = computeWebhookSecurityPosture({
      url: "https://hooks.example.com/events",
      events: ["user.created", "booking.confirmed"],
      maxRetries: 3,
      maxConsecutiveFailures: 10,
      isActive: true,
      consecutiveFailures: 0,
      totalDeliveries: 200,
      successRatePct: 99.5,
    });
    expect(posture.score).toBe(100);
    expect(posture.maxScore).toBe(100);
    expect(posture.grade).toBe("strong");
    expect(posture.recommendations).toEqual([]);
  });

  it("scores partial and failing checks accurately across insecure URLs, wildcards, and unhealthy endpoints", () => {
    const posture = computeWebhookSecurityPosture({
      url: "http://hooks.example.com/events",
      events: ["*"],
      maxRetries: 0,
      maxConsecutiveFailures: 10,
      isActive: false,
      consecutiveFailures: 10,
      totalDeliveries: 10,
      successRatePct: 20,
    });
    // Only hmac_signing (25) passes.
    expect(posture.score).toBe(25);
    expect(posture.maxScore).toBe(100);
    expect(posture.grade).toBe("weak");
    expect(posture.recommendations.map((r) => r.code)).toEqual([
      "USE_HTTPS",
      "NARROW_EVENTS",
      "TUNE_RETRIES",
      "ENDPOINT_UNHEALTHY",
    ]);
  });

  it("excludes FLS-restricted controls from maxScore so hidden state cannot be inferred", () => {
    const restrict = (field: string) => field === "url" || field === "events";
    const secure = computeWebhookSecurityPosture({
      url: "https://hooks.example.com/events",
      events: ["order.paid"],
      maxRetries: 3,
      maxConsecutiveFailures: 10,
      isActive: true,
      isFieldRestricted: restrict,
    });
    const insecure = computeWebhookSecurityPosture({
      url: "http://insecure.example.com/events",
      events: ["*"],
      maxRetries: 3,
      maxConsecutiveFailures: 10,
      isActive: true,
      isFieldRestricted: restrict,
    });
    expect(secure).toEqual(insecure);
    expect(secure.score).toBe(55);
    expect(secure.maxScore).toBe(55);
    expect(secure.checks.find((c) => c.id === "https_tls")?.status).toBe("restricted");
    expect(secure.checks.find((c) => c.id === "scoped_events")?.status).toBe("restricted");
  });

  it.each(["maxRetries", "maxConsecutiveFailures"])(
    "excludes retry_and_circuit_breaker when %s is FLS-restricted",
    (restrictedField) => {
      const healthy = computeWebhookSecurityPosture({
        url: "https://hooks.example.com/events",
        events: ["order.paid"],
        maxRetries: 3,
        maxConsecutiveFailures: 10,
        isActive: true,
        isFieldRestricted: (field) => field === restrictedField,
      });
      const failing = computeWebhookSecurityPosture({
        url: "https://hooks.example.com/events",
        events: ["order.paid"],
        maxRetries: 0,
        maxConsecutiveFailures: 99,
        isActive: true,
        isFieldRestricted: (field) => field === restrictedField,
      });
      expect(healthy).toEqual(failing);
      expect(healthy.score).toBe(85);
      expect(healthy.maxScore).toBe(85);
      const check = healthy.checks.find((c) => c.id === "retry_and_circuit_breaker");
      expect(check).toEqual({
        id: "retry_and_circuit_breaker",
        status: "restricted",
        earnedPoints: 0,
        weight: 0,
      });
    },
  );

  it.each(["isActive", "consecutiveFailures", "totalDeliveries", "successRate", "successRatePct"])(
    "excludes delivery_health when %s is FLS-restricted",
    (restrictedField) => {
      const healthy = computeWebhookSecurityPosture({
        url: "https://hooks.example.com/events",
        events: ["order.paid"],
        maxRetries: 3,
        maxConsecutiveFailures: 10,
        isActive: true,
        consecutiveFailures: 0,
        totalDeliveries: 100,
        successRatePct: 99,
        isFieldRestricted: (field) => field === restrictedField,
      });
      const failing = computeWebhookSecurityPosture({
        url: "https://hooks.example.com/events",
        events: ["order.paid"],
        maxRetries: 3,
        maxConsecutiveFailures: 10,
        isActive: false,
        consecutiveFailures: 10,
        totalDeliveries: 100,
        successRatePct: 10,
        isFieldRestricted: (field) => field === restrictedField,
      });
      expect(healthy).toEqual(failing);
      expect(healthy.score).toBe(85);
      expect(healthy.maxScore).toBe(85);
      const check = healthy.checks.find((c) => c.id === "delivery_health");
      expect(check).toEqual({
        id: "delivery_health",
        status: "restricted",
        earnedPoints: 0,
        weight: 0,
      });
    },
  );
});
