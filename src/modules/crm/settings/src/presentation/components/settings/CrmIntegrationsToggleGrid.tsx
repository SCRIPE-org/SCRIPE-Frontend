"use client";

import { Info } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";
import { useNavigationFeatureEnabled } from "@core/navigation/presentation/hooks/useNavigationFeatureEnabled";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import type { CrmSettingsCardModel } from "../../viewmodels/useCrmSettingsViewModel";

/** Props for `CrmIntegrationsToggleGrid`. */
export interface CrmIntegrationsToggleGridProps {
  t: (key: string) => string;
  settings: CrmSettingsCardModel;
}

/** Renders cross-module CRM integration toggles gated by tenant capability availability. */
export function CrmIntegrationsToggleGrid({ t, settings }: CrmIntegrationsToggleGridProps) {
  const routesLoaded = useNavigationStore((state) => state.routesLoaded);
  const navVenueEnabled = useNavigationFeatureEnabled({
    workspaceKey: "venue",
    featureFlag: "Venue.Enabled",
    routePrefixes: ["/venue"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const navAcademyEnabled = useNavigationFeatureEnabled({
    workspaceKey: "academy",
    featureFlag: "Academy.Enabled",
    routePrefixes: ["/academy"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const navCatalogEnabled = useNavigationFeatureEnabled({
    workspaceKey: "catalog-pricing",
    featureFlag: "CatalogPricing.Enabled",
    routePrefixes: ["/catalog-pricing"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });

  const isSportsCoreAvailable = settings.isSportsCoreAvailable ?? true;
  const venueAcademyAvailable =
    isSportsCoreAvailable && (routesLoaded ? navVenueEnabled || navAcademyEnabled : true);
  const catalogPricingAvailable = routesLoaded ? navCatalogEnabled : true;

  const toggles: Array<{
    id: string;
    visible: boolean;
    checked: boolean;
    titleKey: string;
    descKey: string;
    onChange: (checked: boolean) => void;
  }> = [
    {
      id: "crm-int-catalog",
      visible: catalogPricingAvailable,
      checked: settings.enableCatalogPricingQuoteHandoff,
      titleKey: "crm.settings.integrations.catalogPricingTitle",
      descKey: "crm.settings.integrations.catalogPricingDesc",
      onChange: (c) => settings.updateSettings({ enableCatalogPricingQuoteHandoff: c }),
    },
    {
      id: "crm-int-venue",
      visible: venueAcademyAvailable,
      checked: settings.enableVenueAcademyCommercialHandoff,
      titleKey: "crm.settings.integrations.venueAcademyTitle",
      descKey: "crm.settings.integrations.venueAcademyDesc",
      onChange: (c) => settings.updateSettings({ enableVenueAcademyCommercialHandoff: c }),
    },
    {
      id: "crm-int-work",
      visible: true,
      checked: settings.autoCreateWorkItemsOnStageMove,
      titleKey: "crm.settings.integrations.workManagementTitle",
      descKey: "crm.settings.integrations.workManagementDesc",
      onChange: (c) => settings.updateSettings({ autoCreateWorkItemsOnStageMove: c }),
    },
    {
      id: "crm-int-party",
      visible: true,
      checked: settings.autoSyncPartyKernelOnConvert,
      titleKey: "crm.settings.integrations.partyKernelTitle",
      descKey: "crm.settings.integrations.partyKernelDesc",
      onChange: (c) => settings.updateSettings({ autoSyncPartyKernelOnConvert: c }),
    },
  ];

  const visibleToggles = toggles.filter((item) => item.visible);

  return (
    <div className="space-y-3">
      {!venueAcademyAvailable && (
        <Alert data-testid="crm-settings-sports-disabled-notice">
          <Info className="size-4 text-nx-ink-2" />
          <AlertDescription className="text-xs text-nx-ink-2">
            {t("crm.settings.integrations.sportsDisabledNotice")}
          </AlertDescription>
        </Alert>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {visibleToggles.map((item) => (
          <div
            key={item.id}
            className="rounded-nx-md border border-nx-line bg-nx-ground p-3.5 flex items-start gap-3"
          >
            <Checkbox
              id={item.id}
              checked={item.checked}
              onCheckedChange={(c) => item.onChange(Boolean(c))}
              className="mt-0.5"
            />
            <div className="space-y-0.5">
              <Label htmlFor={item.id} className="text-xs font-semibold text-nx-ink cursor-pointer">
                {t(item.titleKey)}
              </Label>
              <p className="text-[11px] text-nx-ink-3">{t(item.descKey)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
