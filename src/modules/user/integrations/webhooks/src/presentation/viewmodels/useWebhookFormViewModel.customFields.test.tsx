/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  registerCustomFieldsExtension,
  type CustomFieldsExtensionApi,
} from "@core/crud/customFieldsExtension";
import { advanceContextCacheEpoch } from "@core/cache/context-epoch-fence";
import { WebhookSubscription } from "../../domain/entities/Webhook";

const { mockCreate, mockUpdate, mockGetAvailableEvents, mockSuccessToast, mockErrorToast } =
  vi.hoisted(() => ({
    mockCreate: vi.fn(),
    mockUpdate: vi.fn(),
    mockGetAvailableEvents: vi.fn(),
    mockSuccessToast: vi.fn(),
    mockErrorToast: vi.fn(),
  }));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: mockSuccessToast, error: mockErrorToast }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: () => ({ user: { tenantId: "test-tenant" } }),
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    webhookRepository: {
      create: mockCreate,
      update: mockUpdate,
      getAvailableEvents: mockGetAvailableEvents,
    },
  },
}));

import { useWebhookFormViewModel, WEBHOOK_ENTITY_TYPE_KEY } from "./useWebhookFormViewModel";
import { webhookKeys } from "./useWebhooksViewModel";

function withCachedWebhook(webhook: WebhookSubscription) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const listKey = webhookKeys.list({});
  const detailKey = webhookKeys.detail(webhook.id);
  client.setQueryData(listKey, [webhook]);
  client.setQueryData(detailKey, webhook);
  return {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
    invalidated: () => [listKey, detailKey].map((key) => client.getQueryState(key)?.isInvalidated),
  };
}

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function registerFakeCustomFieldsExtension(
  overrides: Partial<CustomFieldsExtensionApi> = {},
): CustomFieldsExtensionApi {
  const fake: CustomFieldsExtensionApi = {
    getFormFields: vi.fn().mockResolvedValue([]),
    saveValues: vi.fn().mockResolvedValue(undefined),
    getBulkColumnValues: vi.fn().mockResolvedValue({ columns: [], valuesByOwnerId: {} }),
    InlineAddTrigger: () => null,
    ...overrides,
  };
  registerCustomFieldsExtension(fake);
  return fake;
}

const PRIORITY_FIELD = {
  name: "__cf__priority",
  label: "Priority",
  type: "text" as const,
  section: "Custom Fields",
};

const SEVERITY_FIELD = {
  name: "__cf__severity",
  label: "Severity",
  type: "select" as const,
  section: "Custom Fields",
  options: [
    { value: "Low", label: "Low" },
    { value: "Medium", label: "Medium" },
    { value: "High", label: "High" },
  ],
};

function makeWebhook(overrides: Record<string, unknown> = {}) {
  return new WebhookSubscription({
    id: "existing-webhook-id",
    scope: "tenant_only",
    tenantId: "test-tenant",
    tenantName: "Test Tenant",
    url: "https://example.com/hook",
    description: null,
    events: ["customer_account.created"],
    isActive: true,
    secret: "secret",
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
    createdAt: new Date().toISOString(),
    modifiedAt: null,
    ...overrides,
  } as any);
}

