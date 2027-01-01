import "@testing-library/jest-dom/vitest";
import { onlineManager, QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, fireEvent, renderHook, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { Button } from "@core/ui/button";
import { encodeCustomFieldName } from "@core/crud/customFieldsExtension";
import * as registry from "@core/crud/customFieldsExtensionRegistry";
import { en as core } from "@core/locales/en";
import { ar as coreAr } from "@core/locales/ar";
import { interpolateI18nParams, resolveI18nEntry } from "@core/providers/utils/i18n-plural";
import { I18nProvider, useI18n } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import { maxApiKeyDays } from "../viewmodels/apiKeyExpiry";
import { ApiKeysView } from "../views/ApiKeysView";
import type { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";

const { catalog, create, restrictions, toast, scope } = vi.hoisted(() => ({
  catalog: vi.fn(),
  create: vi.fn(),
  restrictions: new Map<string, string[]>(),
  toast: vi.fn(),
  scope: { tenantScope: "one", tenantSegment: "t1", epoch: 1, isScopeReady: true },
}));

// Replace the virtualized table only. Open the actual creation flow via its CRUD contract.
vi.mock("@core/crud", () => ({
  GenericCrudView: ({ viewModel }: { viewModel: ReturnType<typeof useApiKeysViewModel>["vm"] }) => (
    <Button onClick={() => viewModel.setIsCreateModalOpen(true)}>Open guide</Button>
  ),
}));
vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ inputStyle: "default" }),
}));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: vi.fn() }));
vi.mock("@core/routing/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useRestrictedFields: (resource: string) => restrictions.get(resource) ?? [],
  useIsFieldRestricted: (resource: string) => (field: string) =>
    restrictions.get(resource)?.includes(field) ?? false,
}));
vi.mock("@core/store/useAppStore", () => ({ useAppStore: () => true }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: toast, error: toast, operationSuccess: toast }),
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: () => true, hasAnyPermission: () => true }),
}));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: () => true }));
vi.mock("@core/hooks/use-permission-catalog", () => ({
  usePermissionCatalog: () =>
    useQuery({ queryKey: ["catalog"], queryFn: catalog, staleTime: Infinity }),
}));
vi.mock("@core/crud/hooks/useGenericQuery", () => ({ useGenericQuery: () => ({}) }));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  useEffectiveQueryScope: () => ({
    ...scope,
    isReady: true,
    scopeKey: scope.tenantScope,
    scope: { actorId: "viewer", tenantScope: scope.tenantScope },
  }),
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
  UNRESOLVED_SCOPE_SEGMENT: "unresolved",
}));
vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyRepository: { create, getOwnerOptions: vi.fn().mockResolvedValue([]) },
  },
}));

const dictionary = { ...core, ...en };
function translate(key: string, params?: Record<string, string | number>) {
  return interpolateI18nParams(resolveI18nEntry(dictionary, key, "en", params) ?? key, params);
}
const name = "Synthetic report credential";
const secret = "synthetic-guide-secret";
const button = (label: string) => screen.getByRole("button", { name: label });
const click = (label: string) => fireEvent.click(button(label));
const keyName = () => screen.getByRole("textbox", { name: /key name/i });
function openGuide() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(useI18n, {
    wrapper: ({ children }) => (
      <I18nProvider isolatedPreview locales={[{ en, ar }]}>
        {children}
        <QueryClientProvider client={client}>
          <ApiKeysView />
        </QueryClientProvider>
      </I18nProvider>
    ),
  });
  click("Open guide");
  return { client, result };
}

function enterName() {
  fireEvent.change(keyName(), { target: { value: name } });
  click("Continue");
}
async function reachSecurity() {
  enterName();
  fireEvent.click(await screen.findByRole("checkbox", { name: /Read reports/i }));
  click("Continue");
}

async function reachReview() {
  await reachSecurity();
  fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days30 }));
  click("Continue");
  return screen.findByRole("button", { name: "Generate API Key" });
}

