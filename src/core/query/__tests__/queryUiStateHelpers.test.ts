import { describe, expect, it } from "vitest";
import { ERROR_CODES } from "@core/common/error-handler";
import {
  defaultIsQueryPayloadEmpty,
  doesQueryKeyIdentifyScope,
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
    expect(defaultIsQueryPayloadEmpty({ items: [], page: 1, pagesCount: 0 })).toBe(true);
    expect(defaultIsQueryPayloadEmpty({ items: ["item-1"] })).toBe(false);
    // Detail entities carrying nested `items: []` (even with pagination metadata) must stay ready.
    expect(defaultIsQueryPayloadEmpty({ id: "detail-a", items: [] })).toBe(false);
    expect(defaultIsQueryPayloadEmpty({ id: "order-1", items: [], pagination: { page: 1 } })).toBe(
      false,
    );
    expect(defaultIsQueryPayloadEmpty({ title: "Folder", items: [] })).toBe(false);
    expect(defaultIsQueryPayloadEmpty({ id: "inv-1", total: 20, status: "paid", items: [] })).toBe(
      false,
    );
  });

  it("identifies scope provenance via markers, metadata, and extractors without coincidental positional matches", () => {
    expect(doesQueryKeyIdentifyScope(["crm", "leads", "__scope", "tenant-a"], "tenant-a")).toBe(
      true,
    );
    expect(doesQueryKeyIdentifyScope(["crm", "leads", "__scope", "tenant-a"], "tenant-b")).toBe(
      false,
    );
    expect(doesQueryKeyIdentifyScope(["crm", "leads", "__tenant", "tenant-a"], null)).toBe(false);
    expect(
      doesQueryKeyIdentifyScope(["admins", "list", { tenantId: "tenant-a", page: 1 }], "tenant-a"),
    ).toBe(true);
    // Conflicting metadata must reject even when a positional segment happens to match `scopeKey` (`list`).
    expect(doesQueryKeyIdentifyScope(["records", "list", { tenantId: "tenant-a" }], "list")).toBe(
      false,
    );
    expect(
      doesQueryKeyIdentifyScope(
        ["records", { tenantId: "tenant-a", scopeKey: "tenant-b" }],
        "tenant-a",
      ),
    ).toBe(false);
    // Bare positional segments without extractor/markers/metadata must NOT match coincidentally.
    expect(doesQueryKeyIdentifyScope(["crm", "leads", "tenant-a", { page: 1 }], "tenant-a")).toBe(
      false,
    );
    expect(
      doesQueryKeyIdentifyScope(
        ["crm", "leads", "tenant-a", { page: 1 }],
        "tenant-a",
        (key) => key[2],
      ),
    ).toBe(true);
    expect(doesQueryKeyIdentifyScope(["crm", "leads"], "crm")).toBe(false);
    expect(doesQueryKeyIdentifyScope(["unscoped-buggy-key"], "tenant-a")).toBe(false);
    expect(doesQueryKeyIdentifyScope(["leads", "org-2", 1], "org-2", (key) => key[1])).toBe(true);
    expect(doesQueryKeyIdentifyScope(["leads", "org-1", 1], "org-2", (key) => key[1])).toBe(false);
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

  it("rejects conflicting built-in markers and metadata combinations in both helpers", () => {
    const duplicateScopeMarkers = ["records", "__scope", "tenant-a", "__scope", "tenant-b"];
    const mixedMarkers = ["records", "__scope", "tenant-a", "__tenant", "tenant-b"];
    const markerVsMetadata = ["records", "__scope", "tenant-a", { tenantId: "tenant-b" }];
    const alignedMarkerAndMeta = ["records", "__scope", "tenant-a", { tenantId: "tenant-a" }];

    for (const key of [duplicateScopeMarkers, mixedMarkers, markerVsMetadata]) {
      expect(doesQueryKeyIdentifyScope(key, "tenant-a")).toBe(false);
      expect(doesQueryKeyIdentifyScope(key, "tenant-b")).toBe(false);
      expect(
        keepPreviousDataWithinScope<string[]>("tenant-a")(["row"], { queryKey: key }),
      ).toBeUndefined();
      expect(
        keepPreviousDataWithinScope<string[]>("tenant-b")(["row"], { queryKey: key }),
      ).toBeUndefined();
    }

    expect(doesQueryKeyIdentifyScope(alignedMarkerAndMeta, "tenant-a")).toBe(true);
    expect(
      keepPreviousDataWithinScope<string[]>("tenant-a")(["row"], {
        queryKey: alignedMarkerAndMeta,
      }),
    ).toEqual(["row"]);
  });
});
