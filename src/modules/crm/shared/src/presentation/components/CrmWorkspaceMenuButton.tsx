"use client";

import { useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { Coins, HelpCircle, SlidersHorizontal } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { Button } from "@core/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { CRM_PERMISSIONS } from "../../constants/permission-constants";
import { CRM_CURRENCY_OPTIONS } from "../../constants/crmCurrencyConstants";
import { useCrmCurrency } from "../viewmodels/useCrmCurrency";
import { CrmSmartGuideModal } from "./CrmSmartGuideModal";

/**
 * Compact header popover trigger housing CRM reporting currency, PBAC-gated settings quick-jump,
 * and Smart Guide launcher without consuming above-the-fold vertical space.
 */
export function CrmWorkspaceMenuButton() {
  const router = useRouter();
  const { t, language } = useI18n();
  const isRtl = language === "ar";
  const canManageSettings = usePermission(CRM_PERMISSIONS.SETTINGS_MANAGE);
  const { baseCurrency, setBaseCurrency } = useCrmCurrency();
  const [open, setOpen] = useState(false);
  const [smartGuideOpen, setSmartGuideOpen] = useState(false);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="crm-workspace-menu-trigger"
            aria-label={t("crm.toolbar.workspacePreferences", {
              defaultValue: "Workspace preferences",
            })}
            title={t("crm.toolbar.currencyTooltip")}
            className="h-8 gap-1.5 border-nx-line bg-nx-surface px-2.5 text-xs font-medium text-nx-ink-2 hover:bg-nx-raised hover:text-nx-ink shrink-0"
          >
            <Coins className="size-3.5 text-nx-accent" aria-hidden="true" />
            <span dir="ltr" className="font-mono text-[11px] font-semibold text-nx-ink">
              {baseCurrency}
            </span>
            <SlidersHorizontal className="size-3 text-nx-ink-3" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" dir={isRtl ? "rtl" : "ltr"} className="w-72 p-3 space-y-3">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("crm.toolbar.currencyLabel")}
            </span>
            <Select
              dir={isRtl ? "rtl" : "ltr"}
              value={baseCurrency}
              onValueChange={setBaseCurrency}
            >
              <SelectTrigger
                data-testid="crm-global-currency-select"
                aria-label={t("crm.toolbar.currencyTooltip")}
                className="h-8 text-xs bg-nx-surface border-nx-line"
              >
                <SelectValue placeholder={baseCurrency} />
              </SelectTrigger>
              <SelectContent>
                {CRM_CURRENCY_OPTIONS.map((curr) => (
                  <SelectItem key={curr.code} value={curr.code}>
                    <span dir="ltr" className="inline-flex items-center gap-1.5 font-mono text-xs">
                      <span>{curr.code}</span>
                      <span className="font-sans text-nx-ink-2">
                        (<span dir="auto">{curr.symbol}</span>)
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {canManageSettings && (
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("crm.toolbar.quickSettingsPlaceholder")}
              </span>
              <Select
                onValueChange={(tabKey) => {
                  setOpen(false);
                  router.push(`/crm/settings?tab=${tabKey}`);
                }}
              >
                <SelectTrigger
                  data-testid="crm-header-settings-quickjump"
                  className="h-8 text-xs bg-nx-surface border-nx-line"
                >
                  <SelectValue placeholder={t("crm.toolbar.quickSettingsPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pipeline-roles" className="text-xs">
                    1. {t("crm.toolbar.quickJump.pipelineRoles")}
                  </SelectItem>
                  <SelectItem value="sla-escalation" className="text-xs">
                    2. {t("crm.toolbar.quickJump.slaEscalation")}
                  </SelectItem>
                  <SelectItem value="field-locking" className="text-xs">
                    3. {t("crm.toolbar.quickJump.fieldLocking")}
                  </SelectItem>
                  <SelectItem value="custom-fields" className="text-xs">
                    4. {t("crm.toolbar.quickJump.customFields")}
                  </SelectItem>
                  <SelectItem value="dictionaries" className="text-xs">
                    5. {t("crm.toolbar.quickJump.dictionaries")}
                  </SelectItem>
                  <SelectItem value="currency-fx" className="text-xs">
                    6. {t("crm.toolbar.quickJump.currencyFx")}
                  </SelectItem>
                  <SelectItem value="quotes-approvals" className="text-xs">
                    7. {t("crm.toolbar.quickJump.quotesApprovals")}
                  </SelectItem>
                  <SelectItem value="numbering-handoffs" className="text-xs">
                    8. {t("crm.toolbar.quickJump.numberingHandoffs")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="border-t border-nx-line pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="crm-smart-guide-trigger"
              onClick={() => {
                setOpen(false);
                setSmartGuideOpen(true);
              }}
              className="w-full justify-start gap-2 h-8 text-xs border-nx-line bg-nx-surface text-nx-ink hover:bg-nx-raised"
            >
              <HelpCircle className="size-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("crm.toolbar.smartGuideBtn")}</span>
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <CrmSmartGuideModal open={smartGuideOpen} onOpenChange={setSmartGuideOpen} isRtl={isRtl} />
    </>
  );
}
