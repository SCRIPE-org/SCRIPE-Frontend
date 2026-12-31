import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { WebhookDashboardMapper } from "../WebhookDashboardMapper";
import { WebhookService } from "../../services/WebhookService";

describe("Webhook dashboard summary and owner options mapping", () => {
  it("strips secret/header/payload fields, sanitizes urlHost, drops bad allowlists, and preserves null deltaPct", () => {
    const mapped = WebhookDashboardMapper.toDashboardSummary({
      days: 30,
      totalEndpoints: 8,
      activeEndpoints: 6,
      disabledEndpoints: 2,
      autoDisabledEndpoints: 1,
      totalDeliveriesPeriod: 1200,
      previousPeriodDeliveries: 0,
      deltaPct: Number.NaN,
      deliveredCount: 1180,
      failedCount: 20,
      deadLetteredCount: 2,
      retryingCount: 1,
      successRatePct: 98.3,
      avgLatencyMs: 142.5,
      dailyTrend: [{ date: "2026-12-30", delivered: 100, failed: 2, avgLatencyMs: 120 }],
      topEndpoints: [
        {
          id: "enc-wh-1",
          name: "Orders Hook",
          urlHost: "https://user:pass@hooks.club.com/events?token=super-secret-token",
          description: "Order notifications",
          environment: 1,
          useCase: "bad_case",
          iconKey: "<svg>",
          iconColor: "#ff0000",
          deliveriesInPeriod: 600,
          deliveredCount: 590,
          failedCount: 10,
          successRatePct: 98.3,
          sharePct: 50,
          isAutoDisabled: false,
          secret: "plain-secret-leak",
          previousSecret: "prev-secret-leak",
          requestHeaders: "X-Webhook-Signature: leak",
          payloadJson: '{"ssn":"123"}',
          responseBody: "body-leak",
        } as never,
      ],
      perEndpointUsage: [
        {
          subscriptionId: "enc-wh-1",
          deliveriesInPeriod: 600,
          successRatePct: 98.3,
          failedCount: 10,
          consecutiveFailures: 0,
          isAutoDisabled: false,
        },
      ],
      autoDisabledIds: ["enc-wh-2", ""],
    });

    expect(mapped.deltaPct).toBeNull();
    expect(mapped.dailyTrend[0]).toEqual({
      date: "2026-12-30",
      total: 102,
      delivered: 100,
      failed: 2,
      avgLatencyMs: 120,
    });
    expect(mapped.autoDisabledIds).toEqual(["enc-wh-2"]);
    expect(mapped.topEndpoints[0]).toEqual({
      id: "enc-wh-1",
      name: "Orders Hook",
      urlHost: "https://hooks.club.com",
      description: "Order notifications",
      environment: "Staging",
      useCase: undefined,
      iconKey: undefined,
      iconColor: undefined,
      deliveriesInPeriod: 600,
      deliveredCount: 590,
      failedCount: 10,
      successRatePct: 98.3,
      sharePct: 50,
      isAutoDisabled: false,
    });
    const serialized = JSON.stringify(mapped);
    expect(serialized).not.toContain("super-secret-token");
    expect(serialized).not.toContain("plain-secret-leak");
    expect(serialized).not.toContain("prev-secret-leak");
    expect(serialized).not.toContain("X-Webhook-Signature: leak");
    expect(serialized).not.toContain("body-leak");
  });

  it("maps owner-options strictly to non-PII { userId, displayName, initials } and omits email", () => {
    const mapped = WebhookDashboardMapper.toOwnerOptions([
      {
        userId: "enc-u1",
        displayName: "Seif Moustafa",
        initials: "",
        email: "leak@x.com",
      } as never,
      { userId: "   ", displayName: "Blank", initials: "BL" },
      { userId: "enc-u2", displayName: "Webhook Ops", initials: "wo" },
    ]);
    expect(mapped).toEqual([
      { userId: "enc-u1", displayName: "Seif Moustafa", initials: "SM" },
      { userId: "enc-u2", displayName: "Webhook Ops", initials: "WO" },
    ]);
    expect(JSON.stringify(mapped)).not.toContain("leak@x.com");
  });

  it("clamps dashboard-summary days to [1, 90] and targets /webhooks/owner-options", async () => {
    const get = vi.fn().mockResolvedValue({});
    const api = { get } as unknown as IApiService;
    const service = new WebhookService(api);

    await service.getDashboardSummary({ days: 365, environment: "Staging" });
    expect(get).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/webhooks\/dashboard-summary\?.*days=90/),
    );
    expect(get).toHaveBeenLastCalledWith(expect.stringContaining("environment=Staging"));

    await service.getDashboardSummary({ days: -5 });
    expect(get).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/webhooks\/dashboard-summary\?days=1$/),
    );

    await service.getOwnerOptions();
    expect(get).toHaveBeenLastCalledWith(expect.stringMatching(/\/webhooks\/owner-options$/));
  });
});
