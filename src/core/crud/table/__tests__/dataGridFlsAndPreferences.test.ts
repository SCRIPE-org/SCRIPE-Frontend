import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAppStore } from "@core/store/useAppStore";
import { encodeCustomFieldName } from "../../customFieldsExtension";
import {
  buildAuthorizedDataGridExport,
  createDataGridFieldRestrictionChecker,
  filterAuthorizedDataGridColumns,
  filterAuthorizedFilterChips,
  filterAuthorizedFilterFields,
  filterRowsByAuthorizedColumns,
  isPresentationModeMenuAction,
  sanitizeFilterGroupForFls,
} from "../dataGridFlsAndExport";
import {
  normalizeDataGridDensity,
  reconcileDataGridPreferences,
  useDataGridPreferences,
} from "../useDataGridPreferences";
import {
  buildDataGridSavedViewsKey,
  reconcileSavedViewSnapshot,
  useDataGridSavedViews,
} from "../useDataGridSavedViews";
import type { DataGridColumn, DataGridFilterField } from "../types";

interface PayrollRecord {
  id: string;
  name: string;
  department: string;
  salary: number;
  ssn: string;
  [key: string]: unknown;
}

function installMemoryStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
      setItem: vi.fn((key: string, value: string) => {
        store.set(key, String(value));
      }),
      removeItem: vi.fn((key: string) => {
        store.delete(key);
      }),
      clear: vi.fn(() => {
        store.clear();
      }),
    },
  });
  return store;
}

