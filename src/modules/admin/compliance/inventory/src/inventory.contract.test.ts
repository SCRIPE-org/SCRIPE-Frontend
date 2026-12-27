import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAppStore } from "@core/store/useAppStore";
import type { IApiService } from "@core/interfaces/api.interface";
import { InventoryMapper } from "./data/mappers/InventoryMapper";
import { InventoryRepository } from "./data/repositories/InventoryRepository";
import { InventoryService } from "./data/services/InventoryService";
import { INVENTORY_ENDPOINTS } from "./data/services/inventory.endpoints";
import type { UpdateDataInventoryRequest } from "./domain/entities/InventoryItem";
import { useInventoryViewModel } from "./presentation/viewmodels/useInventoryViewModel";

const { api, container } = vi.hoisted(() => ({
  api: { post: vi.fn(), put: vi.fn() },
  container: {} as { inventoryRepository: InventoryRepository },
}));

vi.mock("@modules/compliance/di", () => ({ complianceContainer: container }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn() }),
}));
vi.mock("@core/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: () => true }),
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

function openForm(restrictedFields: Record<string, string[]> = {}) {
  container.inventoryRepository = new InventoryRepository(
    new InventoryService(api as unknown as IApiService),
  );
  useAppStore.setState({ tenantCode: "tenant", restrictedFields });
  const { result } = renderHook(useInventoryViewModel);
  const config = result.current.getConfigBase();
  const services = result.current.vm as unknown as {
    create: InventoryRepository["create"];
    update: InventoryRepository["update"];
  };
  return { config, services };
}

afterEach(() => {
  vi.clearAllMocks();
  useAppStore.setState({
    tenantCode: original.tenantCode,
    restrictedFields: original.restrictedFields,
  });
});

describe("inventory HTTP writes", () => {
  it("sends the request names and keeps explicit false, without read-only metadata", async () => {
    const { services } = openForm();
    await services.create(row);
    expect(api.post).toHaveBeenCalledWith(INVENTORY_ENDPOINTS.DATA_INVENTORY, {
      ...text,
      isErasable: true,
      isExportable: false,
    });
    await services.update(row.id, {
      ...row,
      isAnonymizedOnErasure: false,
      isIncludedInExport: true,
    });
    expect(api.put).toHaveBeenCalledWith(INVENTORY_ENDPOINTS.DATA_INVENTORY_BY_ID(row.id), {
      ...text,
      isErasable: false,
      isExportable: true,
    });
  });

  it.each([
    ["ComplianceDataInventory", "ISERASABLE", "isAnonymizedOnErasure", { isExportable: false }],
    [
      "compliance_data_inventory",
      "isAnonymizedOnErasure",
      "isAnonymizedOnErasure",
      { isExportable: false },
    ],
    ["compliancedatainventory", "IsIncludedInExport", "isIncludedInExport", { isErasable: true }],
    ["compliance_data_inventory", "IsExportable", "isIncludedInExport", { isErasable: true }],
  ] as const)(
    "omits %s / %s even if a stale form supplies a value",
    async (resource, alias, key, visible) => {
      const { config, services } = openForm({ [resource]: [alias] });
      const item = InventoryMapper.toEntity(row);
      const fields =
        typeof config.editFields === "function" ? config.editFields(item) : config.editFields;
      expect(fields?.map((field) => field.name)).not.toContain(key);
      expect(config.editInitialValues?.(item)).not.toHaveProperty(key);
      expect(config.permissions?.canCreate).toBe(false);
      expect(config.permissions?.canUpdate).toBe(true);
      await services.update(item.id, row);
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
    await services.update(item.id, data);
    expect(api.put.mock.calls[0][1]).toStrictEqual({ ...text, isExportable: false });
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
    const { config, services } = openForm({
      compliance_data_inventory: ["IsExportable"],
      compliancedatainventory: ["IsErasable"],
    });
    expect(config.permissions?.canCreate).toBe(false);
    expect(config.permissions?.canUpdate).toBe(true);
    expect(config.customSubtitle).toBe("compliance.inventoryCreateRestricted");
    await services.update(row.id, row);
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
