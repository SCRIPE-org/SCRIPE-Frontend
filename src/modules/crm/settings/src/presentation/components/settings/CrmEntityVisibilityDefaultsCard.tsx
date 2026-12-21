"use client";

import { ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { CrmEntitySearchSelect } from "@modules/crm/shared";
import type { CrmSettingsCardModel } from "../../viewmodels/useCrmSettingsViewModel";

/** Props for `CrmEntityVisibilityDefaultsCard`. */
export interface CrmEntityVisibilityDefaultsCardProps {
  settings: CrmSettingsCardModel;
}

const STANDARD_OWD_OPTIONS = [
  { value: "own", labelKey: "crm.settings.visibilityDefaults.scopes.own" },
  { value: "team", labelKey: "crm.settings.visibilityDefaults.scopes.team" },
  { value: "tenant_all", labelKey: "crm.settings.visibilityDefaults.scopes.tenant_all" },
] as const;

const ACTIVITY_OWD_OPTIONS = [
  {
    value: "parent_inherited",
    labelKey: "crm.settings.visibilityDefaults.scopes.parent_inherited",
  },
  { value: "own", labelKey: "crm.settings.visibilityDefaults.scopes.own" },
  { value: "team", labelKey: "crm.settings.visibilityDefaults.scopes.team" },
  { value: "tenant_all", labelKey: "crm.settings.visibilityDefaults.scopes.tenant_all" },
] as const;

/**
 * Organization-Wide Default (OWD) record visibility matrix for CRM entities.
 * Governs baseline visibility when a role permission does not specify an explicit RecordScope.
 */
export function CrmEntityVisibilityDefaultsCard({
  settings,
}: CrmEntityVisibilityDefaultsCardProps) {
  const { t } = useI18n();

  const entityRows: Array<{
    key:
      | "leadVisibilityDefault"
      | "opportunityVisibilityDefault"
      | "accountVisibilityDefault"
      | "contactVisibilityDefault"
      | "activityVisibilityDefault";
    labelKey: string;
    options: ReadonlyArray<{ value: string; labelKey: string }>;
  }> = [
    {
      key: "leadVisibilityDefault",
      labelKey: "crm.settings.visibilityDefaults.entities.leads",
      options: STANDARD_OWD_OPTIONS,
    },
    {
      key: "opportunityVisibilityDefault",
      labelKey: "crm.settings.visibilityDefaults.entities.opportunities",
      options: STANDARD_OWD_OPTIONS,
    },
    {
      key: "accountVisibilityDefault",
      labelKey: "crm.settings.visibilityDefaults.entities.accounts",
      options: STANDARD_OWD_OPTIONS,
    },
    {
      key: "contactVisibilityDefault",
      labelKey: "crm.settings.visibilityDefaults.entities.contacts",
      options: STANDARD_OWD_OPTIONS,
    },
    {
      key: "activityVisibilityDefault",
      labelKey: "crm.settings.visibilityDefaults.entities.activities",
      options: ACTIVITY_OWD_OPTIONS,
    },
  ];

  return (
    <Card
      className="border-nx-line bg-nx-surface shadow-none"
      data-testid="crm-entity-visibility-defaults-card"
    >
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-nx-accent shrink-0" />
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("crm.settings.visibilityDefaults.title")}
            </CardTitle>
          </div>
          <Badge
            variant="outline"
            className="text-[11px] border-nx-line bg-nx-raised text-nx-ink-2"
          >
            {t("crm.settings.visibilityDefaults.badge")}
          </Badge>
        </div>
        <CardDescription className="text-xs text-nx-ink-2">
          {t("crm.settings.visibilityDefaults.subtitle")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {entityRows.map((row) => (
            <div key={row.key} className="space-y-1.5">
              <Label htmlFor={`crm-owd-${row.key}`} className="text-xs font-medium text-nx-ink">
                {t(row.labelKey)}
              </Label>
              <Select
                value={settings[row.key]}
                onValueChange={(value) => settings.updateSettings({ [row.key]: value })}
              >
                <SelectTrigger
                  id={`crm-owd-${row.key}`}
                  data-testid={`crm-owd-${row.key}`}
                  className="h-9 text-xs border-nx-line bg-nx-raised text-nx-ink"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {row.options.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {t(opt.labelKey)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}

          <div className="space-y-1.5">
            <Label
              id="crm-owd-default-inbound-team-label"
              htmlFor="crm-owd-default-inbound-team"
              className="text-xs font-medium text-nx-ink"
            >
              {t("crm.settings.visibilityDefaults.defaultInboundTeamLabel")}
            </Label>
            <CrmEntitySearchSelect
              id="crm-owd-default-inbound-team"
              data-testid="crm-owd-default-inbound-team"
              aria-labelledby="crm-owd-default-inbound-team-label"
              entityKind="team"
              value={settings.defaultInboundTeamId ?? ""}
              onChange={(val) =>
                settings.updateSettings({ defaultInboundTeamId: val ? val : null })
              }
              placeholder={t("crm.settings.visibilityDefaults.defaultInboundTeamPlaceholder")}
              allowClear
            />
          </div>
        </div>
        <p className="text-[11px] text-nx-ink-3 border-t border-nx-line pt-3">
          {t("crm.settings.visibilityDefaults.note")}
        </p>
      </CardContent>
    </Card>
  );
}
