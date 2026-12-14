import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "@core/common/error-handler";
import {
  defaultIsQueryPayloadEmpty,
  isQueryForbiddenError,
  keepPreviousDataWithinScope,
} from "../queryUiStateHelpers";

describe("queryUiStateHelpers — forbidden classification, emptiness & scoped placeholder", () => {
  it("classifies HTTP 403 & isolation codes without misclassifying 401/404/500", () => {
    expect(isQueryForbiddenError({ status: 403 })).toBe(true);
    expect(isQueryForbiddenError({ response: { status: 403 } })).toBe(true);
    expect(isQueryForbiddenError({ details: { statusCode: 403 } })).toBe(true);
    expect(isQueryForbiddenError({ code: ERROR_CODES.TENANT_ISOLATION_VIOLATION })).toBe(true);
    expect(isQueryForbiddenError({ cause: { status: 403 } })).toBe(true);

    expect(isQueryForbiddenError({ status: 401, code: ERROR_CODES.AUTH_UNAUTHORIZED })).toBe(false);
    expect(isQueryForbiddenError({ status: 404 })).toBe(false);
    expect(isQueryForbiddenError({ status: 500 })).toBe(false);
    expect(isQueryForbiddenError(null)).toBe(false);
  });

  it("evaluates emptiness safely for arrays, paginated wrappers, collections, and entity details", () => {
    expect(defaultIsQueryPayloadEmpty(undefined)).toBe(true);
    expect(defaultIsQueryPayloadEmpty(null)).toBe(true);
    expect(defaultIsQueryPayloadEmpty([])).toBe(true);
    expect(defaultIsQueryPayloadEmpty(new Map())).toBe(true);
    expect(defaultIsQueryPayloadEmpty(new Set())).toBe(true);
    expect(defaultIsQueryPayloadEmpty("   ")).toBe(true);
    expect(defaultIsQueryPayloadEmpty({ items: [], totalCount: 0 })).toBe(true);
    expect(defaultIsQueryPayloadEmpty({ items: ["item-1"] })).toBe(false);
    expect(defaultIsQueryPayloadEmpty({ id: "inv-1", total: 20, status: "paid", items: [] })).toBe(
      false,
    );
  });

  it("retains placeholderData strictly within the same security scope", () => {
    const sameTenantKeep = keepPreviousDataWithinScope<string[]>("tenant-a");
    expect(
      sameTenantKeep(["page-1"], {
        queryKey: ["crm", "leads", "__tenant", "tenant-a", { page: 1 }],
      }),
    ).toEqual(["page-1"]);

    const crossTenantKeep = keepPreviousDataWithinScope<string[]>("tenant-b");
    expect(
      crossTenantKeep(["tenant-a-page-1"], {
        queryKey: ["crm", "leads", "__tenant", "tenant-a", { page: 1 }],
      }),
    ).toBeUndefined();

    const unresolvedKeep = keepPreviousDataWithinScope<string[]>(null);
    expect(
      unresolvedKeep(["tenant-a-page-1"], {
        queryKey: ["crm", "leads", "__scope", "tenant-a"],
      }),
    ).toBeUndefined();

    expect(sameTenantKeep(["unscoped"], { queryKey: ["crm", "leads"] })).toBeUndefined();

    const customScopeKeep = keepPreviousDataWithinScope<string[]>("org-2", (key) => key[1]);
    expect(customScopeKeep(["org-2-row"], { queryKey: ["leads", "org-2", 1] })).toEqual([
      "org-2-row",
    ]);
    expect(customScopeKeep(["org-1-row"], { queryKey: ["leads", "org-1", 1] })).toBeUndefined();
  });
});
