import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  computeRetryScheduleSeconds,
  computeTotalRetryDurationSeconds,
  isValidWebhookTag,
  normalizeWebhookTag,
} from "../../domain/entities/WebhookMetadata";
import {
  WebhookEventType,
  WebhookSubscription,
  type WebhookRecentDeliveryItem,
} from "../../domain/entities/Webhook";
import { WebhookMapper } from "../../data/mappers/WebhookMapper";
import { mapWebhookRetryStrategy, mapWebhookTags } from "../../data/mappers/WebhookDashboardMapper";

const { repo, routerPush, restrictSet } = vi.hoisted(() => ({
  repo: {
    getById: vi.fn(),
    update: vi.fn(),
    rotateSecret: vi.fn(),
    getDeliveryLogs: vi.fn(),
    getAvailableEvents: vi.fn(),
    getAnalytics: vi.fn(),
    getDeadLetters: vi.fn(),
    getOwnerOptions: vi.fn(),
    getRecentDeliveries: vi.fn(),
    getAuditTimeline: vi.fn(),
    toggle: vi.fn(),
    remove: vi.fn(),
    test: vi.fn(),
    replayDeadLetter: vi.fn(),
    replayAllDeadLetters: vi.fn(),
  },
  routerPush: vi.fn(),
  restrictSet: new Set<string>(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr", language: "en" }),
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));
vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => (field: string) => restrictSet.has(field),
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: "scope-w6", epoch: 1, isScopeReady: true }),
  isContextEpochStale: () => false,
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: () => true }),
}));
vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));
vi.mock("@core/crud", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/crud")>();
  return {
    ...actual,
    GenericCrudView: ({
      config,
      viewModel,
    }: {
      config: {
        toolbarContent?: ReactNode;
        columns: Array<{ key: string; render?: (val: unknown, item: unknown) => ReactNode }>;
      };
      viewModel: { items: unknown[] };
    }) => {
      const healthCol = config.columns.find((c) => c.key === "health");
      return (
        <div data-testid="mock-crud-view">
          <div data-testid="mock-crud-toolbar">{config.toolbarContent}</div>
          <div data-testid="mock-crud-health-cells">
            {viewModel.items.map((item, idx) => (
              <div key={idx}>{healthCol?.render?.(undefined, item)}</div>
            ))}
          </div>
        </div>
      );
    },
  };
});
vi.mock("../viewmodels/useWebhooksViewModel", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../viewmodels/useWebhooksViewModel")>();
  return {
    ...actual,
    useWebhooksViewModel: () => ({
      vm: {
        items: [
          {
            id: "wh-fls-1",
            url: "https://hooks.example.org/orders",
            name: "Orders Hook",
            description: "Orders",
            environment: "Production",
            useCase: "system_integration",
            iconKey: "webhook",
            iconColor: "sky",
            events: ["order.created", "order.updated"],
            subscribeAllEvents: false,
            isActive: true,
            isAutoDisabled: false,
            maxRetries: 3,
            retryBackoffStrategy: "Exponential",
            lastDeliveryAt: null,
            totalDeliveries: 500,
            successfulDeliveries: 495,
            failedDeliveries: 5,
            successRate: 99,
            ownerName: "Seif",
            ownerInitials: "SM",
            ownerUserId: "u-1",
          },
        ],
        pagination: { itemsCount: 1, page: 1, pageSize: 10 },
        refreshItems: vi.fn(),
      },
      statusFilter: "all",
      setStatusFilter: vi.fn(),
      environmentFilter: "all",
      setEnvironmentFilter: vi.fn(),
      getConfigBase: () => ({
        createFields: [],
        editFields: [],
        getItemDisplayName: () => "Orders Hook",
        deleteService: vi.fn(),
        permissions: {
          view: "webhooks.view",
          create: "webhooks.create",
          update: "webhooks.update",
        },
      }),
      handleToggle: vi.fn(),
      handleReplayActive: vi.fn(),
      isReplayingActive: false,
      healthSummary: null,
      isLoadingHealth: false,
    }),
  };
});
vi.mock("../viewmodels/useWebhookDashboardSummary", () => ({
  useWebhookDashboardSummary: () => ({
    summary: {
      days: 30,
      totalEndpoints: 1,
      activeEndpoints: 1,
      disabledEndpoints: 0,
      autoDisabledEndpoints: 0,
      totalEventSubscriptions: 7,
      totalDeliveriesPeriod: 500,
      previousPeriodDeliveries: 450,
      deltaPct: 11.1,
      deliveredCount: 495,
      failedCount: 5,
      deadLetteredCount: 2,
      retryingCount: 0,
      successRatePct: 99,
      avgLatencyMs: 120,
      p95LatencyMs: 245,
      activeEndpointsDelta: null,
      successRateDeltaPp: 0.4,
      failedDeltaPct: -10,
      dailyTrend: [],
      topEndpoints: [],
      perEndpointUsage: [],
      autoDisabledIds: [],
    },
    usageByWebhookId: new Map(),
    autoDisabledIds: new Set<string>(),
    isLoading: false,
    isUnavailable: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("../viewmodels/useWebhookRecentDeliveries", () => ({
  useWebhookRecentDeliveries: () => ({
    items: [],
    totalCount: 0,
    isLoading: false,
    isFetching: false,
    isUnavailable: false,
    refetch: vi.fn(),
  }),
}));
vi.mock("../components/WebhookCommandCenterRail", () => ({
  WebhookCommandCenterRail: () => <aside data-testid="mock-cc-rail" />,
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: { webhookRepository: repo },
}));

import { WebhookRecentDeliveriesCard } from "../components/WebhookRecentDeliveriesCard";
import { WebhookEventCatalogPanel } from "../components/WebhookEventCatalogPanel";
import { WebhookRepository } from "../../data/repositories/WebhookRepository";
import { WebhookIntelligenceDeck } from "../components/WebhookIntelligenceDeck";
import { WebhookEditView } from "./WebhookEditView";
import { WebhooksView } from "./WebhooksView";

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("Webhook W6 metadata helpers & mappers", () => {
  it("computes Exponential, Linear, and Fixed backoff schedules bounded by maxDelay", () => {
    expect(computeRetryScheduleSeconds(4, 10, 60, "Exponential")).toEqual([10, 20, 40, 60]);
    expect(computeRetryScheduleSeconds(4, 10, 35, "Linear")).toEqual([10, 20, 30, 35]);
    expect(computeRetryScheduleSeconds(3, 15, 60, "Fixed")).toEqual([15, 15, 15]);
    expect(computeTotalRetryDurationSeconds([10, 20, 40])).toBe(70);
  });

  it("enforces strict lowercase ASCII tag allowlist and caps at 10 distinct tags", () => {
    expect(normalizeWebhookTag("  Billing.Prod  ")).toBe("billing.prod");
    expect(isValidWebhookTag("billing.prod")).toBe(true);
    expect(isValidWebhookTag("bad tag!")).toBe(false);
    expect(isValidWebhookTag("-leading-dash")).toBe(false);
    expect(mapWebhookRetryStrategy(0)).toBe("Exponential");
    expect(mapWebhookRetryStrategy(1)).toBe("Linear");
    expect(mapWebhookRetryStrategy(2)).toBe("Fixed");
    expect(
      mapWebhookTags([
        "Prod",
        "prod",
        "invalid space",
        "t1",
        "t2",
        "t3",
        "t4",
        "t5",
        "t6",
        "t7",
        "t8",
        "t9",
        "t10",
      ]),
    ).toHaveLength(10);
  });

  it("sanitizes recent delivery host URLs and supports DeliveryStatus.Failed", () => {
    const mapped = WebhookMapper.toRecentDeliveryEntity({
      id: "log-1",
      subscriptionId: "wh-1",
      endpointName: "CRM Sync",
      endpointUrlHost: "https://hooks.example.com/secret?token=abc",
      eventType: "tenant.updated",
      status: "Failed",
      httpStatusCode: 502,
      attemptNumber: 3,
      maxAttempts: 3,
      latencyMs: 1400,
      isSuccess: false,
      errorMessage: "Bad Gateway",
      createdAt: "2026-12-30T12:00:00Z",
    });
    expect(mapped.endpointUrlHost).toBe("https://hooks.example.com");
    expect(mapped.status).toBe("Failed");
    expect(mapped.latencyMs).toBe(1400);
  });
});

describe("Webhook Command Center sub-components", () => {
  it("renders cross-endpoint recent deliveries including Failed status and unavailable fallback", () => {
    const item: WebhookRecentDeliveryItem = {
      id: "rd-1",
      subscriptionId: "wh-1",
      endpointName: "CRM Sync",
      endpointUrlHost: "https://hooks.example.com",
      eventType: "tenant.updated",
      status: "Failed",
      httpStatusCode: 502,
      attemptNumber: 3,
      maxAttempts: 3,
      latencyMs: 520,
      isSuccess: false,
      errorMessage: "Timeout",
      createdAt: "2026-12-30T12:00:00Z",
    };

    const { rerender } = render(
      <WebhookRecentDeliveriesCard
        items={[item]}
        isLoading={false}
        isUnavailable={false}
        statusFilter="all"
      />,
    );
    expect(screen.getByText("CRM Sync")).toBeInTheDocument();
    expect(screen.getByText("tenant.updated")).toBeInTheDocument();
    expect(screen.getByText("webhooks.status.failed")).toBeInTheDocument();

    rerender(
      <WebhookRecentDeliveriesCard
        items={[]}
        isLoading={false}
        isUnavailable={true}
        statusFilter="all"
      />,
    );
    expect(
      screen.getByText("webhooks.flagship.commandCenter.unavailableDeliveries"),
    ).toBeInTheDocument();
  });

  it("renders sample payload JSON safely in WebhookEventCatalogPanel", () => {
    render(
      <WebhookEventCatalogPanel
        isLoading={false}
        events={[
          new WebhookEventType(
            "tenant.updated",
            "tenant",
            "Tenant updated",
            '{"event":"tenant.updated","safe":true}',
          ),
        ]}
      />,
    );
    expect(screen.getByText(/"safe": true/)).toBeInTheDocument();
  });
});

describe("WebhookEditView W6 policy, alerting, tags, and FLS", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    restrictSet.clear();
    repo.getById.mockResolvedValue(
      new WebhookSubscription({
        id: "wh-w6",
        scope: "tenant_only",
        tenantId: "t-1",
        tenantName: "Tenant 1",
        url: "https://hooks.example.org/orders",
        name: "Orders Hook",
        description: "Orders",
        environment: "Production",
        useCase: "system_integration",
        iconKey: "webhook",
        iconColor: "sky",
        events: ["order.created"],
        subscribeAllEvents: false,
        isActive: true,
        secret: "••••••••",
        hasPreviousSecret: false,
        previousSecretExpiresAt: null,
        maxRetries: 3,
        consecutiveFailures: 0,
        maxConsecutiveFailures: 10,
        timeoutSeconds: 30,
        retryBackoffStrategy: "Exponential",
        initialRetryDelaySeconds: 10,
        maxRetryDelaySeconds: 1800,
        deadLetterEnabled: true,
        tags: ["billing"],
        alertingEnabled: false,
        alertFailureRatePercent: 5,
        alertWindowMinutes: 15,
        lastDeliveryAt: null,
        lastDeliveryStatus: null,
        totalDeliveries: 10,
        successfulDeliveries: 10,
        failedDeliveries: 0,
        successRate: 100,
        createdAt: "2026-12-01T00:00:00Z",
        modifiedAt: null,
      }),
    );
    repo.getDeliveryLogs.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getAvailableEvents.mockResolvedValue([
      new WebhookEventType("order.created", "orders", "Order created"),
    ]);
    repo.getAnalytics.mockResolvedValue({
      successRate: 100,
      avgLatencyMs: 90,
      p95LatencyMs: 140,
      totalEvents: 10,
      deliveredEvents: 10,
      failedEvents: 0,
      deadLetteredCount: 0,
      retryingCount: 0,
      dailyStats: [],
    });
    repo.getOwnerOptions.mockResolvedValue([]);
    repo.update.mockResolvedValue(undefined);
  });

  it("saves dirty timeout, alerting, and tags patches cleanly", async () => {
    renderWithClient(<WebhookEditView webhookId="wh-w6" />);
    await waitFor(() =>
      expect(screen.getByLabelText("webhooks.flagship.retry.timeoutLabel")).toBeInTheDocument(),
    );

    fireEvent.change(screen.getByLabelText("webhooks.flagship.retry.timeoutLabel"), {
      target: { value: "15" },
    });
    fireEvent.click(screen.getByLabelText("webhooks.flagship.alerting.enableLabel"));
    fireEvent.change(screen.getByLabelText("webhooks.flagship.tags.label"), {
      target: { value: "PROD.EU" },
    });
    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.tags.addAction" }));

    const saveButton = screen.getByRole("button", { name: "webhooks.flagship.edit.saveChanges" });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(repo.update).toHaveBeenCalledWith("wh-w6", {
        timeoutSeconds: 15,
        alertingEnabled: true,
        tags: ["billing", "prod.eu"],
      }),
    );
  });

  it("hides FLS-restricted timeout, alerting, and tags controls", async () => {
    restrictSet.add("timeoutSeconds");
    restrictSet.add("alertingEnabled");
    restrictSet.add("tags");

    renderWithClient(<WebhookEditView webhookId="wh-w6" />);
    await waitFor(() =>
      expect(screen.getByLabelText("webhooks.flagship.wizard.nameLabel")).toBeInTheDocument(),
    );

    expect(screen.queryByLabelText("webhooks.flagship.retry.timeoutLabel")).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("webhooks.flagship.alerting.enableLabel"),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("webhooks.flagship.tags.label")).not.toBeInTheDocument();
  });

  it("masks FLS-restricted Delivery Health telemetry and retry schedule preview on edit", async () => {
    restrictSet.add("successRate");
    restrictSet.add("successfulDeliveries");
    restrictSet.add("failedDeliveries");
    restrictSet.add("retryBackoffStrategy");

    renderWithClient(<WebhookEditView webhookId="wh-w6" />);
    await waitFor(() =>
      expect(screen.getByText("webhooks.flagship.edit.deliveryHealthTitle")).toBeInTheDocument(),
    );

    expect(screen.queryByText("webhooks.flagship.edit.deliveryHealthy")).not.toBeInTheDocument();
    expect(screen.queryByText("webhooks.flagship.retry.schedulePreview")).not.toBeInTheDocument();
    expect(screen.getAllByText("webhooks.flagship.posture.restricted").length).toBeGreaterThan(2);
  });
});