describe("useWebhookFormViewModel + custom fields", () => {
  beforeEach(() => {
    mockCreate.mockReset();
    mockUpdate.mockReset();
    mockGetAvailableEvents.mockReset().mockResolvedValue([]);
    mockSuccessToast.mockClear();
    mockErrorToast.mockClear();
  });

  it.each(["unmount", "epoch"] as const)(
    "stops deferred writes and callbacks after %s",
    async (change) => {
      const extension = registerFakeCustomFieldsExtension({
        getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
      });
      const onSuccess = vi.fn();
      const webhook = makeWebhook();
      let finish!: () => void;
      const pending = new Promise<void>((resolve) => {
        finish = resolve;
      });
      const cache = withCachedWebhook(webhook);
      mockUpdate.mockReturnValueOnce(pending);
      const { result, unmount } = renderHook(
        () => useWebhookFormViewModel({ mode: "edit", webhook, onSuccess }),
        { wrapper: cache.wrapper },
      );
      await waitFor(() => expect(result.current.customFieldConfigs).toHaveLength(1));
      act(() => result.current.updateCustomFieldValue(PRIORITY_FIELD.name, "high"));
      let submission!: Promise<void>;
      act(() => {
        submission = result.current.handleSubmit();
      });
      await waitFor(() => expect(mockUpdate).toHaveBeenCalledOnce());
      if (change === "unmount") unmount();
      else
        act(() => {
          advanceContextCacheEpoch();
        });
      await act(async () => {
        finish();
        await submission;
      });
      expect(cache.invalidated()).toEqual([change === "unmount", change === "unmount"]);
      expect(mockErrorToast).not.toHaveBeenCalled();
      expect(extension.saveValues).not.toHaveBeenCalled();
      expect(mockSuccessToast).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
    },
  );

  it("retries custom fields without replaying a committed selection after refetch", async () => {
    const initial = makeWebhook({ events: ["user_subscription.created"] });
    const updated = makeWebhook({ events: ["customer_account_subscription.created"] });
    const cache = withCachedWebhook(initial);
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
      saveValues: vi.fn().mockRejectedValueOnce(new Error("failed")).mockResolvedValue(undefined),
    });
    mockUpdate.mockResolvedValue(undefined);
    const { result, rerender } = renderHook(
      (webhook) => useWebhookFormViewModel({ mode: "edit", webhook }),
      { wrapper: cache.wrapper, initialProps: initial },
    );
    await waitFor(() => expect(result.current.customFieldConfigs).toHaveLength(1));
    act(() => {
      result.current.setSelectedEvents(updated.events);
      result.current.updateCustomFieldValue(PRIORITY_FIELD.name, "high");
    });
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledWith(
      initial.id,
      expect.objectContaining({ events: updated.events }),
    );
    expect(mockErrorToast).toHaveBeenCalledWith({ title: "webhooks.customFieldsSaveError" });
    expect(mockSuccessToast).not.toHaveBeenCalled();
    rerender(updated);
    expect(result.current.eventsError).toBeUndefined();
    expect(result.current.isValid).toBe(true);
    expect(cache.invalidated()).toEqual([true, true]);
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenNthCalledWith(
      2,
      initial.id,
      expect.objectContaining({ events: undefined }),
    );
    expect(extension.saveValues).toHaveBeenCalledTimes(2);
    expect(mockSuccessToast).toHaveBeenCalledOnce();
    rerender(makeWebhook({ events: ["another.event"] }));
    act(() => result.current.toggleEvent("draft.event"));
    expect(result.current.eventsError).toBe("webhooks.eventsChanged");
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it("retains the original baseline and cache after a rejected selector update", async () => {
    const initial = makeWebhook();
    const cache = withCachedWebhook(initial);
    registerFakeCustomFieldsExtension();
    mockUpdate.mockRejectedValueOnce(new Error("failed"));
    const { result, rerender } = renderHook(
      (webhook) => useWebhookFormViewModel({ mode: "edit", webhook }),
      { wrapper: cache.wrapper, initialProps: initial },
    );
    act(() => result.current.toggleEvent("draft.event"));
    await act(async () => result.current.handleSubmit());
    expect(cache.invalidated()).toEqual([false, false]);
    rerender(makeWebhook({ events: ["external.event"] }));
    expect(result.current.eventsError).toBe("webhooks.eventsChanged");
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledOnce();
  });

  it("keeps saved IDs visible after the event catalog fails", async () => {
    registerFakeCustomFieldsExtension();
    mockGetAvailableEvents.mockRejectedValueOnce(new Error("Unavailable"));
    const webhook = makeWebhook({ events: ["previous.event"] });
    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isLoadingEvents).toBe(false));
    expect(result.current.retainedEvents).toEqual(webhook.events);
    act(() => result.current.selectAll());
    expect(result.current.selectedEvents).toEqual(webhook.events);
  });

  it("hydrates an existing subscription and preserves a draft on an equivalent refresh", () => {
    registerFakeCustomFieldsExtension();
    const initial = makeWebhook({ description: "original", events: ["user_subscription.created"] });
    const { result, rerender } = renderHook(
      (webhook) => useWebhookFormViewModel({ mode: "edit", webhook }),
      { wrapper, initialProps: initial },
    );
    expect(result.current.url).toBe(initial.url);
    expect(result.current.selectedEvents).toEqual(initial.events);
    act(() => result.current.setDescription("draft"));
    rerender(makeWebhook({ description: "original", events: [...initial.events] }));
    expect(result.current.description).toBe("draft");
    rerender(makeWebhook({ tenantId: "other", description: "another tenant" }));
    expect(result.current.description).toBe("another tenant");
    rerender(makeWebhook({ id: "other", description: "different subscription" }));
    expect(result.current.description).toBe("different subscription");
  });

  it("keeps historical selectors on bulk edits and sends exactly the intended events", async () => {
    registerFakeCustomFieldsExtension();
    const archived = "user_subscription.created";
    const current = "customer_account_subscription.created";
    const webhook = makeWebhook({ events: [archived] });
    mockGetAvailableEvents.mockResolvedValue([{ key: current, category: "subscriptions" }]);
    mockUpdate.mockResolvedValue(undefined);
    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.availableEvents).toHaveLength(1));
    act(() => result.current.selectAll());
    expect(result.current.selectedEvents).toEqual([archived, current]);
    act(() => result.current.selectAll());
    expect(result.current.selectedEvents).toEqual([archived]);
    act(() => result.current.selectAllInCategory("subscriptions"));
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledWith(
      webhook.id,
      expect.objectContaining({ events: [archived, current] }),
    );
    expect(webhook.events).toEqual([archived]);
  });

  it("never clears stored selectors while the available catalog is empty", async () => {
    registerFakeCustomFieldsExtension();
    const webhook = makeWebhook({ events: ["*", "unavailable.event"] });
    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isLoadingEvents).toBe(false));
    act(() => result.current.selectAll());
    expect(result.current.selectedEvents).toEqual(webhook.events);
  });

  it("omits unedited events on a metadata save and blocks conflicting selection changes", async () => {
    registerFakeCustomFieldsExtension();
    const initial = makeWebhook({ events: ["previous.event"] });
    const { result, rerender } = renderHook(
      (webhook) => useWebhookFormViewModel({ mode: "edit", webhook }),
      { wrapper, initialProps: initial },
    );
    act(() => result.current.setDescription("draft"));
    rerender(makeWebhook({ events: ["server.event"] }));
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledWith(
      initial.id,
      expect.objectContaining({ description: "draft", events: undefined }),
    );
    act(() => result.current.toggleEvent("another.event"));
    expect(result.current.isValid).toBe(false);
    expect(result.current.eventsError).toBe("webhooks.eventsChanged");
    await act(async () => result.current.handleSubmit());
    expect(mockUpdate).toHaveBeenCalledTimes(1);
  });

  it("keeps unavailable keys visible after an explicit removal so the draft can be restored", async () => {
    registerFakeCustomFieldsExtension();
    const webhook = makeWebhook({ events: ["previous.event"] });
    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.retainedEvents).toEqual(webhook.events));
    act(() => result.current.toggleEvent("previous.event"));
    expect(result.current.selectedEvents).toEqual([]);
    expect(result.current.retainedEvents).toEqual(webhook.events);
    act(() => result.current.toggleEvent("previous.event"));
    expect(result.current.selectedEvents).toEqual(webhook.events);
  });

  it("fetches custom field definitions with no ownerId in create mode", async () => {
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create" }), { wrapper });

    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));
    expect(extension.getFormFields).toHaveBeenCalledWith(WEBHOOK_ENTITY_TYPE_KEY, undefined);
  });

  it("fetches custom field definitions keyed by the webhook id in edit mode", async () => {
    const webhook = makeWebhook();
    const extension = registerFakeCustomFieldsExtension();

    renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), { wrapper });

    await waitFor(() =>
      expect(extension.getFormFields).toHaveBeenCalledWith(
        WEBHOOK_ENTITY_TYPE_KEY,
        "existing-webhook-id",
      ),
    );
  });

  it("saves custom field values after a successful create, keyed by the new webhook id, and only then toasts success", async () => {
    mockCreate.mockResolvedValue(makeWebhook({ id: "new-webhook-id" }));
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create" }), { wrapper });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.setUrl("https://example.com/hook");
      result.current.setSelectedEvents(["customer_account.created"]);
      result.current.updateCustomFieldValue("__cf__priority", "High");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockCreate).toHaveBeenCalled();
    expect(extension.saveValues).toHaveBeenCalledWith(WEBHOOK_ENTITY_TYPE_KEY, "new-webhook-id", {
      priority: "High",
    });
    expect(mockSuccessToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "webhooks.created" }),
    );
  });

  it("saves custom field values after a successful update, keyed by the webhook id", async () => {
    const webhook = makeWebhook();
    mockUpdate.mockResolvedValue(undefined);
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
    });

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "edit", webhook }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.updateCustomFieldValue("__cf__priority", "High");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockUpdate).toHaveBeenCalledWith("existing-webhook-id", expect.any(Object));
    expect(extension.saveValues).toHaveBeenCalledWith(
      WEBHOOK_ENTITY_TYPE_KEY,
      "existing-webhook-id",
      { priority: "High" },
    );
    expect(mockSuccessToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "webhooks.updated" }),
    );
  });

  it("does not toast success and surfaces a distinct error when saving custom field values fails after create succeeds", async () => {
    mockCreate.mockResolvedValue(makeWebhook({ id: "new-webhook-id" }));
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([PRIORITY_FIELD]),
      saveValues: vi.fn().mockRejectedValue(new Error("boom")),
    });
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create", onSuccess }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([PRIORITY_FIELD]));

    act(() => {
      result.current.setUrl("https://example.com/hook");
      result.current.setSelectedEvents(["customer_account.created"]);
      result.current.updateCustomFieldValue("__cf__priority", "High");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(mockCreate).toHaveBeenCalled();
    expect(extension.saveValues).toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
    expect(mockErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "webhooks.customFieldsSaveError" }),
    );
  });

  // Final whole-branch review, I3 fix: D5's client-side Select validation
  // (validateSelectCustomFieldValue, wired in via
  // assertSelectCustomFieldValuesValid) must actually run from a real save
  // flow and block the API call -- not just exist as an unwired, fully
  // tested pure function. A differently-cased value against a real
  // configured option ("medium" vs "Medium") is exactly the backend's own
  // ordinal/case-sensitive rejection case (SelectValueTypeHandler.Validate),
  // reproduced here client-side, before any round trip.
  it("rejects a differently-cased Select value and blocks the save before ever calling saveValues (D5)", async () => {
    mockCreate.mockResolvedValue(makeWebhook({ id: "new-webhook-id" }));
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([SEVERITY_FIELD]),
    });
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create", onSuccess }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.customFieldConfigs).toEqual([SEVERITY_FIELD]));

    act(() => {
      result.current.setUrl("https://example.com/hook");
      result.current.setSelectedEvents(["customer_account.created"]);
      // Lower-cased against the real configured "Medium" -- same
      // ordinal-mismatch case D5's own test file pins
      // (renderCustomFieldControl.test.tsx's "rejects a differently-cased
      // value" case), reached here through a save flow instead of calling
      // the validator directly.
      result.current.updateCustomFieldValue("__cf__severity", "medium");
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    // The webhook entity itself still gets created (a separate mutation,
    // same shape as any other custom-field save failure) -- but the
    // custom-field value never reaches the API at all.
    expect(mockCreate).toHaveBeenCalled();
    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(mockSuccessToast).not.toHaveBeenCalled();
    // The identity-mocked `t` above returns the raw key -- proves the
    // SPECIFIC D5 message reached the toast, not the generic
    // "customFieldsSaveError" fallback every other save failure gets.
    expect(mockErrorToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "customField.values.selectInvalidOption" }),
    );
  });

  it("does not call saveValues and still succeeds when there are no custom field definitions", async () => {
    mockCreate.mockResolvedValue(makeWebhook({ id: "new-webhook-id" }));
    const extension = registerFakeCustomFieldsExtension({
      getFormFields: vi.fn().mockResolvedValue([]),
    });
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useWebhookFormViewModel({ mode: "create", onSuccess }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.customFieldsLoading).toBe(false));

    act(() => {
      result.current.setUrl("https://example.com/hook");
      result.current.setSelectedEvents(["customer_account.created"]);
    });

    await act(async () => {
      await result.current.handleSubmit();
    });

    expect(extension.saveValues).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});