describe("API key creation guide", () => {
  beforeEach(() => {
    const { lang, dir } = document.documentElement;
    const { className } = document.body;
    vi.clearAllMocks();
    create.mockReset();
    catalog.mockReset();
    restrictions.clear();
    catalog.mockResolvedValue([{ id: "1", code: "reports.read", nameEn: "Read reports" }]);
    return () => {
      document.documentElement.lang = lang;
      document.documentElement.dir = dir;
      document.body.className = className;
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("localizes the creation breadcrumb and restores list navigation on cancel", () => {
    const { result } = openGuide();
    expect(useNavigationStore.getState().breadcrumbOverride).toBe(en.apikeys.guide.title);
    act(() => result.current.setLanguage("ar"));
    expect(useNavigationStore.getState().breadcrumbOverride).toBe(ar.apikeys.guide.title);
    click(coreAr.common.cancel);
    expect(useNavigationStore.getState().breadcrumbOverride).toBeNull();
    expect(create).not.toHaveBeenCalled();
  });

  it("localizes shared and native field errors without echoing custom validity text", async () => {
    const { result } = openGuide();
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: /key name/i });
    fireEvent.change(input, { target: { value: name } });
    input.setCustomValidity(secret);
    click("Continue");
    expect(screen.getByText(core.validation.patternMismatch)).toBeVisible();
    act(() => result.current.setLanguage("ar"));
    expect(screen.getByText(coreAr.validation.patternMismatch)).toBeVisible();
    expect(document.body).not.toHaveTextContent(secret);
    act(() => result.current.setLanguage("en"));
    input.setCustomValidity("");
    await reachSecurity();
    click("Continue");
    expect(screen.getByText(core.validation.required)).toBeVisible();
    act(() => result.current.setLanguage("ar"));
    expect(screen.getByText(coreAr.validation.required)).toBeVisible();
    expect(create).not.toHaveBeenCalled();
  });

  it("translates active validation errors when switching languages without losing input", async () => {
    const { result } = openGuide();
    await reachSecurity();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.custom }));
    const days = screen.getByRole("textbox", { name: en.apikeys.customDays });
    fireEvent.change(days, { target: { value: "0" } });
    fireEvent.click(screen.getByRole("switch", { name: en.apikeys.guide.networkAccess }));
    click("Continue");
    const max = maxApiKeyDays();
    const english = interpolateI18nParams(en.apikeys.guide.invalidDays, { max });
    const arabic = interpolateI18nParams(ar.apikeys.guide.invalidDays, { max });
    expect(screen.getByText(english)).toBeVisible();
    expect(screen.getByText(en.apikeys.guide.addressNeeded)).toBeVisible();
    act(() => result.current.setLanguage("ar"));
    expect(screen.queryByText(english)).not.toBeInTheDocument();
    expect(screen.getByText(arabic)).toBeVisible();
    expect(screen.getByText(ar.apikeys.guide.addressNeeded)).toBeVisible();
    expect(screen.getByRole("textbox", { name: ar.apikeys.customDays })).toHaveValue("0");
    act(() => result.current.setLanguage("en"));
    expect(screen.getByText(english)).toBeVisible();
    expect(screen.queryByText(arabic)).not.toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it.each([422, 503])(
    "uses the current language when a pending request returns %s",
    async (status) => {
      const response = Promise.withResolvers<never>();
      create.mockReturnValueOnce(response.promise);
      const { result } = openGuide();
      fireEvent.click(await reachReview());
      await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
      act(() => result.current.setLanguage("ar"));
      await act(async () => response.reject({ status, message: secret }));
      expect(toast).toHaveBeenCalledWith({
        title: coreAr.common.error,
        description: status === 422 ? ar.apikeys.createRejected : ar.apikeys.issuanceUnconfirmed,
      });
      expect(create).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(toast.mock.calls)).not.toContain(secret);
    },
  );

  it.each(["invalid", "file:///docs", "https://user@docs.example.test"])(
    "keeps creation available without a usable portal origin (%s)",
    (origin) => {
      vi.stubEnv("VITE_DOCS_URL", origin);
      try {
        openGuide();
        expect(
          screen.queryByRole("link", { name: en.apikeys.quickstart.docs }),
        ).not.toBeInTheDocument();
        fireEvent.change(keyName(), { target: { value: name } });
        expect(keyName()).toHaveValue(name);
        expect(create).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );

  it("links to setup in both languages without forwarding draft or query data", () => {
    vi.stubEnv("VITE_DOCS_URL", "https://docs.example.test/old?discard=1#old");
    try {
      const { result } = openGuide();
      fireEvent.change(keyName(), { target: { value: name } });
      for (const language of ["en", "ar"] as const) {
        act(() => result.current.setLanguage(language));
        const link = screen.getByRole("link", {
          name: { en, ar }[language].apikeys.quickstart.docs,
        });
        expect(link).toHaveAttribute(
          "href",
          "https://docs.example.test/technical/modules/integrations-overview#api-key-usage",
        );
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
      }
      expect(create).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it.each([
    [503, "ApiKey.QuotaUnavailable", "quotaUnavailable"],
    [422, "ApiKey.QuotaExceeded", "quotaExceeded"],
  ] as const)(
    "keeps the draft after %s %s and retries only on request",
    async (status, errorCode, label) => {
      create
        .mockRejectedValueOnce({
          status,
          details: { statusCode: status, errorCode, message: secret },
        })
        .mockRejectedValueOnce({ status: 422 });
      const { result } = openGuide();
      fireEvent.click(await reachReview());
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith({
          title: core.common.error,
          description: en.apikeys[label],
        }),
      );
      expect(screen.getByText(en.apikeys[label])).toBeVisible();
      act(() => result.current.setLanguage("ar"));
      expect(screen.getByText(ar.apikeys[label])).toBeVisible();
      expect(screen.queryByText(en.apikeys[label])).not.toBeInTheDocument();
      expect(document.body).not.toHaveTextContent(secret);
      expect(JSON.stringify(toast.mock.calls)).not.toContain(secret);
      expect(create).toHaveBeenCalledTimes(1);
      act(() => result.current.setLanguage("en"));
      click("Generate API Key");
      expect(await screen.findByText(en.apikeys.createRejected)).toBeVisible();
      expect(create).toHaveBeenCalledTimes(2);
      expect(create.mock.calls[1][0]).toEqual(create.mock.calls[0][0]);
      expect(create.mock.calls[1][1]).toMatch(/\S/);
      expect(create.mock.calls[1][1]).not.toBe(create.mock.calls[0][1]);
    },
  );

  it.each([
    [503, { statusCode: 502, errorCode: "ApiKey.QuotaUnavailable" }],
    [502, { statusCode: 503, errorCode: "ApiKey.QuotaUnavailable" }],
    [503, { statusCode: 503, errorCode: "Other" }],
    [503, { statusCode: 422, errorCode: "ApiKey.QuotaExceeded" }],
  ])("keeps reconciliation for mismatched quota envelopes (%s, %o)", async (status, details) => {
    create.mockRejectedValueOnce({ status, details });
    openGuide();
    fireEvent.click(await reachReview());
    expect(await screen.findByText(en.apikeys.issuanceUnconfirmed)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Generate API Key" })).not.toBeInTheDocument();
    expect(create).toHaveBeenCalledTimes(1);
  });

  it.each([
    undefined,
    { statusCode: 503, errorCode: "ApiKey.QuotaExceeded" },
    { statusCode: 422, errorCode: "ApiKey.InvalidExpiryDays" },
  ])(
    "keeps generic 422 guidance for %o without resubmitting or showing server text",
    async (details) => {
      create.mockRejectedValueOnce({ status: 422, details, message: secret });
      const { result } = openGuide();
      fireEvent.click(await reachReview());
      expect(await screen.findByText(en.apikeys.createRejected)).toBeVisible();
      act(() => result.current.setLanguage("ar"));
      expect(screen.queryByText(en.apikeys.createRejected)).not.toBeInTheDocument();
      expect(screen.getByText(ar.apikeys.createRejected)).toBeVisible();
      expect(screen.getByRole("button", { name: ar.apikeys.create })).toBeEnabled();
      expect(document.body).not.toHaveTextContent(secret);
      expect(JSON.stringify(toast.mock.calls)).not.toContain(secret);
      expect(create).toHaveBeenCalledTimes(1);
    },
  );

  it("counts only valid addresses and checks the three required choices without issuing", async () => {
    openGuide();
    const summary = within(screen.getByRole("complementary", { name: en.apikeys.guide.summary }));
    const checks = () => summary.getByRole("list", { name: "Required choices" });
    expect(within(checks()).getAllByText("Pending")).toHaveLength(3);
    await reachSecurity();
    expect(within(checks()).getAllByText("Selected")).toHaveLength(2);
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.custom }));
    const days = document.getElementById("customDays")!;
    fireEvent.change(days, { target: { value: "999999999" } });
    expect(within(checks()).getAllByText("Pending")).toHaveLength(1);
    fireEvent.change(days, { target: { value: "15" } });
    expect(within(checks()).getAllByText("Selected")).toHaveLength(3);
    fireEvent.click(screen.getByRole("switch", { name: en.apikeys.guide.networkAccess }));
    const address = screen.getByLabelText(en.apikeys.guide.addresses, { selector: "input" });
    fireEvent.change(address, { target: { value: "192.0." } });
    expect(summary.getByText("Check IP entries")).toBeVisible();
    fireEvent.change(address, { target: { value: "192.0.2.10" } });
    fireEvent.keyDown(address, { key: "Enter" });
    fireEvent.change(address, { target: { value: "192.0.2.10" } });
    expect(summary.getByText("Check IP entries")).toBeVisible();
    fireEvent.change(address, { target: { value: "192.0.2.20" } });
    expect(summary.queryByText("Check IP entries")).toBeNull();
    expect(summary.getByText("2")).toBeVisible();
    expect(create).not.toHaveBeenCalled();
  });

  it("preserves dirty input until the author confirms discard", () => {
    openGuide();
    fireEvent.change(keyName(), { target: { value: name } });
    click("Cancel");
    click("Keep editing");
    expect(keyName()).toHaveValue(name);
    click("Cancel");
    click("Discard changes");
    click("Open guide");
    expect(keyName()).toHaveValue("");
    expect(create).not.toHaveBeenCalled();
  });

  it("retries a failed catalog read without issuing a key or losing edits", async () => {
    const load = Promise.withResolvers<never>();
    catalog.mockReturnValueOnce(load.promise);
    openGuide();
    enterName();
    expect(screen.getByText(en.apikeys.guide.catalogLoading)).toBeVisible();
    expect(button("Continue")).toBeDisabled();
    await act(async () => load.reject(new Error("offline")));
    expect(await screen.findByText(en.apikeys.guide.catalogError)).toBeVisible();
    expect(screen.queryByText(en.apikeys.guide.catalogEmpty)).not.toBeInTheDocument();
    click("Try again");
    expect(await screen.findByRole("checkbox", { name: /Read reports/i })).toBeVisible();
    expect(catalog).toHaveBeenCalledTimes(2);
    click("Back");
    expect(keyName()).toHaveValue(name);
    expect(create).not.toHaveBeenCalled();
  });

  it("keeps an unselected permission search through a background refresh", async () => {
    const { client } = openGuide();
    enterName();
    const search = await screen.findByRole("searchbox");
    fireEvent.change(search, { target: { value: "reports" } });
    const refresh = Promise.withResolvers<{ id: string; code: string; nameEn: string }[]>();
    catalog.mockReturnValueOnce(refresh.promise);
    const reloading = client.refetchQueries({ queryKey: ["catalog"] });
    expect(await screen.findByText(en.apikeys.guide.catalogLoading)).toBeVisible();
    expect(screen.getByRole("searchbox")).toBe(search);
    expect(screen.getByRole("checkbox", { name: /Read reports/i })).toBeDisabled();
    expect(button("Continue")).toBeDisabled();
    await act(async () => {
      refresh.resolve([{ id: "1", code: "reports.read", nameEn: "Read reports" }]);
      await reloading;
    });
    await waitFor(() =>
      expect(screen.getByRole("checkbox", { name: /Read reports/i })).toBeEnabled(),
    );
    expect(search).toHaveValue("reports");
    expect(create).not.toHaveBeenCalled();
  });

  it("distinguishes an empty permission catalog and prevents advancing to issuance", async () => {
    catalog.mockResolvedValueOnce([]);
    openGuide();
    enterName();
    expect(await screen.findByText(en.apikeys.guide.catalogEmpty)).toBeVisible();
    expect(button("Continue")).toBeDisabled();
    expect(create).not.toHaveBeenCalled();
  });

  it.each(["apikeys", "integrations"])("hides a description restricted by %s", (resource) => {
    restrictions.set(resource, ["description"]);
    openGuide();
    expect(keyName()).toBeVisible();
    expect(screen.queryByRole("textbox", { name: /description/i })).not.toBeInTheDocument();
  });

  it.each(["name", "scopes", "expiryDays"])("blocks issuance when %s is restricted", (field) => {
    restrictions.set("apikeys", [field]);
    openGuide();
    expect(screen.getByText(en.apikeys.guide.denied)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    click(en.apikeys.guide.leave);
    expect(button("Open guide")).toBeVisible();
    expect(create).not.toHaveBeenCalled();
  });

  it("shows actual network coverage during setup and review without rewriting CIDR entries", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    const copy = en.apikeys.guide;
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days90 }));
    fireEvent.click(screen.getByRole("switch", { name: copy.networkAccess }));
    const field = screen.getByLabelText(copy.addresses, { selector: "input" });
    const change = (value: string) => fireEvent.change(field, { target: { value } });
    change("192.0.2.10/0");
    expect(screen.getByText(copy.openV4)).toBeVisible();
    expect(field).toHaveAccessibleDescription(expect.stringContaining(copy.openV4));
    change("192.0.2.10/32");
    expect(screen.queryByText(copy.openV4)).not.toBeInTheDocument();
    change("2001:db8::1/0");
    expect(screen.getByText(copy.openV6)).toBeVisible();
    const rules = "192.0.2.10/0,2001:db8::1/0";
    change(rules);
    expect(screen.getByText(copy.openBoth)).toBeVisible();
    expect(screen.getByText(copy.allNetworks)).toBeVisible();
    click("Continue");
    const summary = screen.getByRole("complementary", { name: copy.summary });
    expect(within(summary).getByText(copy.allNetworks)).toBeVisible();
    expect(screen.getByText(copy.openBoth)).toBeVisible();
    expect(screen.getByText("192.0.2.10/0")).toBeVisible();
    expect(screen.getByText("2001:db8::1/0")).toBeVisible();
    click(en.apikeys.create);
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ ipWhitelist: rules }),
        expect.stringMatching(/\S/),
      ),
    );
  });

  it.each([
    ["rateLimitPerMinute", "00"],
    ["monthlyQuota", "0.0"],
  ])("warns when %s will be sent as zero, including alternate spellings", async (name, value) => {
    openGuide();
    await reachSecurity();
    expect(screen.queryByText(en.apikeys.guide.zeroLimit)).not.toBeInTheDocument();
    fireEvent.change(document.getElementById(name)!, { target: { value } });
    expect(screen.getByText(en.apikeys.guide.zeroLimit)).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days30 }));
    click("Continue");
    expect(button(en.apikeys.create)).toBeEnabled();
    expect(screen.getByText(en.apikeys.guide.zeroLimit)).toBeVisible();
  });

  it("formats both limits consistently in review and submits the original numeric values", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    fireEvent.change(document.getElementById("monthlyQuota")!, { target: { value: "5000" } });
    fireEvent.change(document.getElementById("rateLimitPerMinute")!, { target: { value: "1250" } });
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days30 }));
    click("Continue");
    const summary = screen.getByRole("complementary", { name: en.apikeys.guide.summary });
    for (const amount of ["1,250", "5,000"]) {
      expect(within(summary).getByText(amount)).toBeVisible();
      expect(screen.getAllByText(amount)).toHaveLength(2);
    }
    click(en.apikeys.create);
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ monthlyQuota: 5000, rateLimitPerMinute: 1250 }),
        expect.stringMatching(/\S/),
      ),
    );
  });

  it("requires an explicit return to unrestricted after the last address is removed", async () => {
    openGuide();
    await reachSecurity();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days90 }));
    const toggle = () => screen.getByRole("switch", { name: en.apikeys.guide.networkAccess });
    const input = () => screen.getByLabelText(en.apikeys.guide.addresses, { selector: "input" });
    expect(toggle()).not.toBeChecked();
    fireEvent.click(toggle());
    click("Continue");
    expect(screen.getByText(en.apikeys.guide.addressNeeded)).toBeVisible();
    fireEvent.change(input(), { target: { value: "192.0.2.10" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(toggle()).toBeDisabled();
    click(translate("apikeys.guide.addressRemove", { address: "192.0.2.10" }));
    click("Continue");
    expect(toggle()).toBeChecked();
    expect(screen.getByText(en.apikeys.guide.addressNeeded)).toBeVisible();
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(toggle());
    expect(screen.queryByText(en.apikeys.guide.addressNeeded)).not.toBeInTheDocument();
    click("Continue");
    expect(button(en.apikeys.create)).toBeVisible();
  });

  it.each([
    ["ipWhitelist", "192.0.2.10"],
    ["rateLimitPerMinute", "0"],
    ["monthlyQuota", "5000"],
  ])("blocks submission when %s disappears at final review", async (field, value) => {
    const { client } = openGuide();
    await reachSecurity();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days90 }));
    if (field === "ipWhitelist") {
      fireEvent.click(screen.getByRole("switch", { name: en.apikeys.guide.networkAccess }));
    }
    const input = document.getElementById(field)!;
    fireEvent.change(input, { target: { value } });
    if (field === "ipWhitelist") fireEvent.keyDown(input, { key: "Enter" });
    click("Continue");
    const submit = button(en.apikeys.create);
    expect(submit).toBeEnabled();
    const form = submit.closest("form")!;
    restrictions.set("apikeys", [field]);
    await act(async () => {
      await client.refetchQueries({ queryKey: ["catalog"] });
    });
    expect(await screen.findByText(en.apikeys.guide.restrictionChanged)).toBeVisible();
    expect(screen.queryByText(value)).not.toBeInTheDocument();
    fireEvent.submit(form);
    expect(create).not.toHaveBeenCalled();
  });

  it("keeps a pending address, supports editing from review and issues only the reviewed list", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.days90 }));
    fireEvent.click(screen.getByRole("switch", { name: en.apikeys.guide.networkAccess }));
    const address = () => screen.getByLabelText(en.apikeys.guide.addresses, { selector: "input" });
    fireEvent.change(address(), { target: { value: "192.0.2.10" } });
    fireEvent.keyDown(address(), { key: "Enter" });
    expect(address()).toHaveValue("");
    fireEvent.change(address(), { target: { value: "2001:db8::/32" } });
    click("Continue");
    expect(screen.getByText("192.0.2.10")).toBeVisible();
    expect(screen.getByText("2001:db8::/32")).toBeVisible();
    expect(screen.getAllByText("reports.read")).toHaveLength(1);
    click(translate("apikeys.guide.editSection", { section: en.apikeys.guide.security }));
    click(translate("apikeys.guide.addressRemove", { address: "192.0.2.10" }));
    fireEvent.change(address(), { target: { value: "192.0.2.45/33" } });
    click("Continue");
    expect(screen.getByText(en.apikeys.guide.addressInvalid)).toBeVisible();
    expect(create).not.toHaveBeenCalled();
    fireEvent.change(address(), { target: { value: "192.0.2.45" } });
    click("Continue");
    expect(screen.queryByText("192.0.2.10")).not.toBeInTheDocument();
    click(en.apikeys.create);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ ipWhitelist: "2001:db8::/32,192.0.2.45" }),
      expect.stringMatching(/\S/),
    );
  });

  it("reviews and issues exactly the custom number of days, even when typing through a preset", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    expect(screen.getByRole("radiogroup", { name: en.apikeys.expiration })).toBeVisible();
    fireEvent.click(await screen.findByRole("radio", { name: en.apikeys.expirations.custom }));
    const input = () => screen.getByRole("textbox", { name: en.apikeys.customDays });
    fireEvent.change(input(), { target: { value: "30" } });
    fireEvent.change(input(), { target: { value: "٣٠٥" } });
    click("Continue");
    const submit = await screen.findByRole("button", { name: en.apikeys.create });
    expect(within(submit.closest("form")!).getByText("305 days")).toBeVisible();
    click(translate("apikeys.guide.editSection", { section: en.apikeys.guide.security }));
    expect(input()).toHaveValue("305");
    fireEvent.change(input(), { target: { value: "14" } });
    click("Continue");
    click(en.apikeys.create);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ expiryDays: 14 }),
      expect.stringMatching(/\S/),
    );
  });

  it("blocks blank, fractional and out-of-range custom days until explicitly replaced", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    expect(screen.getByRole("radio", { name: en.apikeys.expirations.never })).not.toBeChecked();
    fireEvent.click(await screen.findByRole("radio", { name: en.apikeys.expirations.custom }));
    const input = screen.getByRole("textbox", { name: en.apikeys.customDays });
    for (const value of ["", "0", "-4", "1.5", "1e3", "9999999"]) {
      fireEvent.change(input, { target: { value } });
      click("Continue");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(create).not.toHaveBeenCalled();
    }
    fireEvent.click(await screen.findByRole("radio", { name: en.apikeys.expirations.days90 }));
    expect(input).not.toBeInTheDocument();
    click("Continue");
    click(en.apikeys.create);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ expiryDays: 90 }),
      expect.stringMatching(/\S/),
    );
  });

  it("requires a deliberate lifetime even on a fresh form", async () => {
    openGuide();
    await reachSecurity();
    const expiry = screen.getByRole("radiogroup", { name: en.apikeys.expiration });
    expect(within(expiry).queryByRole("radio", { checked: true })).toBeNull();
    click("Continue");
    expect(expiry).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("button", { name: en.apikeys.create })).not.toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();
  });

  it("shows no expiration after replacing a duration and sends null once", async () => {
    create.mockResolvedValueOnce({ id: "record", plainTextKey: secret });
    openGuide();
    await reachSecurity();
    const expiry = screen.getByRole("radiogroup", { name: en.apikeys.expiration });
    const { days30, never } = en.apikeys.expirations;
    fireEvent.click(await screen.findByRole("radio", { name: days30 }));
    expect(within(expiry).getByRole("radio", { name: days30 })).toBeChecked();
    const clear = screen.getByLabelText(translate("common.clearSelection"));
    clear.focus();
    fireEvent.click(clear);
    expect(within(expiry).getByRole("radio", { name: days30 })).toHaveFocus();
    expect(within(expiry).queryByRole("radio", { checked: true })).toBeNull();
    click("Continue");
    expect(expiry).toHaveAttribute("aria-invalid", "true");
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("radio", { name: never }));
    expect(within(expiry).getByRole("radio", { name: never })).toBeChecked();
    expect(screen.getByText(en.apikeys.guide.noExpiryHint)).toBeVisible();
    expect(within(expiry).getByRole("radio", { name: days30 })).not.toBeChecked();
    click("Continue");
    const submit = await screen.findByRole("button", { name: "Generate API Key" });
    expect(within(submit.closest("form")!).getByText(never)).toBeVisible();
    fireEvent.click(submit);
    expect(await screen.findByLabelText(en.apikeys.plainKeyLabel)).toBeVisible();
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ expiryDays: null }),
      expect.stringMatching(/\S/),
    );
  });

  it("issues only once on review, reveals once and keeps drafts and credentials out of storage", async () => {
    const writes = vi.spyOn(Storage.prototype, "setItem");
    const response = Promise.withResolvers<{ id: string; plainTextKey: string }>();
    create.mockReturnValueOnce(response.promise);
    const { client } = openGuide();
    expect(screen.getByRole("textbox", { name: /description/i })).toBeVisible();
    const submit = await reachReview();
    const form = submit.closest("form")!;
    expect(within(form).getByText(name)).toBeVisible();
    expect(within(form).getByText("reports.read")).toBeVisible();
    expect(create).not.toHaveBeenCalled();
    fireEvent.click(submit);
    fireEvent.click(submit);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ name, scopes: "reports.read" }),
      expect.stringMatching(/\S/),
    );
    await act(async () => response.resolve({ id: "record", plainTextKey: secret }));
    const revealedField = await screen.findByLabelText(en.apikeys.plainKeyLabel);
    expect(revealedField).not.toHaveTextContent(secret);
    fireEvent.click(screen.getByRole("button", { name: en.apikeys.vault.show }));
    expect(revealedField).toHaveTextContent(secret);
    fireEvent.click(screen.getByText(en.apikeys.close, { selector: "button" }));
    await waitFor(() => expect(screen.queryByText(secret)).not.toBeInTheDocument());
    expect(create).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(writes.mock.calls)).not.toContain(name);
    expect(
      JSON.stringify([
        writes.mock.calls,
        toast.mock.calls,
        client
          .getQueryCache()
          .getAll()
          .map((query) => query.state),
        client
          .getMutationCache()
          .getAll()
          .map((mutation) => mutation.state),
      ]),
    ).not.toContain(secret);
  });

  it("blocks issuance during a paused catalog refresh and checks withdrawn grants on reconnect", async () => {
    const { client } = openGuide();
    const submit = await reachReview();
    const online = onlineManager.isOnline();
    try {
      onlineManager.setOnline(false);
      await act(async () => {
        await client.refetchQueries({ queryKey: ["catalog"] });
      });
      await waitFor(() => expect(client.getQueryState(["catalog"])?.fetchStatus).toBe("paused"));
      expect(await screen.findByText(en.apikeys.guide.catalogPaused)).toBeVisible();
      expect(submit).toBeDisabled();
      expect(screen.queryByRole("button", { name: en.apikeys.error.retry })).toBeNull();
      fireEvent.submit(submit.closest("form")!);
      expect(create).not.toHaveBeenCalled();
      catalog.mockResolvedValueOnce([{ id: "2", code: "events.read", nameEn: "Read events" }]);
      act(() => onlineManager.setOnline(true));
      expect(await screen.findByText(en.apikeys.guide.catalogChanged)).toBeVisible();
      expect(submit).toBeDisabled();
      fireEvent.submit(submit.closest("form")!);
      expect(create).not.toHaveBeenCalled();
      click(translate("apikeys.guide.editSection", { section: en.apikeys.guide.permissions }));
      expect(button("Remove reports.read")).toBeVisible();
      expect(create).not.toHaveBeenCalled();
    } finally {
      onlineManager.setOnline(online);
    }
  });

  it("requires removing a scope withdrawn between selection and final review", async () => {
    const { client } = openGuide();
    const submit = await reachReview();
    const refresh = Promise.withResolvers<{ id: string; code: string; nameEn: string }[]>();
    catalog.mockReturnValueOnce(refresh.promise);
    const reloading = client.refetchQueries({ queryKey: ["catalog"] });
    expect(await screen.findByText(en.apikeys.guide.catalogLoading)).toBeVisible();
    expect(submit).toBeDisabled();
    await act(async () => {
      refresh.resolve([{ id: "2", code: "events.read", nameEn: "Read events" }]);
      await reloading;
    });
    expect(await screen.findByText(en.apikeys.guide.catalogChanged)).toBeVisible();
    expect(submit).toBeDisabled();
    fireEvent.submit(submit.closest("form")!);
    expect(create).not.toHaveBeenCalled();
    click(translate("apikeys.guide.editSection", { section: en.apikeys.guide.permissions }));
    expect(button("Remove reports.read")).toBeVisible();
    expect(create).not.toHaveBeenCalled();
  });

  it("retries corrected metadata on the issued record without generating another key", async () => {
    const saveValues = vi
      .fn()
      .mockRejectedValueOnce(new Error("invalid metadata"))
      .mockResolvedValue(undefined);
    vi.spyOn(registry, "getCustomFieldsExtension").mockReturnValue({
      getFormFields: async () => [
        { name: encodeCustomFieldName("label"), type: "text", label: "Cost center" },
      ],
      saveValues,
      getBulkColumnValues: vi.fn(),
      InlineAddTrigger: () => null,
    });
    create.mockResolvedValueOnce({ id: "issued-record", plainTextKey: secret });
    openGuide();
    const submit = await reachReview();
    const field = () => screen.getByRole("textbox", { name: "Cost center" });
    fireEvent.change(field(), { target: { value: "wrong" } });
    fireEvent.click(submit);
    const retryRevealedField = await screen.findByLabelText(en.apikeys.plainKeyLabel);
    expect(retryRevealedField).not.toHaveTextContent(secret);
    fireEvent.click(screen.getByRole("button", { name: en.apikeys.vault.show }));
    expect(retryRevealedField).toHaveTextContent(secret);
    fireEvent.click(screen.getByText(en.apikeys.close, { selector: "button" }));
    expect(await screen.findByText(en.apikeys.guide.issued)).toBeVisible();
    expect(saveValues).toHaveBeenCalledExactlyOnceWith("integrations.api-key", "issued-record", {
      label: "wrong",
    });
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: en.apikeys.create })).not.toBeInTheDocument();
    expect(field()).toHaveValue("wrong");
    expect(field()).toBeEnabled();
    expect(field()).not.toHaveAttribute("readonly");
    fireEvent.change(field(), { target: { value: "corrected" } });
    expect(field()).toHaveValue("corrected");
    click(en.apikeys.guide.retryFields);
    expect(await screen.findByRole("button", { name: "Open guide" })).toBeVisible();
    expect(saveValues).toHaveBeenCalledTimes(2);
    expect(saveValues).toHaveBeenLastCalledWith("integrations.api-key", "issued-record", {
      label: "corrected",
    });
    expect(create).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(secret)).not.toBeInTheDocument();
  });

  it("blocks reissue after an uncertain result without displaying the raw error", async () => {
    create.mockRejectedValueOnce({ status: 503, message: secret });
    openGuide();
    const submit = await reachReview();
    const form = submit.closest("form")!;
    fireEvent.click(submit);
    expect(await screen.findByText(en.apikeys.issuanceUnconfirmed)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Generate API Key" })).not.toBeInTheDocument();
    fireEvent.submit(form);
    expect(create).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(secret)).not.toBeInTheDocument();
    expect(JSON.stringify(toast.mock.calls)).not.toContain(secret);
    click(en.apikeys.guide.leave);
    click("Open guide");
    expect(keyName()).toHaveValue("");
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("syncs expiryDays on unit switch, rejects decimal weeks, and surfaces validation for past custom dates", async () => {
    openGuide();
    await reachSecurity();
    fireEvent.click(screen.getByRole("radio", { name: en.apikeys.expirations.custom }));
    const daysInput = screen.getByRole("textbox", { name: en.apikeys.customDays });
    fireEvent.change(daysInput, { target: { value: "2" } });

    const unitTrigger = screen.getByRole("combobox", { name: en.apikeys.flagship.wizard.expireIn });
    fireEvent.keyDown(unitTrigger, { key: "Enter" });
    fireEvent.click(
      await screen.findByRole("option", { name: en.apikeys.flagship.wizard.expireUnitWeeks }),
    );
    expect(daysInput).toHaveValue("2");
    expect(
      screen.getAllByText(translate("apikeys.guide.days", { count: 14, days: "14" })).length,
    ).toBeGreaterThan(0);

    fireEvent.change(daysInput, { target: { value: "1.5" } });
    expect(daysInput).toHaveValue("1.5");
    click("Continue");
    const max = maxApiKeyDays();
    const invalidMsg = interpolateI18nParams(en.apikeys.guide.invalidDays, { max });
    expect(screen.getByText(invalidMsg)).toBeVisible();

    const dateInput = screen.getByLabelText(en.apikeys.flagship.wizard.expireDateLabel);
    fireEvent.change(dateInput, { target: { value: "2020-01-01" } });
    expect(daysInput).toHaveValue("0");
    click("Continue");
    expect(screen.getByText(invalidMsg)).toBeVisible();
    expect(create).not.toHaveBeenCalled();

    fireEvent.change(dateInput, { target: { value: "2028-01-15" } });
    fireEvent.change(daysInput, { target: { value: "3" } });
    fireEvent.keyDown(unitTrigger, { key: "Enter" });
    fireEvent.click(
      await screen.findByRole("option", { name: en.apikeys.flagship.wizard.expireUnitMonths }),
    );
    expect(
      screen.getAllByText(translate("apikeys.guide.days", { count: 90, days: "90" })).length,
    ).toBeGreaterThan(0);
    click("Continue");
    expect(await screen.findByRole("button", { name: "Generate API Key" })).toBeVisible();
    fireEvent.click(button("Generate API Key"));
    await waitFor(() =>
      expect(create).toHaveBeenCalledWith(
        expect.objectContaining({ expiryDays: 90 }),
        expect.any(String),
      ),
    );
  });
});
