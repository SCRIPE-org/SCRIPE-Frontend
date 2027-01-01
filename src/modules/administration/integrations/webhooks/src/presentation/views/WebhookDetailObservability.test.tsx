/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  WebhookAnalytics,
  WebhookDeliveryLog,
  WebhookSubscription,
  type WebhookAuditEventItem,
} from "../../domain/entities/Webhook";

const {
  mockPush,
  mockGetAuditTimeline,
  mockGetAvailableEvents,
  mockReplayAll,
  detailRestrictedFields,
} = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockGetAuditTimeline: vi.fn(),
  mockGetAvailableEvents: vi.fn(),
  mockReplayAll: vi.fn(),
  detailRestrictedFields: new Set<string>(),
}));

const canarySecret = "f".repeat(64);

const mockDetailVm: Record<string, any> = {};

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr", language: "en" }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock("@core/hooks/use-breadcrumb-override", () => ({
  useBreadcrumbOverride: () => {},
}));

vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => (field: string) => detailRestrictedFields.has(field),
}));

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@core/routing/docs", () => ({
  portalLink: (path: string) => new URL(`https://docs.example.test${path}`),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: "tenant-1", epoch: 1, isScopeReady: true }),
}));

vi.mock("@core/ui/chart", () => ({
  ScripeBarChart: ({ series }: { series: Array<{ key: string; stack?: string }> }) => (
    <div
      data-testid="mock-stacked-bar"
      data-stacks={series.map((s) => `${s.key}:${s.stack ?? ""}`).join(",")}
    />
  ),
  ScripeAreaChart: () => <div data-testid="mock-area-chart" />,
  ScripeRadialGauge: ({ value }: { value: number | null }) => (
    <div data-testid="mock-radial-gauge">{value ?? "—"}</div>
  ),
}));

vi.mock("../viewmodels/useWebhookDetailViewModel", () => ({
  useWebhookDetailViewModel: () => mockDetailVm,
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    webhookRepository: {
      getAuditTimeline: mockGetAuditTimeline,
      getAvailableEvents: mockGetAvailableEvents,
    },
  },
}));

