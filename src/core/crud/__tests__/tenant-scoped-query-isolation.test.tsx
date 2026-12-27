import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useGenericQuery } from "../hooks/useGenericQuery";
import { CustomFieldsSection } from "@core/components/custom-fields/CustomFieldsSection";
import { registerCustomFieldsExtension } from "../customFieldsExtensionRegistry";
import { registerCustomerAccountSubscriptionFetcher } from "@core/hooks/user-feature-bridge";
import { useUserFeatures } from "@core/hooks/use-user-feature";

const { mockTenantId } = vi.hoisted(() => ({
  mockTenantId: { current: null as string | null },
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantId.current,
}));

describe("Core tenant-scoped query isolation & custom-fields decoupling", () => {
  beforeEach(() => {
    mockTenantId.current = null;
    registerCustomerAccountSubscriptionFetcher(null);
  });

  it("isolates useGenericQuery cache entries by active tenant id and preserves baseKey invalidation", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const fetcher = vi.fn().mockImplementation(async () => ({
      items: [{ id: mockTenantId.current ?? "host" }],
      pagination: { itemsCount: 1, pageSize: 10, page: 1, pagesCount: 1 },
    }));

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    mockTenantId.current = "tenant-alpha";
    const { result, rerender } = renderHook(
      () => useGenericQuery<{ id: string }>(["crm", "leads"], fetcher, { page: 1, pageSize: 10 }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data?.items[0]?.id).toBe("tenant-alpha"));

    mockTenantId.current = "tenant-beta";
    rerender();

    await waitFor(() => expect(result.current.data?.items[0]?.id).toBe("tenant-beta"));
    expect(fetcher).toHaveBeenCalledTimes(2);

    const cachedKeys = queryClient
      .getQueryCache()
      .getAll()
      .map((q) => q.queryKey);
    expect(cachedKeys).toContainEqual([
      "crm",
      "leads",
      "__tenant",
      "tenant-alpha",
      { page: 1, pageSize: 10 },
    ]);
    expect(cachedKeys).toContainEqual([
      "crm",
      "leads",
      "__tenant",
      "tenant-beta",
      { page: 1, pageSize: 10 },
    ]);
  });

  it("uses registered customer account subscription fetcher bridge and scopes user features by tenant", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const fetcher = vi.fn().mockImplementation(async () => ({
      planName: `plan-${mockTenantId.current ?? "host"}`,
      features: [{ featureKey: "api_access", value: "true", valueType: "Boolean" }],
    }));
    registerCustomerAccountSubscriptionFetcher(fetcher);

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    mockTenantId.current = "tenant-one";
    const { result, rerender } = renderHook(() => useUserFeatures(), { wrapper });
    await waitFor(() => expect(result.current.planName).toBe("plan-tenant-one"));
    expect(result.current.hasFeature("api_access")).toBe(true);

    mockTenantId.current = "tenant-two";
    rerender();
    await waitFor(() => expect(result.current.planName).toBe("plan-tenant-two"));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("keeps CustomFieldsSection free of static module imports and renders registered Section", () => {
    const sourcePath = path.resolve(
      process.cwd(),
      "src/core/components/custom-fields/CustomFieldsSection.tsx",
    );
    const source = fs.readFileSync(sourcePath, "utf-8");
    expect(source).not.toMatch(/from\s+["']@\/?modules\//);

    const MockSection = ({ values }: { values: Record<string, unknown> }) => (
      <div data-testid="registered-cf-section">{String(values.sample ?? "")}</div>
    );
    registerCustomFieldsExtension({
      getFormFields: async () => [],
      saveValues: async () => {},
      getBulkColumnValues: async () => ({ columns: [], valuesByOwnerId: {} }),
      InlineAddTrigger: () => null,
      Section: MockSection,
    });

    render(
      <CustomFieldsSection configs={[]} values={{ sample: "isolated-ok" }} onChange={vi.fn()} />,
    );
    expect(screen.getByTestId("registered-cf-section")).toHaveTextContent("isolated-ok");
  });
});
