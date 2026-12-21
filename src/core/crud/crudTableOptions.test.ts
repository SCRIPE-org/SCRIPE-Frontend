import { describe, expect, it, vi } from "vitest";
import { resolveCrudQuery, resolveCrudSorting } from "./resolveCrudQuery";
import { crudTableDefaults, crudTableRows } from "./crudTableOptions";
import type { CrudConfig } from "./crud-config";

type Row = { id: number };
const config: CrudConfig<Row> = {
  titleKey: "fees.title",
  subtitleKey: "fees.subtitle",
  columns: [],
};

describe("CRUD query resolution", () => {
  it("preserves direct callbacks and labels even with automatic search disabled", () => {
    const search = { value: "ملعب", onChange: vi.fn(), placeholder: "" };
    const pagination = {
      page: 2,
      pageSize: 10,
      itemsCount: 23,
      pagesCount: 0,
      onPageChange: vi.fn(),
      pageSizeOptions: [10, 20],
    };
    const result = resolveCrudQuery(
      {
        config: { ...config, searchConfig: { enabled: false, placeholder: "Search" } },
        search,
        pagination,
      },
      { changePage: vi.fn() },
    );
    expect(result.search).toEqual(search);
    expect(result.pagination).toEqual({ ...pagination, currentPage: 2, pagesCount: 3 });
    expect(pagination.pagesCount).toBe(0);
  });
  it("normalizes invalid counts and routes server paging to the model", () => {
    const model = {
      items: [1, 2],
      changePage: vi.fn(),
      changePageSize: vi.fn(),
      pagination: { page: -1, pageSize: 0, pagesCount: NaN, itemsCount: NaN },
      searchValue: "abc",
      handleSearchChange: vi.fn(),
    };
    const result = resolveCrudQuery({ config }, model);
    expect(result.pagination).toMatchObject({
      page: 1,
      currentPage: 1,
      itemsCount: 2,
      pageSize: 10,
      pagesCount: 1,
      onPageChange: model.changePage,
      onPageSizeChange: model.changePageSize,
    });
    expect(result.search).toMatchObject({ value: "abc", onChange: model.handleSearchChange });
    expect(resolveCrudQuery({}, model)).toEqual({ pagination: undefined, search: undefined });
    expect(
      resolveCrudQuery(
        { config: { ...config, searchConfig: { enabled: false } } },
        { ...model, pagination: { ...model.pagination, page: NaN } },
      ),
    ).toEqual({ pagination: undefined, search: undefined });
  });
  it("clears all sort overrides for client sorting and respects per-option server overrides", () => {
    const model = { sortBy: "name", sortDirection: "asc" as const, handleSortChange: vi.fn() };
    const custom = { sortColumn: "capacity", onSortChange: vi.fn() };
    expect(resolveCrudSorting(true, custom, model)).toStrictEqual({
      sortColumn: undefined,
      sortDirection: undefined,
      onSortChange: undefined,
    });
    expect(resolveCrudSorting(false, custom, model)).toEqual({ ...custom, sortDirection: "asc" });
    expect(resolveCrudSorting(false, undefined, model).onSortChange).toBe(model.handleSortChange);
    expect(resolveCrudSorting(false, undefined, { sortBy: "inactive" }).sortColumn).toBeUndefined();
  });
});

