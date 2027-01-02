import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { WebhookEventType, WebhookSubscription } from "../../domain/entities/Webhook";

const { repo, routerPush, permFlag, restrictSet } = vi.hoisted(() => ({
  repo: {
    getById: vi.fn(),
    update: vi.fn(),
    rotateSecret: vi.fn(),
    getDeliveryLogs: vi.fn(),
    getAvailableEvents: vi.fn(),
    getAnalytics: vi.fn(),
    getDeadLetters: vi.fn(),
    getOwnerOptions: vi.fn(),
    toggle: vi.fn(),
    remove: vi.fn(),
    test: vi.fn(),
    replayDeadLetter: vi.fn(),
    replayAllDeadLetters: vi.fn(),
  },
  routerPush: vi.fn(),
  permFlag: { canUpdate: true },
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
  usePermission: () => permFlag.canUpdate,
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => (field: string) => restrictSet.has(field),
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: "scope-a", epoch: 1, isScopeReady: true }),
  isContextEpochStale: () => false,
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: { webhookRepository: repo },
}));

import { WebhookEditView } from "./WebhookEditView";

function makeSubscription(
  overrides: Partial<ConstructorParameters<typeof WebhookSubscription>[0]> = {},
) {
  return new WebhookSubscription({
    id: "wh-edit-1",
    scope: "tenant_only",
    tenantId: "tenant-a",
    tenantName: "Tenant A",
    url: "https://hooks.example.org/orders",
    name: "Orders Hook",
    description: "Order notifications",
    environment: "Staging",
    useCase: "system_integration",
    iconKey: "webhook",
    iconColor: "sky",
    ownerUserId: "enc-owner-1",
    ownerName: "Seif Moustafa",
    ownerEmail: "seif@example.com",
    ownerInitials: "SM",
    events: ["order.created"],
    isActive: true,
    secret: "••••••••",
    hasPreviousSecret: false,
    previousSecretExpiresAt: null,
    maxRetries: 3,
    consecutiveFailures: 0,
    maxConsecutiveFailures: 10,
    lastDeliveryAt: null,
    lastDeliveryStatus: null,
    totalDeliveries: 20,
    successfulDeliveries: 20,
    failedDeliveries: 0,
    successRate: 100,
    createdAt: "2026-12-01T00:00:00Z",
    modifiedAt: null,
    ...overrides,
  });
}

function renderWithClient(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("WebhookEditView (flagship dedicated edit screen)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    permFlag.canUpdate = true;
    restrictSet.clear();
    repo.getById.mockResolvedValue(makeSubscription());
    repo.getDeliveryLogs.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getAvailableEvents.mockResolvedValue([
      new WebhookEventType("order.created", "orders", "Order created"),
    ]);
    repo.getAnalytics.mockResolvedValue({
      successRate: 100,
      avgLatencyMs: 90,
      p95LatencyMs: 140,
      totalEvents: 20,
      deliveredEvents: 20,
      failedEvents: 0,
      deadLetteredCount: 0,
      retryingCount: 0,
      dailyStats: [],
    });
    repo.getDeadLetters.mockResolvedValue({ items: [], totalCount: 0 });
    repo.getOwnerOptions.mockResolvedValue([
      { userId: "enc-owner-1", displayName: "Seif Moustafa", initials: "SM" },
    ]);
    repo.update.mockResolvedValue(undefined);
  });

  it("uses localized unavailable copy without exposing the server error", async () => {
    const error = Object.assign(new Error("entities.webhook not found"), { status: 404 });
    repo.getById.mockRejectedValue(error);
    renderWithClient(<WebhookEditView webhookId="wh-unavailable" />);
    expect(await screen.findByText("webhooks.notFoundDesc")).toBeInTheDocument();
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
  });

  it("shows localized retry guidance on a server failure without exposing its message", async () => {
    const error = Object.assign(new Error("raw upstream failure"), { status: 500 });
    repo.getById.mockRejectedValue(error);
    renderWithClient(<WebhookEditView webhookId="wh-unavailable" />);
    expect(
      await screen.findByText("webhooks.loadFailedDesc", {}, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText("webhooks.loadFailed")).toBeInTheDocument();
    expect(screen.queryByText(error.message)).not.toBeInTheDocument();
  });

  it("renders secret-unavailable banner, immutable environment, real X-Webhook-Signature, and saves dirty patches", async () => {
    const { container } = renderWithClient(<WebhookEditView webhookId="wh-edit-1" />);

    await waitFor(() =>
      expect(screen.getByText("webhooks.flagship.edit.secretUnavailableTitle")).toBeInTheDocument(),
    );
    expect(container.textContent).not.toContain("X-SCRIPE-Signature");
    expect(screen.getByText("X-Webhook-Signature")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.environments.immutableNote")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "webhooks.copyUrl" })).toBeInTheDocument();

    const saveButton = screen.getByRole("button", { name: "webhooks.flagship.edit.saveChanges" });
    expect(saveButton).toBeDisabled();

    fireEvent.change(screen.getByLabelText("webhooks.flagship.wizard.nameLabel"), {
      target: { value: "Orders Hook v2" },
    });
    expect(saveButton).toBeEnabled();

    fireEvent.click(saveButton);
    await waitFor(() => expect(repo.update).toHaveBeenCalledTimes(1));
    expect(repo.update).toHaveBeenCalledWith("wh-edit-1", { name: "Orders Hook v2" });
  });

  it("hides URL, name, and owner controls when FLS-restricted while omitting redacted fields on save", async () => {
    restrictSet.add("url");
    restrictSet.add("name");
    restrictSet.add("ownerUserId");
    repo.getById.mockResolvedValueOnce(makeSubscription({ url: null as never, name: null }));

    renderWithClient(<WebhookEditView webhookId="wh-edit-1" />);
    await waitFor(() =>
      expect(screen.getByLabelText("webhooks.description_field")).toBeInTheDocument(),
    );

    expect(screen.queryByLabelText(/webhooks\.url/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("webhooks.flagship.wizard.nameLabel")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "webhooks.copyUrl" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("webhooks.flagship.owner.label")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("webhooks.description_field"), {
      target: { value: "Updated Description" },
    });
    const saveButton = screen.getByRole("button", { name: "webhooks.flagship.edit.saveChanges" });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() =>
      expect(repo.update).toHaveBeenCalledWith("wh-edit-1", {
        description: "Updated Description",
      }),
    );
  });

  it("fails closed when caller lacks webhooks.update", () => {
    permFlag.canUpdate = false;
    renderWithClient(<WebhookEditView webhookId="wh-edit-1" />);

    expect(screen.getByText("webhooks.flagship.edit.forbiddenTitle")).toBeInTheDocument();
    expect(repo.getById).not.toHaveBeenCalled();
    expect(repo.getDeliveryLogs).not.toHaveBeenCalled();
    expect(repo.getAvailableEvents).not.toHaveBeenCalled();
    expect(repo.getAnalytics).not.toHaveBeenCalled();
  });
});
