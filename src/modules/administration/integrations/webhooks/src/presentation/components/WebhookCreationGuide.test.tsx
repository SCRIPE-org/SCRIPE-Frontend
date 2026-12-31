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

describe("WebhookCreationGuide (4-step guided wizard)", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockGetOwnerOptions
      .mockReset()
      .mockResolvedValue([{ userId: "enc-owner-1", displayName: "Seif Moustafa", initials: "SM" }]);
    mockGetAvailableEvents
      .mockReset()
      .mockResolvedValue([new WebhookEventType("user.created", "users", "New user added")]);
    registerCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
      saveValues: vi.fn().mockResolvedValue(undefined),
      getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
      Section: CustomFieldsSection,
    });
  });

  it("gates progression on valid HTTPS URL and selected events, then submits created record", async () => {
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

    // Zero fabricated mock labels from illustrative references
    expect(container.textContent).not.toMatch(
      /X-SCRIPE-Signature|Risk Score|api\.scripe\.org|@scripe\/sdk/i,
    );

    // Step 1: invalid URL keeps Continue disabled
    const nextButton = screen.getByRole("button", { name: "webhooks.wizard.next" });
    expect(nextButton).toBeDisabled();

    const urlInput = screen.getByLabelText(/webhooks\.url/);
    fireEvent.change(urlInput, { target: { value: "http://localhost:3000/hook" } });
    expect(nextButton).toBeDisabled();

    fireEvent.change(urlInput, { target: { value: "https://hooks.example.org/orders" } });
    expect(nextButton).toBeEnabled();
    fireEvent.click(nextButton);

    // Step 2: requires selecting at least one event
    const step2Next = screen.getByRole("button", { name: "webhooks.wizard.next" });
    expect(step2Next).toBeDisabled();

    const categoryTrigger = await screen.findByRole("button", { name: /users/i });
    fireEvent.click(categoryTrigger);
    const eventKey = await screen.findByText("user.created");
    fireEvent.click(eventKey);
    expect(step2Next).toBeEnabled();
    fireEvent.click(step2Next);

    // Step 3: shows verified read-only platform delivery policy + real signature header
    expect(screen.getByText("webhooks.retryScheduleValue")).toBeInTheDocument();
    expect(screen.getByText("webhooks.deliveryTimeoutValue")).toBeInTheDocument();
    expect(screen.getByText("webhooks.maxPayloadSizeValue")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Signature")).toBeInTheDocument();
    expect(screen.getByText("X-Webhook-Timestamp")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "webhooks.wizard.next" }));

    // Step 4: review & create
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
      }),
    );
  });
});
