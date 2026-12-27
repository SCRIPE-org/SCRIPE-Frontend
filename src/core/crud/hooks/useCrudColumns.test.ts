import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { encodeCustomFieldName, useCustomFieldColumns } from "../customFieldsExtension";
import { useCrudColumns } from "./useCrudColumns";

vi.mock(import("../customFieldsExtension"), async (original) => ({
  ...(await original()),
  useCustomFieldColumns: vi.fn(),
}));

const initialRestrictions = useAppStore.getState().restrictedFields;
afterEach(() => {
  cleanup();
  useAppStore.setState({ restrictedFields: initialRestrictions });
  vi.resetAllMocks();
});

describe("useCrudColumns", () => {
  it.each([true, false])(
    "distinguishes typed custom masks from native columns with opt-in %s",
    (typedCustomFieldRestrictions) => {
      vi.mocked(useCustomFieldColumns).mockReturnValue({
        columns: [
          { key: "name", label: "Custom name" },
          { key: "secret", label: "Secret" },
          { key: "visible", label: "Visible" },
        ],
        isLoading: false,
        error: null,
      });
      const { result } = renderHook(() =>
        useCrudColumns(
          {
            entityTypeKey: typedCustomFieldRestrictions
              ? "compliance.data-inventory"
              : "hrms.employee",
            resource: typedCustomFieldRestrictions ? "compliance_data_inventory" : "hrms.payroll",
            typedCustomFieldRestrictions,
            columns: [{ key: "name", label: "Native name" }],
            customTableProps: { restrictedFields: ["CF:Name", "secret"] },
          },
          undefined,
          [{ id: "a" }],
        ),
      );
      expect(result.current.columns.map((column) => column.label)).toEqual(
        typedCustomFieldRestrictions
          ? ["Native name", "Visible"]
          : ["Native name", "Custom name", "Visible"],
      );
    },
  );

  it("uses live screen restrictions for aliases and custom keys alongside explicit table limits", () => {
    const custom = [
      { key: "bonus", label: "Bonus" },
      { key: encodeCustomFieldName("internal"), label: "Internal" },
      { key: "region", label: "المنطقة" },
    ];
    vi.mocked(useCustomFieldColumns).mockReturnValue({
      columns: custom,
      isLoading: false,
      error: null,
    });
    const config = {
      resource: "hrms.payroll",
      entityTypeKey: "employee",
      columns: [
        { key: "name", label: "الاسم" },
        { key: "amount", fieldKey: "salary", label: "Salary" },
        { key: "private.note", label: "Note" },
      ],
      customTableProps: { restrictedFields: ["INTERNAL", "private"] },
    };
    const { result } = renderHook(() =>
      useCrudColumns(
        config,
        [{ key: "legacy", label: "Legacy" }],
        [{ id: "a" }, null, { id: "" }, { id: 5 }, { id: "b" }],
      ),
    );
    expect(useCustomFieldColumns).toHaveBeenLastCalledWith("employee", ["a", "b"]);
    const keys = () => result.current.columns.map((column) => column.key);
    expect(keys()).toEqual(["name", "amount", "bonus", "region"]);
    expect(result.current.isFieldRestricted("internal")).toBe(false);
    expect(result.current.effectiveIsFieldRestricted("internal")).toBe(true);
    act(() => useAppStore.setState({ restrictedFields: { "hrms.payroll": ["Salary", "BONUS"] } }));
    expect(keys()).toEqual(["name", "region"]);
    act(() => useAppStore.setState({ restrictedFields: { other: ["Salary", "BONUS"] } }));
    expect(keys()).toEqual(["name", "amount", "bonus", "region"]);
  });

  it("keeps derived legacy columns stable when pages empty or change", () => {
    vi.mocked(useCustomFieldColumns).mockReturnValue({
      columns: [],
      isLoading: false,
      error: null,
    });
    const legacy = [{ key: "description", label: "Description", render: () => "وصف" }];
    const { result, rerender } = renderHook(
      (items: { id: string }[]) => useCrudColumns(undefined, legacy, items),
      { initialProps: [{ id: "a" }] },
    );
    const previous = result.current.columns;
    expect(previous).toEqual(legacy);
    rerender([]);
    expect(result.current.columns).toBe(previous);
    expect(useCustomFieldColumns).toHaveBeenLastCalledWith(undefined, []);
  });
});