async function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === "function") {
    return blob.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

describe("DataGrid FLS non-render & non-export security guards", () => {
  const secretBonusKey = encodeCustomFieldName("secretBonus");

  it("applies cf: restrictions exclusively to dynamic columns", () => {
    const restricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["CF:Name"],
    });
    expect(restricted("name")).toBe(false);
    expect(restricted(encodeCustomFieldName("name"))).toBe(true);
  });

  const COLUMNS: DataGridColumn<PayrollRecord>[] = [
    { key: "name", label: "Employee", locked: true },
    { key: "department", label: "Department" },
    { key: "salary", label: "Annual Salary", numeric: true },
    { key: "maskedSsn", fieldKey: "profile.ssn", label: "National ID" },
    { key: secretBonusKey, label: "Executive Bonus", numeric: true },
    { key: "internalNotes", label: "Internal Notes", exportable: false },
  ];

  const ROWS: PayrollRecord[] = [
    {
      id: "emp-1",
      name: "=CMD|' /C calc'!A0",
      department: "Finance",
      salary: 985000,
      ssn: "999-00-1234",
      [secretBonusKey]: 250000,
      internalNotes: "CONFIDENTIAL-DO-NOT-EXPORT",
    },
    {
      id: "emp-2",
      name: "Mona Khaled",
      department: "Operations",
      salary: 420000,
      ssn: "888-11-5678",
      [secretBonusKey]: 75000,
      internalNotes: "INTERNAL-NOTE-2",
    },
  ];

  it("strips restricted static, dotted, and custom-field columns case-insensitively and blocks unauthorized search", () => {
    const isRestricted = createDataGridFieldRestrictionChecker({
      isResourceFieldRestricted: (f) => typeof f === "string" && f.toLowerCase() === "salary",
      explicitRestrictedFields: ["PROFILE.SSN", "secretbonus"],
    });

    const authorizedCols = filterAuthorizedDataGridColumns(COLUMNS, isRestricted);
    expect(authorizedCols.map((c) => c.key)).toEqual(["name", "department", "internalNotes"]);

    // Client-side search NEVER matches restricted properties (`salary: 985000` or `ssn: 999-00-1234`)
    expect(
      filterRowsByAuthorizedColumns(ROWS, "985000", authorizedCols, isRestricted),
    ).toHaveLength(0);
    expect(
      filterRowsByAuthorizedColumns(ROWS, "999-00-1234", authorizedCols, isRestricted),
    ).toHaveLength(0);
    expect(
      filterRowsByAuthorizedColumns(ROWS, "Finance", authorizedCols, isRestricted).map((r) => r.id),
    ).toEqual(["emp-1"]);
  });

  it("never exports FLS-restricted or exportable=false fields in CSV or TSV clipboard even when includeHiddenColumns is true", async () => {
    const salaryGetter = vi.fn(() => 985000);
    const poisonedRow: PayrollRecord = {
      id: "emp-1",
      name: "=SUM(1+1)",
      department: "Finance\tCore",
      salary: 985000,
      ssn: "999-00-1234",
      [secretBonusKey]: 250000,
    };
    Object.defineProperty(poisonedRow, "salary", { get: salaryGetter });

    const isRestricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["Salary", "profile.ssn", "SecretBonus"],
    });

    const exported = buildAuthorizedDataGridExport({
      rows: [poisonedRow, ROWS[1]],
      columns: COLUMNS,
      isRestricted,
      includeHiddenColumns: true,
      selectedIds: ["emp-1"],
    });

    expect(exported.exportedColumnKeys).toEqual(["name", "department"]);
    expect(salaryGetter).not.toHaveBeenCalled();

    const csvText = await readBlobAsText(exported.csvBlob);
    expect(csvText).toContain('"Employee","Department"');
    expect(csvText).toContain('"\'=SUM(1+1)","Finance\tCore"');
    expect(csvText).not.toContain("985000");
    expect(csvText).not.toContain("999-00-1234");
    expect(csvText).not.toContain("250000");
    expect(csvText).not.toContain("CONFIDENTIAL");

    expect(exported.tsvText).toBe("Employee\tDepartment\n'=SUM(1+1)\tFinance Core");
    expect(exported.tsvText).not.toContain("985000");
  });

  it("strips restricted filter fields, active filter chips, filter group predicates, and Amendment A presentation-mode menu items", () => {
    const isRestricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["salary"],
    });

    const fields: DataGridFilterField[] = [
      { key: "department", label: "Department" },
      { key: "salary", label: "Salary", type: "number" },
    ];
    expect(filterAuthorizedFilterFields(fields, isRestricted).map((f) => f.key)).toEqual([
      "department",
    ]);

    expect(
      filterAuthorizedFilterChips(
        [
          { id: "c1", fieldKey: "department", fieldLabel: "Department", valueLabel: "Finance" },
          { id: "c2", fieldKey: "SALARY", fieldLabel: "Salary", valueLabel: "> 500k" },
        ],
        isRestricted,
      ).map((c) => c.id),
    ).toEqual(["c1"]);

    const sanitizedGroup = sanitizeFilterGroupForFls(
      {
        logic: "OR",
        rules: [
          { id: "r1", fieldKey: "department", operator: "eq", value: "Finance" },
          { id: "r2", fieldKey: "salary", operator: "gt", value: "500000" },
        ],
      },
      new Set(["department", "salary"]),
      isRestricted,
    );
    // Fail closed when any OR branch is stripped so callers never alter OR intent or match all
    expect(sanitizedGroup).toEqual({
      logic: "AND",
      rules: [],
      hasBlockedOrBranch: true,
    });

    const sanitizedAndGroup = sanitizeFilterGroupForFls(
      {
        logic: "AND",
        rules: [
          { id: "r1", fieldKey: "department", operator: "eq", value: "Finance" },
          { id: "r2", fieldKey: "salary", operator: "gt", value: "500000" },
        ],
      },
      new Set(["department", "salary"]),
      isRestricted,
    );
    expect(sanitizedAndGroup).toEqual({
      logic: "AND",
      rules: [{ id: "r1", fieldKey: "department", operator: "eq", value: "Finance" }],
    });

    expect(isPresentationModeMenuAction({ label: "Open in side sheet" })).toBe(true);
    expect(isPresentationModeMenuAction({ id: "presentation-mode" })).toBe(true);
    expect(isPresentationModeMenuAction({ isPresentationMode: true, label: "Custom" })).toBe(true);
    expect(isPresentationModeMenuAction({ label: "Approve Invoice" })).toBe(false);
  });

  it("blocks nested dotted fields when resource-level FLS restricts a multi-segment parent prefix (GZfTa)", () => {
    const restricted = new Set(["profile.contact"]);
    const isRestricted = createDataGridFieldRestrictionChecker({
      isResourceFieldRestricted: (fieldName) =>
        typeof fieldName === "string" && restricted.has(fieldName.toLowerCase()),
    });

    expect(isRestricted("profile.contact.phone")).toBe(true);
    expect(isRestricted("profile.contact.email")).toBe(true);
    expect(isRestricted("profile.publicName")).toBe(false);
  });
});