describe("WebhookRepository recent deliveries & Command Center FLS", () => {
  it("supports both bare array and wrapped { items, totalCount } envelopes", async () => {
    const sample = {
      id: "del-1",
      subscriptionId: "wh-1",
      endpointName: "Orders",
      endpointUrlHost: "https://hooks.example.org",
      eventType: "order.created",
      status: "Delivered",
      httpStatusCode: 200,
      attemptNumber: 1,
      maxAttempts: 3,
      latencyMs: 120,
      isSuccess: true,
      errorMessage: null,
      createdAt: "2026-12-31T10:00:00Z",
    };
    const service = {
      getRecentDeliveries: vi
        .fn()
        .mockResolvedValueOnce([sample])
        .mockResolvedValueOnce({ items: [sample], totalCount: 17 }),
    } as any;
    const repoInstance = new WebhookRepository(service);

    const bare = await repoInstance.getRecentDeliveries({ status: "all", limit: 20 });
    expect(bare.items).toHaveLength(1);
    expect(bare.totalCount).toBe(1);

    const wrapped = await repoInstance.getRecentDeliveries({ status: "all", limit: 20 });
    expect(wrapped.items).toHaveLength(1);
    expect(wrapped.totalCount).toBe(17);
  });

  it("redacts restricted endpoint name, host, eventType, and metrics in Command Center cards", () => {
    const { container } = renderWithClient(
      <>
        <WebhookRecentDeliveriesCard
          items={[
            {
              id: "del-2",
              subscriptionId: "wh-1",
              endpointName: "SecretOrders",
              endpointUrlHost: "https://secret.example.org",
              eventType: "billing.invoice_paid",
              status: "Delivered",
              httpStatusCode: 200,
              attemptNumber: 1,
              maxAttempts: 3,
              latencyMs: 120,
              isSuccess: true,
              errorMessage: null,
              createdAt: "2026-12-31T10:00:00Z",
            },
          ]}
          isLoading={false}
          isUnavailable={false}
          statusFilter="all"
          isNameRestricted
          isUrlRestricted
          isEventsRestricted
        />
        <WebhookIntelligenceDeck
          summary={{
            days: 30,
            totalEndpoints: 1,
            activeEndpoints: 1,
            disabledEndpoints: 0,
            autoDisabledEndpoints: 0,
            totalDeliveriesPeriod: 420,
            previousPeriodDeliveries: 400,
            deltaPct: 5,
            deliveredCount: 410,
            failedCount: 10,
            deadLetteredCount: 0,
            retryingCount: 0,
            successRatePct: 97.6,
            avgLatencyMs: 110,
            dailyTrend: [
              { date: "2026-12-30", total: 420, delivered: 410, failed: 10, avgLatencyMs: 110 },
            ],
            topEndpoints: [
              {
                id: "wh-1",
                name: "SecretOrders",
                urlHost: "https://secret.example.org",
                description: "PrivateDesc",
                environment: "Production",
                useCase: "system_integration",
                iconKey: "webhook",
                iconColor: "sky",
                deliveriesInPeriod: 420,
                deliveredCount: 410,
                failedCount: 10,
                successRatePct: 97.6,
                sharePct: 100,
                isAutoDisabled: false,
              },
            ],
            perEndpointUsage: [],
            autoDisabledIds: [],
          }}
          isLoading={false}
          isUnavailable={false}
          canCreate={false}
          days={30}
          onCreateClick={vi.fn()}
          onReviewAutoDisabled={vi.fn()}
          isNameRestricted
          isUrlRestricted
          isDescriptionRestricted
          isMetricsRestricted
        />
      </>,
    );

    expect(container.textContent).not.toContain("SecretOrders");
    expect(container.textContent).not.toContain("https://secret.example.org");
    expect(container.textContent).not.toContain("PrivateDesc");
    expect(container.textContent).not.toContain("billing.invoice_paid");
    expect(container.textContent).not.toContain("420");
    expect(screen.getAllByText("webhooks.flagship.posture.restricted").length).toBeGreaterThan(3);
  });

  it("masks Command Center KPIs, Failed tab badge, health column, and hides healthFilter under FLS", () => {
    restrictSet.clear();
    restrictSet.add("events");
    restrictSet.add("totalDeliveries");
    restrictSet.add("successfulDeliveries");
    restrictSet.add("failedDeliveries");
    restrictSet.add("successRate");

    const { container } = renderWithClient(<WebhooksView />);

    expect(container.textContent).not.toContain("99.0%");
    expect(container.textContent).not.toContain("245");
    expect(container.textContent).not.toContain("120");
    expect(
      screen.queryByRole("combobox", { name: "webhooks.flagship.commandCenter.healthFilterLabel" }),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("mock-crud-health-cells").textContent).toContain(
      "webhooks.flagship.posture.restricted",
    );
    expect(screen.getByTestId("mock-crud-health-cells").textContent).not.toContain(
      "webhooks.flagship.commandCenter.healthHealthy",
    );
    const failedTab = screen.getByRole("tab", {
      name: /webhooks\.flagship\.commandCenter\.tabFailedEvents/,
    });
    expect(failedTab.textContent).not.toContain("2");
    expect(
      screen.getAllByText("webhooks.flagship.posture.restricted").length,
    ).toBeGreaterThanOrEqual(5);
  });
});
