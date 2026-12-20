import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook } from "@testing-library/react";
import type { FieldConfig } from "@core/ui/forms/generic-form";
import { encodeCustomFieldName, useCustomFieldsFormFields } from "../customFieldsExtension";
import { useCrudFormFields } from "./useCrudFormFields";

vi.mock(import("../customFieldsExtension"), async (original) => ({
  ...(await original()),
  useCustomFieldsFormFields: vi.fn(),
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

type Row = { id: string; field: string };
const edit = { id: "1", field: "name" };
const view = { id: "2", field: "region" };
const text = (name: string): FieldConfig => ({ name, label: name, type: "text" });
const options = {
  hostRecord: null,
  intent: "view" as const,
  isFieldRestricted: (key: string) => key === "private",
  effectiveIsFieldRestricted: (key: string) => key === "hidden",
};
function discover(extra = false) {
  vi.mocked(useCustomFieldsFormFields).mockImplementation((entity, id) => ({
    fieldConfigs: entity
      ? [
          text(encodeCustomFieldName(id ?? "create")),
          text(encodeCustomFieldName("private")),
          ...(extra ? [text(encodeCustomFieldName("new"))] : []),
        ]
      : [],
    isLoading: false,
    isReady: true,
    hasSettled: true,
    error: null,
    refetch: vi.fn(),
  }));
}
const names = (fields: FieldConfig[]) => fields.map((field) => field.name);

describe("CRUD field composition", () => {
  it("keeps viewed field definitions and custom values bound to the same record while switching rows", () => {
    discover();
    const editFields = vi.fn((row: Row) => [text(row.field), text("private")]);
    const config = { entityTypeKey: "person", editFields };
    const { result, rerender } = renderHook(
      (item: Row | null) =>
        useCrudFormFields<Row>({
          ...options,
          config,
          model: {
            editingItem: edit,
            isEditModalOpen: true,
            viewItem: item,
            viewModalOpen: !!item,
          },
        }),
      { initialProps: view as Row | null },
    );
    expect(names(result.current.dialogFields.editFieldsWithCustom)).toEqual([
      "name",
      encodeCustomFieldName("1"),
    ]);
    expect(names(result.current.dialogFields.viewFieldsWithCustom)).toEqual([
      "region",
      encodeCustomFieldName("2"),
    ]);
    rerender({ id: "3", field: "phone" });
    expect(names(result.current.dialogFields.viewFieldsWithCustom)).toEqual([
      "phone",
      encodeCustomFieldName("3"),
    ]);
    rerender(null);
    expect(result.current.dialogFields.viewFieldsWithCustom).toEqual([]);
    expect(editFields.mock.calls.every(([item]) => Boolean(item))).toBe(true);
  });
  it("keeps the edit key stable for new custom fields and changes it for a new record", () => {
    discover();
    const config = { entityTypeKey: "person", editFields: [text("name")] };
    const { result, rerender } = renderHook(
      (item: Row) =>
        useCrudFormFields<Row>({
          ...options,
          config,
          model: { editingItem: item, isEditModalOpen: true },
        }),
      { initialProps: edit },
    );
    const key = result.current.dialogFields.editFormKey;
    discover(true);
    rerender(edit);
    expect(result.current.dialogFields.editFormKey).toBe(key);
    expect(names(result.current.dialogFields.editFieldsWithCustom)).toContain(
      encodeCustomFieldName("new"),
    );
    rerender(view);
    expect(result.current.dialogFields.editFormKey).not.toBe(key);
  });
  it("enforces both restriction sources in the record host and keeps the dialog policy separate", () => {
    discover();
    const config = {
      entityTypeKey: "person",
      editFields: [text("name"), text("hidden"), text("private")],
    };
    const { result } = renderHook(() =>
      useCrudFormFields<Row>({ ...options, config, hostRecord: view, model: {} }),
    );
    expect(names(result.current.resolveHostFields(view, "view"))).toEqual([
      "name",
      encodeCustomFieldName("2"),
    ]);
    expect(names(result.current.dialogFields.editFieldsWithCustom)).toEqual(["name", "hidden"]);
  });
  it("retains direct create props as the edit fallback for legacy callers", () => {
    discover();
    const { result } = renderHook(() =>
      useCrudFormFields<Row>({
        ...options,
        model: {},
        config: { createFields: [text("configured")] },
        propCreateFields: [text("legacy")],
      }),
    );
    expect(names(result.current.dialogFields.createFieldsWithCustom)).toEqual(["configured"]);
    expect(names(result.current.dialogFields.editFieldsWithCustom)).toEqual(["legacy"]);
  });
});