describe("3-step density, logical pinning, and Saved Views separation (Amendment A)", () => {
  let prevUser: ReturnType<typeof useAppStore.getState>["user"];

  beforeEach(() => {
    installMemoryStorage();
    prevUser = useAppStore.getState().user;
    useAppStore.setState({ user: { id: "u-9", tenantId: "t-ahly" } as never });
  });

  afterEach(() => {
    useAppStore.setState({ user: prevUser });
  });

  it("supports 3-step compact/default/comfortable density, legacy aliases, and optional columnPinning", () => {
    expect(normalizeDataGridDensity("compact")).toBe("compact");
    expect(normalizeDataGridDensity("default")).toBe("default");
    expect(normalizeDataGridDensity("comfortable")).toBe("comfortable");
    expect(normalizeDataGridDensity("balanced")).toBe("default");
    expect(normalizeDataGridDensity("spacious")).toBe("comfortable");

    const cols: DataGridColumn[] = [
      { key: "name", label: "Name", locked: true },
      { key: "stage", label: "Stage" },
      { key: "actionsOnly", label: "Actions", pinnable: false },
    ];

    const reconciled = reconcileDataGridPreferences(
      {
        density: "default",
        columnPinning: { name: "left", stage: "none", actionsOnly: "left", stale: "right" },
      },
      cols,
    );
    expect(reconciled.density).toBe("default");
    expect(reconciled.columnPinning).toEqual({ name: "left", stage: "none" });

    const { result } = renderHook(() =>
      useDataGridPreferences({
        tableId: "crm.deals",
        columns: cols,
      }),
    );

    act(() => {
      result.current.setDensity("default");
      result.current.setColumnPinning({ stage: "left" });
    });
    expect(result.current.preferences.density).toBe("default");
    expect(result.current.preferences.columnPinning).toEqual({ stage: "left" });

    act(() => {
      result.current.resetColumns();
    });
    expect(result.current.preferences.columnPinning).toBeUndefined();
  });

  it("scopes Saved Views by tenant+user+table, prunes FLS-restricted fields on load, and never persists row data or DEC-01 presentation hosts", () => {
    expect(
      buildDataGridSavedViewsKey({
        tenantId: "t-ahly",
        userId: "u-9",
        tableId: "crm.leads",
        enabled: true,
      }),
    ).toBe("scripe:datagrid-views:v1:t-ahly:u-9:crm.leads");

    const cols: DataGridColumn[] = [
      { key: "name", label: "Name", locked: true },
      { key: "stage", label: "Stage" },
    ];
    const isRestricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["salary"],
    });

    // Simulate a legacy/tampered saved view containing restricted `salary` sort/filter and illegal `rows` + `recordPresentationMode`
    const cleaned = reconcileSavedViewSnapshot(
      {
        id: "v-1",
        name: "Finance Leads",
        searchQuery: "Riyadh",
        sortColumn: "salary",
        sortDirection: "desc",
        filterGroup: {
          logic: "AND",
          rules: [
            { id: "1", fieldKey: "stage", operator: "eq", value: "Qualified" },
            { id: "2", fieldKey: "salary", operator: "gt", value: "100000" },
          ],
        },
        density: "default",
        rows: [{ id: "leaked-row" }],
        recordPresentationMode: "side-sheet",
      },
      cols,
      [{ key: "stage", label: "Stage" }],
      isRestricted,
    );

    expect(cleaned).not.toBeNull();
    expect(cleaned?.sortColumn).toBeUndefined();
    expect(cleaned?.filterGroup?.rules).toEqual([
      { id: "1", fieldKey: "stage", operator: "eq", value: "Qualified" },
    ]);
    expect(cleaned?.density).toBe("default");
    expect("rows" in (cleaned as unknown as Record<string, unknown>)).toBe(false);
    expect("recordPresentationMode" in (cleaned as unknown as Record<string, unknown>)).toBe(false);

    const { result } = renderHook(() =>
      useDataGridSavedViews({
        tableId: "crm.leads",
        enabled: true,
        authorizedColumns: cols,
        isRestricted,
      }),
    );

    act(() => {
      result.current.saveView({
        name: "Qualified Default",
        density: "default",
        sortColumn: "stage",
        sortDirection: "asc",
      });
    });

    expect(result.current.savedViews).toHaveLength(1);
    expect(result.current.savedViews[0].name).toBe("Qualified Default");
    expect(result.current.activeViewId).toBe(result.current.savedViews[0].id);

    act(() => {
      result.current.deleteView(result.current.savedViews[0].id);
    });
    expect(result.current.savedViews).toHaveLength(0);
    expect(result.current.activeViewId).toBeNull();
  });

  it("scopes dotted explicit FLS restrictions without hiding unrelated root fields", () => {
    const isRestricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["office.name"],
    });
    expect(isRestricted("office.name")).toBe(true);
    expect(isRestricted("OFFICE.NAME")).toBe(true);
    expect(isRestricted("name")).toBe(false);
    expect(isRestricted("office")).toBe(false);

    const parentRestricted = createDataGridFieldRestrictionChecker({
      explicitRestrictedFields: ["office"],
    });
    expect(parentRestricted("office")).toBe(true);
    expect(parentRestricted("office.name")).toBe(true);
    expect(parentRestricted("name")).toBe(false);
  });

  it("preserves resolved rowIds when exporting sorted rows lacking an explicit id", () => {
    const sortedRowsWithoutId = [
      { name: "Beta", department: "Finance" },
      { name: "Alpha", department: "Engineering" },
    ];
    const exported = buildAuthorizedDataGridExport({
      rows: sortedRowsWithoutId,
      rowIds: ["1", "0"],
      columns: [
        { key: "name", label: "Name" },
        { key: "department", label: "Department" },
      ],
      selectedIds: ["1"],
    });
    expect(exported.rows).toEqual([["Beta", "Finance"]]);
  });

  it("clears persisted columnSizing when applyColumnDraft receives resetSizing=true", () => {
    const cols: DataGridColumn[] = [
      { key: "name", label: "Name", locked: true },
      { key: "department", label: "Department" },
    ];
    const { result } = renderHook(() =>
      useDataGridPreferences({
        tableId: "crm.sizing-reset",
        columns: cols,
      }),
    );

    act(() => {
      result.current.setColumnSizing({ name: 280, department: 220 });
    });
    expect(result.current.preferences.columnSizing).toEqual({ name: 280, department: 220 });

    act(() => {
      result.current.applyColumnDraft({
        columnVisibility: { name: true, department: true },
        columnOrder: ["name", "department"],
        columnPinning: { name: "none", department: "none" },
      });
    });
    expect(result.current.preferences.columnSizing).toEqual({ name: 280, department: 220 });

    act(() => {
      result.current.applyColumnDraft({
        columnVisibility: { name: true, department: true },
        columnOrder: ["name", "department"],
        columnPinning: { name: "none", department: "none" },
        resetSizing: true,
      });
    });
    expect(result.current.preferences.columnSizing).toEqual({});
  });
});