describe("CRUD table defaults", () => {
  function defaults(overrides: Partial<CrudConfig<Row>>) {
    const model = { refreshItems: vi.fn(), refresh: vi.fn(), setSelectedItems: vi.fn() };
    const result = crudTableDefaults<Row>({
      props: {
        config: { ...config, ...overrides },
        toolbarActiveFilterCount: 3,
        toolbarFilters: "direct",
      },
      model,
      density: "compact",
      onDensityChange: vi.fn(),
      focusMode: true,
      onFocusModeChange: vi.fn(),
      onExport: vi.fn(),
      hasPriorityTiers: true,
      ownsBulkBar: true,
      bulkActions: [],
    });
    return { result, model };
  }
  it("preserves zero and false overrides and leaves custom refresh in control", () => {
    const onRefresh = vi.fn();
    const { result, model } = defaults({
      integratedToolbar: true,
      toolbarFilters: "fallback",
      customTableProps: { onRefresh, toolbarActiveFilterCount: 0, enableResponsiveColumns: false },
    });
    expect(result.toolbarActiveFilterCount).toBe(0);
    expect(result.toolbarFilters).toBe("direct");
    expect(result).not.toHaveProperty("enableResponsiveColumns");
    expect(result.onRefresh).toBe(onRefresh);
    expect(model.refreshItems).not.toHaveBeenCalled();
    expect(result.onClearSelection).toBeUndefined();
  });
  it("prefers refreshItems and only clears selection when bulk actions are enabled", () => {
    const { result, model } = defaults({
      integratedToolbar: true,
      enableBulkActions: true,
      bulkOptions: { enableCsvExport: true },
    });
    expect(result.enableResponsiveColumns).toBe(true);
    expect(result.onExport).toBeTypeOf("function");
    result.onRefresh?.();
    expect(model.refreshItems).toHaveBeenCalledOnce();
    expect(model.refresh).not.toHaveBeenCalled();
    result.onClearSelection?.();
    expect(model.setSelectedItems).toHaveBeenCalledWith([]);
    const plain = defaults({ enableDensityToggle: false }).result;
    expect(plain.enableDensityToggle).toBe(false);
    expect(plain.onRefresh).toBeUndefined();
    expect(plain.onExport).toBeUndefined();
  });
});

describe("CRUD row interactions", () => {
  it("selects exclusively in operational-split before running explicit and custom callbacks", () => {
    const trace: string[] = [];
    const options = crudTableRows<Row>({
      props: {
        config: {
          ...config,
          layoutPreset: "operational-split",
          recordExperience: { registryKey: "fees" },
          onRowClick: () => trace.push("config"),
          getRowHref: () => "/config",
          customTableProps: { selectedRowId: "custom", onRowClick: () => trace.push("custom") },
        },
        onRowClick: () => trace.push("direct"),
        getRowHref: () => "/direct",
        renderDetailDrawer: () => null,
      },
      selectedRowId: "2",
      drawerItem: { id: 1 },
    });
    expect(trace).toEqual([]);
    expect(options.getRowHref?.({ id: 2 })).toBe("/direct");
    expect(options.selectedRowId).toBe("2");
    options.activate?.(
      { id: 2 },
      {
        selectRow: () => trace.push("select"),
        openRecord: () => trace.push("record"),
        openDrawer: () => trace.push("drawer"),
      },
    );
    expect(trace).toEqual(["select", "direct", "custom"]);
  });
  it("opens the record experience or drawer when not in operational-split mode", () => {
    const trace: string[] = [];
    const recordOptions = crudTableRows<Row>({
      props: {
        config: {
          ...config,
          recordExperience: { registryKey: "fees" },
        },
        onRowClick: () => trace.push("direct"),
        renderDetailDrawer: () => null,
      },
      selectedRowId: null,
      drawerItem: null,
    });
    recordOptions.activate?.(
      { id: 3 },
      {
        selectRow: () => trace.push("select"),
        openRecord: () => trace.push("record"),
        openDrawer: () => trace.push("drawer"),
      },
    );
    expect(trace).toEqual(["record", "direct"]);

    trace.length = 0;
    const drawerOptions = crudTableRows<Row>({
      props: {
        config,
        renderDetailDrawer: () => null,
      },
      selectedRowId: null,
      drawerItem: null,
    });
    drawerOptions.activate?.(
      { id: 4 },
      {
        selectRow: () => trace.push("select"),
        openRecord: () => trace.push("record"),
        openDrawer: () => trace.push("drawer"),
      },
    );
    expect(trace).toEqual(["drawer"]);
  });
  it("does not install row activation for a passive screen and preserves a zero ID", () => {
    const options = crudTableRows<Row>({ props: {}, selectedRowId: null, drawerItem: { id: 0 } });
    expect(options.activate).toBeUndefined();
    expect(options.selectedRowId).toBe("0");
  });
});
