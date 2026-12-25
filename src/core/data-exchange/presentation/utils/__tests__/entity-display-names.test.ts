import { beforeEach, describe, expect, it } from "vitest";
import {
  clearEntityDisplayNameCache,
  getEntityDisplayName,
  registerEntityDisplayName,
  registerEntityDisplayNames,
} from "../entity-display-names";
import type {
  DataExchangeDescriptorResponseDto,
  DataExchangeEntitySummaryDto,
} from "../../../domain/types";

describe("getEntityDisplayName", () => {
  beforeEach(() => {
    clearEntityDisplayNameCache();
  });
  const mockT = (key: string) => {
    const dict: Record<string, string> = {
      "dataExchange.entities.crm.lead": "Leads",
      "dataExchange.entities.crm.opportunity": "Opportunities",
      "dataExchange.entities.crm.account": "Accounts",
      "dataExchange.entities.contacts.person": "Persons",
    };
    return dict[key] || key;
  };

  const mockTAr = (key: string) => {
    const dict: Record<string, string> = {
      "dataExchange.entities.contacts.person": "الأفراد",
    };
    return dict[key] || key;
  };

  it("prefers descriptor display names when provided", () => {
    const descriptor: DataExchangeDescriptorResponseDto = {
      descriptor: {
        entityKey: "crm.lead",
        owningModule: "CRM",
        displayNameEn: "Custom Lead Name",
        displayNameAr: "اسم العميل المخصص",
        descriptionEn: "Lead entity",
        descriptionAr: "كيان العميل المحتمل",
        requiredFeatureKey: "CRM.Leads",
        moduleImportFeatureKey: "CRM.DataImport",
        requiredImportPermission: "CRM.Leads.Import",
        requiredExportPermission: "CRM.Leads.Export",
        requiredCreatePermission: "CRM.Leads.Create",
        requiredUpdatePermission: "CRM.Leads.Update",
        requiredViewPermission: "CRM.Leads.View",
        supportsBulkAutoCreateLookup: true,
        supportsIdentityOnboardingModes: false,
        supportedModes: ["Insert", "Upsert"],
        parentEntityKeys: [],
        columns: [],
      },
      isQuotaEnforced: false,
      quotaRemainingSlots: null,
      quotaMaxLimit: null,
      quotaUsed: null,
      quotaReserved: null,
      isImportFeatureEnabled: true,
      isExportFeatureEnabled: true,
      canImport: true,
      canExport: true,
      restrictedFieldKeys: [],
    };

    expect(getEntityDisplayName("crm.lead", mockT, false, descriptor)).toBe("Custom Lead Name");
    expect(getEntityDisplayName("crm.lead", mockT, true, descriptor)).toBe("اسم العميل المخصص");
  });

  it("prefers entitySummary dynamic display names when passed directly", () => {
    const summary: DataExchangeEntitySummaryDto = {
      entityKey: "crm.account",
      owningModule: "CRM",
      displayNameEn: "Enterprise Accounts",
      displayNameAr: "حسابات المؤسسات",
      descriptionEn: "Corporate accounts",
      descriptionAr: "حسابات الشركات الكبرى",
      supportsBulkAutoCreateLookup: true,
      supportsIdentityOnboardingModes: false,
      supportedModes: ["Insert", "Upsert"],
      parentEntityKeys: [],
      isImportFeatureEnabled: true,
      isExportFeatureEnabled: true,
      canImport: true,
      canExport: true,
    };

    // Both (entityKey, summary, isAr) and (entityKey, mockT, isAr, summary)
    expect(getEntityDisplayName("crm.account", summary, false)).toBe("Enterprise Accounts");
    expect(getEntityDisplayName("crm.account", summary, true)).toBe("حسابات المؤسسات");
    expect(getEntityDisplayName("crm.account", mockT, false, summary)).toBe("Enterprise Accounts");
    expect(getEntityDisplayName("crm.account", mockT, true, summary)).toBe("حسابات المؤسسات");
  });

  it("falls back to localized translation or known entity mapping when descriptor is absent", () => {
    expect(getEntityDisplayName("crm.lead", mockT, false, null)).toBe("Leads");
    expect(getEntityDisplayName("crm.opportunity", mockT, false, null)).toBe("Opportunities");
    expect(getEntityDisplayName("contacts.person", mockT, false, null)).toBe("Persons");
    expect(getEntityDisplayName("contacts.person", mockTAr, true, null)).toBe("الأفراد");
  });

  it("cleans unmapped dotted key to readable capitalized name", () => {
    expect(getEntityDisplayName("sports.custom-athlete", mockT, false, null)).toBe(
      "Custom Athlete",
    );
  });

  it("consults runtime catalog metadata registry when descriptor is not passed", () => {
    registerEntityDisplayName("crm.activity", "Customer Activities", "أنشطة العملاء");

    expect(getEntityDisplayName("crm.activity", null, false)).toBe("Customer Activities");
    expect(getEntityDisplayName("crm.activity", null, true)).toBe("أنشطة العملاء");
  });

  it("supports bulk registration and clearing of runtime catalog names", () => {
    registerEntityDisplayNames([
      {
        entityKey: "contacts.person",
        displayNameEn: "Global Individuals",
        displayNameAr: "أفراد عالميون",
      },
      {
        entityKey: "identity.customer-account",
        displayNameEn: "Platform Accounts",
        displayNameAr: "حسابات المنصة",
      },
    ]);

    expect(getEntityDisplayName("contacts.person", null, false)).toBe("Global Individuals");
    expect(getEntityDisplayName("identity.customer-account", null, true)).toBe("حسابات المنصة");

    clearEntityDisplayNameCache();

    // After clearing cache, falls back to t(...) or capitalized name
    expect(getEntityDisplayName("contacts.person", mockT, false)).toBe("Persons");
    expect(getEntityDisplayName("identity.customer-account", null, false)).toBe("Customer Account");
  });
});
