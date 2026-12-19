import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCrudAccess } from "./useCrudAccess";

const { granted, resourcePermissions } = vi.hoisted(() => ({
  granted: new Set<string>(),
  resourcePermissions: new Set<string>(),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (code: string) => !code || resourcePermissions.has(code),
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: (code: string) => granted.has(code) }),
}));

const remove = vi.fn();
const rows = [
  { label: "injected", onClick: remove },
  { label: "marked", isDelete: true },
  { label: "edit", isEdit: true },
  { label: "export", requiredPermission: "items.export" },
  { label: "details", isView: true },
];

describe("CRUD action access", () => {
  beforeEach(() => {
    granted.clear();
    resourcePermissions.clear();
  });

  it("preserves the legacy no-resource default while checking action-specific codes", () => {
    const { result } = renderHook(() => useCrudAccess(undefined, rows, remove));
    expect(result.current.effectivePermissions).toEqual({
      canView: true,
      canCreate: true,
      canUpdate: true,
      canDelete: true,
    });
    expect(result.current.permittedRowActions?.map((a) => a.label)).toEqual([
      "injected",
      "marked",
      "edit",
      "details",
    ]);
  });

  it("evaluates explicit codes without a resource and reacts to revocation with stable config", () => {
    const config = {
      permissions: { canView: "list.read", canUpdate: "list.edit", canDelete: false },
    };
    granted.add("list.read");
    granted.add("list.edit");
    const { result, rerender } = renderHook(() => useCrudAccess(config, rows, remove));
    expect(result.current.effectivePermissions.canView).toBe(true);
    expect(result.current.permittedRowActions?.map((a) => a.label)).toEqual(["edit", "details"]);
    granted.clear();
    rerender();
    expect(result.current.effectivePermissions.canView).toBe(false);
    expect(result.current.permittedRowActions?.[0].isView).toBe(true);
    expect(result.current.permittedRowActions?.map((a) => a.label)).toEqual(["details"]);
  });

  it("resolves unspecified resource checks and gives explicit flags and codes precedence", () => {
    resourcePermissions.add("items.view");
    resourcePermissions.add("items.update");
    resourcePermissions.add("items.delete");
    const config = {
      resource: "items",
      permissions: { canCreate: true, canUpdate: false, canDelete: "special.delete" },
    };
    const { result } = renderHook(() => useCrudAccess(config, rows, remove));
    expect(result.current.effectivePermissions).toEqual({
      canView: true,
      canCreate: true,
      canUpdate: false,
      canDelete: false,
    });
    expect(result.current.showAddButton).toBe(true);
    expect(result.current.permittedRowActions?.map((a) => a.label)).toEqual(["details"]);
  });

  it("filters bulk and custom actions independently of hidden add and row controls", () => {
    const restricted = {
      label: "restricted",
      requiredPermission: "items.export",
      onClick: vi.fn(),
    };
    const open = { label: "open", onClick: vi.fn() };
    const config = {
      hideAddButton: true,
      hideActionsColumn: true,
      bulkActions: [restricted, open],
      customActions: [restricted, open],
    };
    const { result, rerender } = renderHook(
      (enabled: boolean) => useCrudAccess({ ...config, enableBulkActions: enabled }, rows, remove),
      { initialProps: false },
    );
    expect(result.current.showAddButton).toBe(false);
    expect(result.current.permittedRowActions).toBeUndefined();
    expect(result.current.permittedBulkActions).toEqual([]);
    expect(result.current.permittedCustomActions).toEqual([open]);
    rerender(true);
    expect(result.current.permittedBulkActions).toEqual([open]);
    granted.add("items.export");
    rerender(true);
    expect(result.current.permittedBulkActions).toEqual([restricted, open]);
    expect(result.current.permittedCustomActions).toEqual([restricted, open]);
  });
});

describe("record edit fallback", () => {
  it.each([false, true])(
    "checks specific permissions even when generic editing exists, hidden column=%s",
    (hidden) => {
      granted.clear();
      const edit = {
        label: "Review",
        isEdit: true,
        requiredPermission: "items.review",
        show: (row: { locked: boolean }) => !row.locked,
      };
      const { result, rerender } = renderHook(() =>
        useCrudAccess({ hideActionsColumn: hidden }, [edit], remove),
      );
      const allowed = (locked: boolean) =>
        result.current.resolveRecordEdit({ locked }, result.current.permittedRowActions, true)
          .allowed;
      expect(allowed(false)).toBe(false);
      granted.add("items.review");
      rerender();
      expect(allowed(false)).toBe(true);
      expect(allowed(true)).toBe(false);
      granted.clear();
    },
  );

  it("only permits implicit editing if the screen supports it and no edit action is configured", () => {
    const { result } = renderHook(() => useCrudAccess(undefined, [], remove));
    expect(result.current.resolveRecordEdit({}, [], true).allowed).toBe(true);
    expect(result.current.resolveRecordEdit({}, [], false).allowed).toBe(false);
  });
});
