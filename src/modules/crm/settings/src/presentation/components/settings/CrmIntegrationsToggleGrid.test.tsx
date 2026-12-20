import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrmSettingsMapper } from "../../../data/mappers/CrmSettingsMapper";
import type { CrmSettingsCardModel } from "../../viewmodels/useCrmSettingsViewModel";
import { CrmIntegrationsToggleGrid } from "./CrmIntegrationsToggleGrid";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

describe("CRM SportsCore capability gating", () => {
  it("preserves server isSportsCoreAvailable boolean in CrmSettingsMapper", () => {
    const entityDisabled = CrmSettingsMapper.toEntity({
      effectiveBaseCurrencyCode: "SAR",
      isSportsCoreAvailable: false,
    });
    expect(entityDisabled.isSportsCoreAvailable).toBe(false);

    const entityEnabled = CrmSettingsMapper.toEntity({
      effectiveBaseCurrencyCode: "SAR",
      isSportsCoreAvailable: true,
    });
    expect(entityEnabled.isSportsCoreAvailable).toBe(true);
  });

  it("hides Venue/Academy commercial toggle and renders disclosure when isSportsCoreAvailable is false", () => {
    const baseSettings = {
      enableCatalogPricingQuoteHandoff: true,
      enableVenueAcademyCommercialHandoff: true,
      autoCreateWorkItemsOnStageMove: true,
      autoSyncPartyKernelOnConvert: true,
      isSportsCoreAvailable: false,
      updateSettings: vi.fn(),
    } as unknown as CrmSettingsCardModel;

    render(<CrmIntegrationsToggleGrid t={(k) => k} settings={baseSettings} />);

    expect(screen.getByTestId("crm-settings-sports-disabled-notice")).toBeInTheDocument();
    expect(
      screen.queryByLabelText("crm.settings.integrations.venueAcademyTitle"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByLabelText("crm.settings.integrations.workManagementTitle"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("crm.settings.integrations.partyKernelTitle")).toBeInTheDocument();
  });
});
