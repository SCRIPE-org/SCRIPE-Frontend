import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { prepareCrudSubmission } from "@core/crud/prepareCrudSubmission";
import { useAppStore } from "@core/store/useAppStore";
import type { IApiService } from "@core/interfaces/api.interface";
import { InventoryMapper } from "./data/mappers/InventoryMapper";
import { InventoryRepository } from "./data/repositories/InventoryRepository";
import { InventoryService } from "./data/services/InventoryService";
import { INVENTORY_ENDPOINTS } from "./data/services/inventory.endpoints";
import type { UpdateDataInventoryRequest } from "./domain/entities/InventoryItem";
import { useInventoryViewModel } from "./presentation/viewmodels/useInventoryViewModel";

const { api, container, hasPermission } = vi.hoisted(() => ({
  hasPermission: vi.fn(() => true),
  api: { post: vi.fn(), put: vi.fn() },
  container: {} as { inventoryRepository: InventoryRepository },
}));

vi.mock("@modules/compliance/di", () => ({ complianceContainer: container }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn() }),
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission }),
}));
vi.mock("@core/crud/hooks/useCrudViewModel", () => ({
  useCrudViewModel: (_key: unknown, services: unknown) => services,
}));

const text = {
  moduleName: "CRM",
  entityName: "Contact",
  fieldName: "Email",
  dataCategory: "Contact",
  legalBasis: "Consent",
};
const row = {
  ...text,
  id: "opaque-id",
  isAnonymizedOnErasure: true,
  isIncludedInExport: false,
  isGlobal: false,
  isActive: true,
};
const original = useAppStore.getState();

function openForm(restrictedFields: Record<string, string[]> = {}, tenantCode = "tenant") {
  container.inventoryRepository = new InventoryRepository(
    new InventoryService(api as unknown as IApiService),
  );
  useAppStore.setState({ tenantCode, restrictedFields });
  const { result } = renderHook(useInventoryViewModel);
  const config = result.current.getConfigBase();
  const services = result.current.vm as unknown as {
    create: InventoryRepository["create"];
    update: InventoryRepository["update"];
  };
  const initial = (source = row) =>
    config.editInitialValues?.(InventoryMapper.toEntity(source)) as UpdateDataInventoryRequest;
  return { config, services, initial };
}

afterEach(() => {
  vi.clearAllMocks();
  hasPermission.mockReturnValue(true);
  useAppStore.setState({
    tenantCode: original.tenantCode,
    restrictedFields: original.restrictedFields,
  });
});