if (typeof (globalThis as any).ResizeObserver === "undefined") {
  (globalThis as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

import { WebhookDetailView } from "./WebhookDetailView";

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function buildWebhook(overrides: Record<string, any> = {}) {
  return new WebhookSubscription({
    id: "wh-1",
    scope: "tenant_only",
    tenantId: "tenant-1",
    tenantName: "Acme",
    url: "https://hooks.example.org/events",
    name: "Booking Events Endpoint",
    description: "Real-time booking lifecycle events",
    environment: "Production",
    events: ["booking.created", "booking.updated"],
    isActive: true,
    secret: canarySecret,
    hasPreviousSecret: false,
    previousSecretExpiresAt: null,
    maxRetries: 5,
    consecutiveFailures: 0,
    maxConsecutiveFailures: 10,
    timeoutSeconds: 15,
    retryBackoffStrategy: "Exponential",
    initialRetryDelaySeconds: 10,
    maxRetryDelaySeconds: 1800,
    deadLetterEnabled: true,
    tags: ["booking", "prod"],
    lastDeliveryAt: "2026-12-31T10:00:00Z",
    lastDeliveryStatus: "Delivered",
    totalDeliveries: 1000,
    successfulDeliveries: 999,
    failedDeliveries: 1,
    successRate: 99.9,
    createdAt: "2026-12-01T10:00:00Z",
    modifiedAt: null,
    ...overrides,
  });
}

describe("WebhookDetailView (CN-VR-29 observability dashboard)", () => {
  beforeEach(() => {
    detailRestrictedFields.clear();
    mockPush.mockReset();
    mockReplayAll.mockReset();
    const auditItems: WebhookAuditEventItem[] = [
      {
        id: "aud-1",
        action: "retry_policy_updated",
        actorName: "Amelia Bell",
        actorInitials: "AB",
        summary: "Retry policy updated",
        occurredAt: "2026-12-31T09:50:00Z",
        details: "maxRetries 3 -> 5",
      },
    ];
    mockGetAuditTimeline.mockReset().mockResolvedValue(auditItems);
    mockGetAvailableEvents.mockReset().mockResolvedValue([]);

    Object.assign(mockDetailVm, {
      webhook: buildWebhook(),
      isLoading: false,
      error: null,
      detailDenied: false,
      activeTab: "overview",
      setActiveTab: vi.fn(),
      rotatedSecret: null,
      rotatedPreviousSecretExpiresAt: null,
      clearRotatedSecret: vi.fn(),
      rotateSecret: vi.fn(),
      isRotating: false,
      testPing: vi.fn(),
      testSampleEvent: vi.fn(),
      isTesting: false,
      testingEventType: null,
      testResult: null,
      lastTestedEventType: null,
      clearTestResult: vi.fn(),
      deliveryLogs: [
        new WebhookDeliveryLog({
          id: "del-success-1",
          eventDeliveryId: "evt-del-1",
          eventType: "booking.created",
          payloadJson: '{"ok":true}',
          requestUrl: "https://hooks.example.org/events",
          requestHeaders: "{}",
          httpStatusCode: 200,
          responseBody: '{"received":true}',
          errorMessage: null,
          status: "Delivered",
          nextRetryAt: null,
          maxAttempts: 5,
          attemptNumber: 1,
          latencyMs: 240,
          isSuccess: true,
          createdAt: "2026-12-31T09:59:00Z",
        }),
        new WebhookDeliveryLog({
          id: "del-fail-1",
          eventDeliveryId: "evt-del-2",
          eventType: "booking.updated",
          payloadJson: '{"ok":false}',
          requestUrl: "https://hooks.example.org/events",
          requestHeaders: "{}",
          httpStatusCode: 502,
          responseBody: "Bad Gateway",
          errorMessage: "Upstream 502",
          status: "Failed",
          nextRetryAt: null,
          maxAttempts: 5,
          attemptNumber: 5,
          latencyMs: 1200,
          isSuccess: false,
          createdAt: "2026-12-31T09:55:00Z",
        }),
      ],
      deliveryTotalCount: 2,
      deliveryPage: 1,
      setDeliveryPage: vi.fn(),
      deliveryPageSize: 10,
      deliveryFilter: "all",
      setDeliveryFilter: vi.fn(),
      isLoadingDeliveries: false,
      analytics: new WebhookAnalytics({
        successRate: 99.9,
        avgLatencyMs: 240,
        p95LatencyMs: 1320,
        totalEvents: 1000,
        deliveredEvents: 999,
        failedEvents: 1,
        deadLetteredCount: 1,
        retryingCount: 0,
        dailyStats: [
          { date: "2026-12-29", total: 300, delivered: 300, failed: 0, avgLatencyMs: 210 },
          { date: "2026-12-30", total: 350, delivered: 349, failed: 1, avgLatencyMs: 250 },
          { date: "2026-12-31", total: 350, delivered: 350, failed: 0, avgLatencyMs: 220 },
        ],
      }),
      isLoadingAnalytics: false,
      deadLetters: [],
      deadLetterTotalCount: 1,
      dlqPage: 1,
      setDlqPage: vi.fn(),
      dlqPageSize: 10,
      isLoadingDeadLetters: false,
      replayDeadLetter: vi.fn(),
      isReplaying: false,
      replayAllDeadLetters: mockReplayAll,
      isReplayingAll: false,
      toggle: vi.fn(),
      isToggling: false,
      update: vi.fn(),
      isUpdating: false,
      remove: vi.fn(),
      isDeleting: false,
    });
  });

  it("uses localized unavailable copy without exposing the server error", async () => {
    const error = Object.assign(new Error("entities.webhook not found"), { status: 404 });
    Object.assign(mockDetailVm, { error, detailDenied: true, webhook: null });
    renderWithClient(<WebhookDetailView webhookId="wh-unavailable" />);
    expect(await screen.findByText("webhooks.notFoundDesc")).toBeInTheDocument();
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
  });

  it("shows localized retry guidance on a server failure without exposing its message", async () => {
    const error = Object.assign(new Error("raw upstream failure"), { status: 500 });
    Object.assign(mockDetailVm, { error, detailDenied: false, webhook: null });
    renderWithClient(<WebhookDetailView webhookId="wh-unavailable" />);
    expect(
      await screen.findByText("webhooks.loadFailedDesc", {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText("webhooks.loadFailed")).toBeInTheDocument();
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
  });

  it("renders CN-VR-29 observability sections, p95 KPI, stacked chart, audit timeline, and hides GET secret", async () => {
    const { container } = renderWithClient(<WebhookDetailView webhookId="wh-1" />);

    // Secret custody: never leak canary or X-SCRIPE-Signature on GET
    expect(container.textContent).not.toContain(canarySecret);
    expect(container.textContent).not.toContain(canarySecret.slice(-4));
    expect(container.textContent).not.toMatch(/X-SCRIPE-Signature/i);
    expect(screen.getByText("X-Webhook-Signature")).toBeInTheDocument();
    expect(screen.getByText("webhooks.secretNotExposed")).toBeInTheDocument();

    // Persistent p95 KPI & Retry failed button
    expect(screen.getByText("webhooks.flagship.detail.p95DeliveryTime")).toBeInTheDocument();
    const retryBtn = screen.getByRole("button", {
      name: "webhooks.flagship.detail.retryFailedAction",
    });
    fireEvent.click(retryBtn);
    expect(mockReplayAll).toHaveBeenCalledTimes(1);

    // Stacked Delivery Metrics bar chart & timeframe toggle
    const stackedBar = screen.getByTestId("mock-stacked-bar");
    expect(stackedBar).toHaveAttribute("data-stacks", "failed:deliveries,delivered:deliveries");
    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.detail.timeframe7d" }));

    // Delivery Attempts, Recent Failures, Retry Policy, Operational Health SLA
    expect(screen.getByText("webhooks.flagship.detail.endpointOverviewTitle")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.detail.deliveryAttemptsTitle")).toBeInTheDocument();
    expect(
      screen.getByText("webhooks.flagship.detail.deliveryAttemptsSubtitle"),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("webhooks.flagship.commandCenter.recentDeliveriesSubtitle"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.detail.retryPolicyTitle")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.detail.operationalHealthTitle")).toBeInTheDocument();
    expect(screen.getAllByText("webhooks.status.active").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText("Upstream 502", { exact: false })).toBeInTheDocument();

    // Audit Timeline loaded through useWebhookAuditTimeline
    await waitFor(() => {
      expect(screen.getByText("Retry policy updated")).toBeInTheDocument();
    });
    expect(mockGetAuditTimeline).toHaveBeenCalledWith("wh-1", 20);
  });

  it("hides Retry failed button when endpoint is inactive", () => {
    mockDetailVm.webhook = buildWebhook({ isActive: false });
    renderWithClient(<WebhookDetailView webhookId="wh-1" />);
    expect(
      screen.queryByRole("button", { name: "webhooks.flagship.detail.retryFailedAction" }),
    ).not.toBeInTheDocument();
  });

  it("masks FLS-restricted policy, tags, subscribeAll, telemetry, p95, and health badge side-channels", () => {
    [
      "timeoutSeconds",
      "tags",
      "events",
      "subscribeAllEvents",
      "maxRetries",
      "retryBackoffStrategy",
      "initialRetryDelaySeconds",
      "maxRetryDelaySeconds",
      "deadLetterEnabled",
      "totalDeliveries",
      "successfulDeliveries",
      "failedDeliveries",
      "successRate",
      "p95LatencyMs",
    ].forEach((f) => detailRestrictedFields.add(f));
    mockDetailVm.webhook = buildWebhook({ subscribeAllEvents: true, tags: ["secret-tag"] });

    const { container } = renderWithClient(<WebhookDetailView webhookId="wh-1" />);
    expect(container.textContent).not.toContain("secret-tag");
    expect(container.textContent).not.toContain("99.9%");
    expect(container.textContent).not.toContain("1,000");
    expect(screen.queryByTestId("mock-stacked-bar")).not.toBeInTheDocument();
    expect(screen.queryByText("webhooks.flagship.edit.deliveryHealthy")).not.toBeInTheDocument();
    expect(
      screen.queryByText("webhooks.flagship.detail.subscribeAllActive"),
    ).not.toBeInTheDocument();
    expect(screen.getAllByText("webhooks.flagship.posture.restricted").length).toBeGreaterThan(5);
  });

  it("shows Degraded instead of Healthy when any measured SLA check fails", () => {
    mockDetailVm.webhook = buildWebhook({
      totalDeliveries: 1000,
      successfulDeliveries: 992,
      failedDeliveries: 8,
      successRate: 99.2,
    });
    renderWithClient(<WebhookDetailView webhookId="wh-1" />);
    expect(screen.getByText("webhooks.flagship.edit.deliveryDegraded")).toBeInTheDocument();
    expect(screen.queryByText("webhooks.flagship.edit.deliveryHealthy")).not.toBeInTheDocument();
  });

  it("omits subscribeAllEvents from WebhookVerificationKit prompt when subscribeAllEvents is FLS-restricted", async () => {
    detailRestrictedFields.add("subscribeAllEvents");
    mockDetailVm.activeTab = "security";
    mockDetailVm.webhook = buildWebhook({ subscribeAllEvents: true, events: [] });
    const { container } = renderWithClient(<WebhookDetailView webhookId="wh-1" />);
    const promptTab = screen.getByRole("tab", { name: "webhooks.flagship.verifyKit.tabs.prompt" });
    fireEvent.mouseDown(promptTab, { button: 0 });
    fireEvent.click(promptTab);
    await waitFor(() =>
      expect(container.textContent).toContain("You are helping me implement production-grade"),
    );
    expect(container.textContent).not.toContain("All authorized tenant events");
  });
});
