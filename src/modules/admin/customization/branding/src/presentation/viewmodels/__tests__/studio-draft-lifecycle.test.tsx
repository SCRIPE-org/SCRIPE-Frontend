import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useStudioViewModel } from "../useStudioViewModel";
import { BrandingMapper } from "../../../data/mappers/BrandingMapper";
import { BrandingModel } from "../../../data/models/BrandingModel";

const repository = vi.hoisted(() => ({
  getMyBranding: vi.fn(),
  discardDraft: vi.fn(),
  resetBranding: vi.fn(),
  getTenantBrandingById: vi.fn(),
  updateMySettings: vi.fn(),
  updateTenantSettingsById: vi.fn(),
  publishBranding: vi.fn(),
}));
vi.mock("@modules/customization/di", () => ({
  customizationContainer: { customizationRepository: repository },
}));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));
vi.mock("@core/crud/customFieldsExtension", () => ({
  useCustomFieldsFormFields: () => ({ fieldConfigs: [], isLoading: false, refetch: vi.fn() }),
}));
const dashboard = JSON.stringify({ density: "compact" });
function branding(companyName: string) {
  return {
    companyName,
    settingsVersion: 3,
    loginBrandingJson: JSON.stringify({ headline: "Welcome" }),
    draftBrandingJson: null,
    dashboardThemeJson: '{"density":"normal"}',
    draftDashboardThemeJson: dashboard,
  };
}
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(["studio-branding", "self"], branding("First"));
  return renderHook(
    (tenant: string | undefined) => useStudioViewModel({ targetTenantId: tenant }),
    {
      initialProps: undefined as string | undefined,
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
}
beforeEach(() => {
  repository.getMyBranding.mockResolvedValue({ toProps: () => branding("First") });
  repository.getTenantBrandingById.mockResolvedValue({ toProps: () => branding("Second") });
});
afterEach(() => vi.clearAllMocks());

it("keeps dashboard draft data alongside the live theme across model and entity mapping", () => {
  const raw = {
    logoUrl: null,
    faviconUrl: null,
    loginHeadline: null,
    loginSubtitle: null,
    primaryColor: null,
    secondaryColor: null,
    slotConfigJson: null,
    allowedLayoutsJson: null,
    allowAdminThemeOverride: false,
    allowedAdminSettingsJson: null,
    loginTextOverridesJson: null,
    customFeaturesJson: null,
    termsOfServiceUrl: null,
    privacyPolicyUrl: null,
    isSafeMode: false,
    mode: "system",
    ...branding("First"),
  };
  const model = BrandingModel.fromJson(raw);
  expect(BrandingMapper.toBrandingEntity(model).toProps()).toMatchObject(branding("First"));
  expect(model.toJson()).toEqual(raw);
  expect(BrandingMapper.toBrandingEntity(model).toProps().mode).toBe("system");
});
it("never restores a snapshot from a rejected preview", () => {
  const { result } = mount();
  act(() => result.current.previewTheme("{"));
  expect(result.current.isPreviewingTheme).toBe(false);
  act(() => result.current.updateDraft("headline", "مستجد"));
  act(() => result.current.previewTheme('{"headline":"Preview"}'));
  act(() => result.current.exitThemePreview());
  expect(result.current.draft.headline).toBe("مستجد");
});
it("keeps edits made during a publish dirty through the server refetch", async () => {
  let finish!: () => void;
  repository.publishBranding.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  const { result } = mount();
  act(() => result.current.updateDraft("headline", "Before"));
  act(() => result.current.publish());
  await waitFor(() => expect(repository.publishBranding).toHaveBeenCalledWith(3));
  act(() => result.current.updateDraft("headline", "بعد"));
  await act(async () => {
    finish();
  });
  await waitFor(() => expect(result.current.lastSavedAt).not.toBeNull());
  expect(result.current.isDirty).toBe(true);
  expect(result.current.draft.headline).toBe("بعد");
});
it("drops unsaved content and preview state before editing a different tenant", async () => {
  const { result, rerender } = mount();
  act(() => {
    result.current.updateDraft("companyName", "Private");
    result.current.discard();
    result.current.updateThemeCustomFieldValue("key", "private");
  });
  act(() => result.current.previewTheme('{"companyName":"Preview"}'));
  rerender("tenant-two");
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  act(() => result.current.exitThemePreview());
  expect(result.current.draft.companyName).toBe("Second");
  expect(result.current.isDirty).toBe(false);
  expect(result.current.showDiscardConfirm).toBe(false);
  expect(result.current.themeCustomFieldValues).toEqual({});
  act(() => result.current.saveDraft());
  await waitFor(() => expect(repository.updateTenantSettingsById).toHaveBeenCalledTimes(1));
  const [tenant, payload] = repository.updateTenantSettingsById.mock.calls[0];
  expect(tenant).toBe("tenant-two");
  expect(JSON.parse(payload.draftBrandingJson).companyName).toBe("Second");
  expect(payload.draftDashboardThemeJson).toBe(dashboard);
});

it("discards only the selected tenant's Studio drafts and never calls the current account reset", async () => {
  const { result, rerender } = mount();
  rerender("tenant-two");
  await waitFor(() => expect(result.current.draft.companyName).toBe("Second"));
  act(() => result.current.discard());
  act(() => result.current.confirmDiscard());
  await waitFor(() => expect(result.current.showDiscardConfirm).toBe(false));
  expect(repository.discardDraft).not.toHaveBeenCalled();
  expect(repository.updateTenantSettingsById).toHaveBeenCalledWith("tenant-two", {
    draftBrandingJson: "",
    draftDashboardThemeJson: "",
  });
  act(() => result.current.resetBranding("FactoryDefault"));
  await act(async () => {
    await Promise.resolve();
  });
  expect(repository.resetBranding).not.toHaveBeenCalled();
});
it("does not use a pending self refresh to replace a different tenant's draft", async () => {
  const { result, rerender } = mount();
  let finish!: (value: unknown) => void;
  repository.getMyBranding.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  let refresh!: Promise<boolean>;
  act(() => {
    refresh = result.current.refreshDraft();
  });
  await waitFor(() => expect(repository.getMyBranding).toHaveBeenCalled());
  rerender("tenant-two");
  await waitFor(() => expect(result.current.draft.companyName).toBe("Second"));
  await act(async () => {
    finish({ toProps: () => branding("Stale") });
    await refresh;
  });
  expect(result.current.draft.companyName).toBe("Second");
  expect(await refresh).toBe(false);
});
it("retains English and Arabic login, page and slot changes in the preview payloads", () => {
  const { result } = mount();
  const slot = "login.footer";
  const text = (content: string) => ({ type: "text" as const, props: { content } });
  act(() => {
    result.current.setPageOverride("login", "headline", "Welcome");
    result.current.setPageOverride("forgot-password", "headline", "استعادة الحساب");
    result.current.addBlock(slot, text("One"));
    result.current.addBlock(slot, text("Two"));
    result.current.moveBlock(slot, 1, "up");
    result.current.updateBlock(slot, 0, text("اثنان"));
  });
  const payload = JSON.parse(result.current.buildDraftJson());
  expect(payload.headline).toBe("Welcome");
  expect(payload.pages["forgot-password"].headline).toBe("استعادة الحساب");
  expect(JSON.parse(result.current.buildSlotConfigJson()).slots[slot]).toEqual([
    text("اثنان"),
    text("One"),
  ]);
  act(() => result.current.removeBlock(slot, 0));
  expect(JSON.parse(result.current.buildSlotConfigJson()).slots[slot]).toEqual([text("One")]);
  expect(repository.updateMySettings).not.toHaveBeenCalled();
});
it("retains account-scoped reset and discard when there is no drilldown", async () => {
  const { result } = mount();
  act(() => result.current.resetBranding("Published"));
  await waitFor(() => expect(repository.resetBranding).toHaveBeenCalledWith("Published"));
  act(() => result.current.confirmDiscard());
  await waitFor(() => expect(repository.discardDraft).toHaveBeenCalledTimes(1));
  expect(repository.updateTenantSettingsById).not.toHaveBeenCalled();
});
it("publishes the selected tenant snapshot without promoting the current account", async () => {
  const { result, rerender } = mount();
  rerender("tenant-two");
  await waitFor(() => expect(result.current.draft.companyName).toBe("Second"));
  act(() => result.current.updateDraft("headline", "مرحبًا"));
  act(() => result.current.publish());
  await waitFor(() => expect(repository.updateTenantSettingsById).toHaveBeenCalledTimes(1));
  const [tenant, payload] = repository.updateTenantSettingsById.mock.calls[0];
  expect(tenant).toBe("tenant-two");
  expect(JSON.parse(payload.loginBrandingJson).headline).toBe("مرحبًا");
  expect(payload.dashboardThemeJson).toBe(dashboard);
  expect(payload.draftDashboardThemeJson).toBe("");
  expect(repository.publishBranding).not.toHaveBeenCalled();
});
it("keeps a URL tenant identifier separate from the current account cache key", async () => {
  const { result, rerender } = mount();
  rerender("self");
  expect(result.current.draft.companyName).not.toBe("First");
  await waitFor(() => expect(result.current.draft.companyName).toBe("Second"));
  expect(repository.getTenantBrandingById).toHaveBeenCalledWith("self");
});
it("keeps a previous tenant's pending draft save from marking the next tenant saved", async () => {
  const { result, rerender } = mount();
  let finish!: () => void;
  repository.updateMySettings.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      finish = resolve;
    }),
  );
  act(() => result.current.saveDraft());
  await waitFor(() => expect(repository.updateMySettings).toHaveBeenCalledTimes(1));
  rerender("tenant-two");
  await waitFor(() => expect(result.current.draft.companyName).toBe("Second"));
  await act(async () => {
    finish();
  });
  expect(result.current.lastSavedAt).toBeNull();
  expect(result.current.draft.companyName).toBe("Second");
});