describe("inventory HTTP writes", () => {
  it("sends the request names and keeps explicit false, without read-only metadata", async () => {
    const { services, initial } = openForm();
    await services.create(row);
    expect(api.post).toHaveBeenCalledWith(INVENTORY_ENDPOINTS.DATA_INVENTORY, {
      ...text,
      isErasable: true,
      isExportable: false,
    });
    await services.update(row.id, {
      ...initial(),
      isAnonymizedOnErasure: false,
      isIncludedInExport: true,
    });
    expect(api.put).toHaveBeenCalledWith(INVENTORY_ENDPOINTS.DATA_INVENTORY_BY_ID(row.id), {
      ...text,
      isErasable: false,
      isExportable: true,
    });
  });

  it.each([true, false])(
    "omits both untouched flags after a refresh (export %s)",
    async (exported) => {
      const { services, initial } = openForm();
      const draft = initial({
        ...row,
        isIncludedInExport: exported,
        isAnonymizedOnErasure: !exported,
      });
      // A list refresh may supply the other editor's values while the form stays open.
      initial({ ...row, isIncludedInExport: !exported, isAnonymizedOnErasure: exported });
      const { entityData } = prepareCrudSubmission(
        { ...draft, fieldName: "Phone" },
        () => false,
        true,
      );
      await services.update(row.id, entityData as UpdateDataInventoryRequest);
      expect(api.put.mock.calls[0][1]).toStrictEqual({ ...text, fieldName: "Phone" });
    },
  );

  it.each([true, false])("submits only the changed flag, including %s", async (value) => {
    const { services, initial } = openForm();
    const source = { ...row, isIncludedInExport: !value, isAnonymizedOnErasure: !value };
    await services.update(row.id, { ...initial(source), isIncludedInExport: value });
    await services.update(row.id, { ...initial(source), isAnonymizedOnErasure: value });
    expect(api.put.mock.calls[0][1]).toStrictEqual({ ...text, isExportable: value });
    expect(api.put.mock.calls[1][1]).toStrictEqual({ ...text, isErasable: value });
  });

  it("retries a rejected metadata save but does not replay it after custom-field failure", async () => {
    const { services, initial } = openForm();
    const opened = initial();
    const change = { ...opened, isIncludedInExport: true, isAnonymizedOnErasure: false };
    api.put.mockRejectedValueOnce(new Error("metadata failed"));
    await expect(services.update(row.id, change)).rejects.toThrow("metadata failed");
    await services.update(row.id, change);
    // The metadata succeeded, but a subsequent custom-field error kept the same form open.
    await services.update(row.id, { ...change, fieldName: "Phone" });
    await services.update(row.id, opened);
    expect(api.put.mock.calls.map(([, body]) => body)).toStrictEqual([
      { ...text, isExportable: true, isErasable: false },
      { ...text, isExportable: true, isErasable: false },
      { ...text, fieldName: "Phone" },
      { ...text, isExportable: false, isErasable: true },
    ]);
  });

  it("honors tightened flag restrictions on a form opened before the policy change", async () => {
    const draft = openForm().initial();
    const { services } = openForm({ compliance_data_inventory: ["IsExportable", "IsErasable"] });
    await services.update(row.id, {
      ...draft,
      isIncludedInExport: true,
      isAnonymizedOnErasure: false,
    });
    expect(api.put.mock.calls[0][1]).toStrictEqual(text);
  });

  it("refuses a save after manage permission is revoked", async () => {
    const { services, initial } = openForm();
    const draft = initial();
    hasPermission.mockReturnValue(false);
    await expect(services.update(row.id, draft)).rejects.toThrow("common.stale");
    expect(api.put).not.toHaveBeenCalled();
  });

  it("rejects stale forms with a missing or mismatched record or tenant snapshot", async () => {
    const { services, initial } = openForm();
    const draft = { ...initial(), isIncludedInExport: true, isAnonymizedOnErasure: false };
    await expect(services.update("another-id", draft)).rejects.toThrow("common.stale");
    await expect(services.update(row.id, row)).rejects.toThrow("common.stale");
    const otherTenant = openForm({}, "another-tenant");
    await expect(otherTenant.services.update(row.id, draft)).rejects.toThrow("common.stale");
    expect(api.put).not.toHaveBeenCalled();
  });

  it.each([
    ["ComplianceDataInventory", "ISERASABLE", "isAnonymizedOnErasure", { isExportable: true }],
    [
      "compliance_data_inventory",
      "isAnonymizedOnErasure",
      "isAnonymizedOnErasure",
      { isExportable: true },
    ],
    ["compliancedatainventory", "IsIncludedInExport", "isIncludedInExport", { isErasable: false }],
    ["compliance_data_inventory", "IsExportable", "isIncludedInExport", { isErasable: false }],
  ] as const)(
    "omits %s / %s even if a stale form supplies a value",
    async (resource, alias, key, visible) => {
      const { config, services, initial } = openForm({ [resource]: [alias] });
      const item = InventoryMapper.toEntity(row);
      const fields =
        typeof config.editFields === "function" ? config.editFields(item) : config.editFields;
      expect(fields?.map((field) => field.name)).not.toContain(key);
      expect(config.editInitialValues?.(item)).not.toHaveProperty(key);
      expect(config.permissions?.canCreate).toBe(false);
      expect(config.permissions?.canUpdate).toBe(true);
      await services.update(item.id, {
        ...initial(),
        isAnonymizedOnErasure: false,
        isIncludedInExport: true,
      });
      expect(api.put.mock.calls[0][1]).toStrictEqual({ ...text, ...visible });
    },
  );

  it.each([null, undefined])("keeps a %s projected flag unknown until saved", async (value) => {
    const { config, services } = openForm();
    const item = InventoryMapper.toEntity({ ...row, isAnonymizedOnErasure: value });
    expect(item.isAnonymizedOnErasure).toBeUndefined();
    const fields =
      typeof config.editFields === "function" ? config.editFields(item) : config.editFields;
    expect(fields?.map((field) => field.name)).not.toContain("isAnonymizedOnErasure");
    const data = config.editInitialValues?.(item) as UpdateDataInventoryRequest;
    await services.update(item.id, { ...data, isAnonymizedOnErasure: false });
    expect(api.put.mock.calls[0][1]).toStrictEqual(text);
  });

  it.each(["compliance_data_inventory", "ComplianceDataInventory", "compliance"])(
    "retains %s typed restrictions without blocking same-named inventory metadata",
    (resource) => {
      const { config } = openForm({ [resource]: [" CF: FieldName ", "AuditNote"] });
      expect(config.typedCustomFieldRestrictions).toBe(true);
      expect(config.customTableProps?.restrictedFields).toEqual(["cf:fieldname", "auditnote"]);
      expect(config.permissions?.canCreate).toBe(true);
      expect(config.permissions?.canUpdate).toBe(true);
    },
  );

  it("combines legacy and current keys without granting creation or writing hidden flags", async () => {
    const { config, services, initial } = openForm({
      compliance_data_inventory: ["IsExportable"],
      compliancedatainventory: ["IsErasable"],
    });
    expect(config.permissions?.canCreate).toBe(false);
    expect(config.permissions?.canUpdate).toBe(true);
    expect(config.customSubtitle).toBe("compliance.inventoryCreateRestricted");
    const draft = initial();
    expect(draft).toMatchObject({ initialFlags: { id: row.id, tenantCode: "tenant" } });
    expect(draft).not.toHaveProperty("initialFlags.isIncludedInExport");
    expect(draft).not.toHaveProperty("initialFlags.isAnonymizedOnErasure");
    await services.update(row.id, { ...draft, ...row });
    expect(api.put.mock.calls[0][1]).toStrictEqual(text);
  });

  it.each(["Category", "DATAcategory", "LegalBasis"])(
    "disables writes when %s is required but hidden",
    (name) => {
      const { config } = openForm({ compliance_data_inventory: [name] });
      expect(config.permissions?.canCreate).toBe(false);
      expect(config.permissions?.canUpdate).toBe(false);
      expect(config.customSubtitle).toBe("compliance.inventoryWriteRestricted");
      expect(config.customTableProps?.restrictedFields).toContain(
        name === "LegalBasis" ? "legalbasis" : "datacategory",
      );
    },
  );
});
