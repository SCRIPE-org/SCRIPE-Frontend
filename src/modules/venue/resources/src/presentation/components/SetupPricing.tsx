import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { GenericSelect } from "@core/crud/components/generic-select";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupSteps } from "../viewmodels/useFirstTimeSetupWizard";
export function SetupPricing({
  branchName,
  sportType,
  courtItems,
  slotDurationMinutes,
  pricePerSlot,
  setPricePerSlot,
  currencyCode,
  setCurrencyCode,
}: SetupSteps["pricing"]) {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      {/* 3. Pricing */}
      <div className="space-y-2">
        <Label className="text-xs font-bold uppercase tracking-wider text-nx-ink-3">
          {t("resources.pricing.title", { defaultValue: "3. Pricing" })}
        </Label>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="wizard-price" className="text-[11px] font-medium text-nx-ink-2">
              {t("resources.pricing.pricePerSlot", { defaultValue: "Price per Slot" })}
            </Label>
            <div className="relative">
              <Input
                id="wizard-price"
                type="number"
                min={0}
                step={10}
                value={pricePerSlot}
                onChange={(e) => setPricePerSlot(Number(e.target.value) || 0)}
                className="h-9 pe-12 text-sm font-semibold"
              />
              <span className="absolute end-3 top-2 text-xs font-bold text-nx-ink-3">
                {currencyCode}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="wizard-currency" className="text-[11px] font-medium text-nx-ink-2">
              {t("resources.pricing.currency", { defaultValue: "Currency" })}
            </Label>
            <GenericSelect
              id="wizard-currency"
              value={currencyCode}
              options={[
                {
                  value: "EGP",
                  label: t("resources.pricing.currencies.EGP", {
                    defaultValue: "EGP (Egyptian Pound)",
                  }),
                },
                {
                  value: "SAR",
                  label: t("resources.pricing.currencies.SAR", {
                    defaultValue: "SAR (Saudi Riyal)",
                  }),
                },
                {
                  value: "AED",
                  label: t("resources.pricing.currencies.AED", {
                    defaultValue: "AED (UAE Dirham)",
                  }),
                },
                {
                  value: "USD",
                  label: t("resources.pricing.currencies.USD", {
                    defaultValue: "USD (US Dollar)",
                  }),
                },
                {
                  value: "EUR",
                  label: t("resources.pricing.currencies.EUR", {
                    defaultValue: "EUR (Euro)",
                  }),
                },
              ]}
              aria-label={t("resources.wizard.currencyLabel", {
                defaultValue: "Currency",
              })}
              onValueChange={(value: string | string[]) => {
                if (typeof value === "string") setCurrencyCode(value);
              }}
              className="h-9 w-full text-xs font-semibold"
            />
          </div>
        </div>
      </div>

      {/* 4. Configuration Review Summary */}
      <div className="border-nx-border bg-nx-raised space-y-2 rounded-xl border p-3 text-xs">
        <span className="text-[11px] font-bold uppercase tracking-wider text-nx-ink">
          {t("resources.wizard.configurationReview", {
            defaultValue: "Configuration Review",
          })}
        </span>
        <div className="grid grid-cols-2 gap-2 text-nx-ink-2">
          <div>
            <span className="text-nx-ink-3">{t("resources.wizard.reviewFacility")}</span>
            <span className="block truncate font-semibold text-nx-ink">{branchName}</span>
          </div>
          <div>
            <span className="text-nx-ink-3">{t("resources.wizard.reviewSport")}</span>
            <span className="block truncate font-semibold text-nx-ink">
              {t(`resources.sports.${sportType}`, { defaultValue: sportType })}
            </span>
          </div>
          <div>
            <span className="text-nx-ink-3">{t("resources.wizard.reviewCourts")}</span>
            <span className="block font-semibold text-nx-ink">
              {t("resources.wizard.spaceCount", { count: courtItems.length })}
            </span>
          </div>
          <div>
            <span className="text-nx-ink-3">{t("resources.wizard.reviewRate")}</span>
            <span className="block font-semibold text-nx-ink">
              {t("resources.wizard.rateValue", {
                price: pricePerSlot,
                currency: currencyCode,
                minutes: slotDurationMinutes,
              })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
