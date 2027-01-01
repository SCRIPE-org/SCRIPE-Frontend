/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { registerCustomFieldsExtension } from "@core/crud/customFieldsExtension";
import { WebhookEventType, WebhookSubscription } from "../../domain/entities/Webhook";

const { mockCreate, mockGetAvailableEvents, mockGetOwnerOptions } = vi.hoisted(() => ({
  mockCreate: vi.fn(),
  mockGetAvailableEvents: vi.fn(),
  mockGetOwnerOptions: vi.fn(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, direction: "ltr", language: "en" }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: () => ({ user: { tenantId: "tenant-1" } }),
}));

vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({ tenantScope: "tenant-1", epoch: 1, isScopeReady: true }),
  isContextEpochStale: () => false,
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

vi.mock("@core/ui/chart", () => ({
  ScripeRadialGauge: ({ value, ariaLabel }: { value: number | null; ariaLabel?: string }) => (
    <div data-testid="mock-radial-gauge" aria-label={ariaLabel}>
      {value ?? "—"}
    </div>
  ),
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    webhookRepository: {
      create: mockCreate,
      update: vi.fn(),
      getAvailableEvents: mockGetAvailableEvents,
      getOwnerOptions: mockGetOwnerOptions,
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

import { CustomFieldsSection } from "@modules/custom-fields/custom-field";
import { WebhookCreationGuide } from "./WebhookCreationGuide";

function renderWithQueryClient(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe("WebhookCreationGuide (5-step CN-VR-27 wizard)", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockGetOwnerOptions
      .mockReset()
      .mockResolvedValue([{ userId: "enc-owner-1", displayName: "Seif Moustafa", initials: "SM" }]);
    mockGetAvailableEvents
      .mockReset()
      .mockResolvedValue([
        new WebhookEventType(
          "user.created",
          "users",
          "New user added",
          JSON.stringify({ id: "evt_sample_1", type: "user.created" }, null, 2),
        ),
        new WebhookEventType("order.paid", "billing", "Order paid"),
      ]);
    registerCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
      Section: CustomFieldsSection,
    });
  });

  it("walks all 5 steps (Endpoint -> Events -> Delivery -> Security -> Review) and submits W6 fields", async () => {
    const created = new WebhookSubscription({
      id: "wh-created-1",
      scope: "tenant_only",
      tenantId: "tenant-1",
      tenantName: "Acme",
      url: "https://hooks.example.org/orders",
      description: "Order hook",
      events: ["user.created"],
      isActive: true,
      secret: "s".repeat(64),
      hasPreviousSecret: false,
      previousSecretExpiresAt: null,
      maxRetries: 5,
      consecutiveFailures: 0,
      maxConsecutiveFailures: 10,
      lastDeliveryAt: null,
      lastDeliveryStatus: null,
      totalDeliveries: 0,
      successfulDeliveries: 0,
      failedDeliveries: 0,
      successRate: 0,
      createdAt: "2026-12-31T10:00:00Z",
      modifiedAt: null,
    });
    mockCreate.mockResolvedValue(created);
    const onSuccess = vi.fn();

    const { container } = renderWithQueryClient(
      <WebhookCreationGuide onCancel={vi.fn()} onSuccess={onSuccess} />,
    );

    // Strictly zero fabricated mock headers or external hosts
    expect(container.textContent).not.toMatch(/X-SCRIPE-Signature|api\.scripe\.org|@scripe\/sdk/i);

    // Right rail live preview & circular Security Score gauge mounted
    expect(screen.getByText("webhooks.flagship.wizard.livePreviewTitle")).toBeInTheDocument();
    expect(screen.getByTestId("mock-radial-gauge")).toBeInTheDocument();

    // Step 1: invalid URL keeps Continue disabled and unvisited Delivery/Security/Review stay pending
    const checklist = screen.getByRole("list", {
      name: "webhooks.flagship.wizard.checklistTitle",
    });
    expect(checklist.textContent).not.toContain("webhooks.wizard.readyChoice");
    const nextButton = screen.getByRole("button", { name: "webhooks.wizard.next" });
    expect(nextButton).toBeDisabled();

    const urlInput = screen.getByLabelText(/webhooks\.url/);
    fireEvent.change(urlInput, { target: { value: "http://localhost:3000/hook" } });
    expect(nextButton).toBeDisabled();

    fireEvent.change(urlInput, { target: { value: "https://hooks.example.org/orders" } });
    expect(nextButton).toBeEnabled();
    expect(checklist.textContent?.match(/webhooks\.wizard\.readyChoice/g)?.length ?? 0).toBe(1);
    fireEvent.click(nextButton);

    // Step 2: All vs Selected mode + 4-col checklist grid
    expect(screen.getByText("webhooks.flagship.wizard.allEventsMode")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.wizard.selectedEventsMode")).toBeInTheDocument();
    const step2Next = screen.getByRole("button", { name: "webhooks.wizard.next" });
    expect(step2Next).toBeDisabled();

    const userEventKey = await screen.findByText("user.created");
    fireEvent.click(userEventKey);
    expect(step2Next).toBeEnabled();
    fireEvent.click(step2Next);

    // Step 3: Retry Strategy + 4-stat strip + Timeout + DLQ + Sample Payload JSON (real samplePayloadJson)
    expect(screen.getByText("webhooks.flagship.wizard.retryStrategyTitle")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.wizard.timeoutTitle")).toBeInTheDocument();
    expect(screen.getByText("webhooks.flagship.wizard.dlqCardTitle")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Signature")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Timestamp")).toBeInTheDocument();
    expect(screen.getByText(/"evt_sample_1"/)).toBeInTheDocument();

    const maxRetriesInput = screen.getByLabelText("webhooks.maxRetries");
    const initialDelayInput = screen.getByLabelText("webhooks.flagship.retry.initialDelayLabel");
    fireEvent.change(maxRetriesInput, { target: { value: "" } });
    fireEvent.change(initialDelayInput, { target: { value: "" } });
    expect(container.textContent).not.toContain("NaN");
    expect(screen.getByRole("button", { name: "webhooks.wizard.next" })).toBeDisabled();
    fireEvent.change(maxRetriesInput, { target: { value: "3" } });
    fireEvent.change(initialDelayInput, { target: { value: "10" } });

    const timeoutInput = screen.getByLabelText("webhooks.flagship.retry.timeoutLabel");
    fireEvent.change(timeoutInput, { target: { value: "" } });
    expect(timeoutInput).toHaveValue(null);
    expect(screen.getByText("webhooks.flagship.retry.timeoutInvalid")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "webhooks.wizard.next" })).toBeDisabled();
    fireEvent.change(timeoutInput, { target: { value: "20" } });
    fireEvent.click(screen.getByRole("switch", { name: /dlqCardTitle/i }));
    fireEvent.click(screen.getByRole("button", { name: "webhooks.wizard.next" }));

    // Step 4: Security & Metadata — reject invalid tag, accept valid tag, enable alerting
    expect(screen.getByText("webhooks.flagship.wizard.signatureSummaryTitle")).toBeInTheDocument();
    const tagInput = screen.getByLabelText("webhooks.flagship.tags.label");
    fireEvent.change(tagInput, { target: { value: "INVALID TAG!" } });
    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.tags.addAction" }));
    expect(screen.getByText("webhooks.flagship.tags.invalidError")).toBeInTheDocument();

    fireEvent.change(tagInput, { target: { value: "Billing-Prod" } });
    fireEvent.click(screen.getByRole("button", { name: "webhooks.flagship.tags.addAction" }));
    expect(screen.getByText("billing-prod")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("switch", { name: /webhooks\.flagship\.alerting\.enableLabel/i }),
    );
    fireEvent.change(screen.getByLabelText("webhooks.flagship.alerting.failureRateLabel"), {
      target: { value: "10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "webhooks.wizard.next" }));

    // Step 5: Review & Create
    expect(screen.getByText("webhooks.wizard.secretNoteTitle")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "webhooks.create" }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(created));
    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "https://hooks.example.org/orders",
        environment: "Production",
        useCase: "system_integration",
        events: ["user.created"],
        timeoutSeconds: 20,
        deadLetterEnabled: false,
        subscribeAllEvents: false,
        tags: ["billing-prod"],
        alertingEnabled: true,
        alertFailureRatePercent: 10,
      }),
    );
  });
});
