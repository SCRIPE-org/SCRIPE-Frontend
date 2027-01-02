"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { usePlanPicker, type PlanPickerEdition } from "../../viewmodels/usePlanPicker";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";
import { IndustrySwitch } from "./IndustrySwitch";
import { BillingCycleToggle } from "./BillingCycleToggle";
import { RegionLine } from "./RegionLine";
import { PlanGrid } from "./PlanGrid";
import { FeatureComparison } from "./FeatureComparison";

interface PlansStageProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus Plans stage (`scene="plans"`).
 * Renders live catalog editions with monthly/annual billing toggle, region line,
 * frosted glass plan grid, and modal feature comparison overlay.
 */
export function PlansStage({ wizard }: PlansStageProps) {
  const { t } = useI18n();

  const vm = usePlanPicker({
    businessType: wizard.businessType,
    discoveryAnswers: wizard.discoveryAnswers,
    recommendation: wizard.recommendation,
    initialCurrency: wizard.initialCurrency,
    initialCountry: wizard.initialCountry,
  });

  const hasAnswers = Object.keys(wizard.discoveryAnswers).length > 0;
  const reasons = wizard.recommendation?.reasons ?? [];

  const handleSelect = (edition: PlanPickerEdition, cycle: "monthly" | "annual") => {
    wizard.selectPlan(edition.raw, cycle);
  };

  return (
    <div className="plans-wrap">
      <h1 className="headline">{t("signup.plans.title")}</h1>

      <div className="mt-2 flex flex-col items-center gap-2.5">
        <RegionLine currency={vm.currency} detectedCountry={vm.detectedCountry} />
        <IndustrySwitch
          value={vm.activeIndustry}
          options={vm.industries}
          onChange={vm.setIndustry}
          hasAnswers={hasAnswers}
        />
      </div>

      {vm.hasPaidEditions && (
        <BillingCycleToggle
          value={vm.billingCycle}
          onChange={vm.setBillingCycle}
          savingsPercent={vm.annualSavingsPercent}
        />
      )}

      {vm.isLoading ? (
        <div className="plan-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="pcard h-[24rem] animate-pulse" />
          ))}
        </div>
      ) : vm.isError ? (
        <div className="auth-campus-panel mt-8 flex max-w-md flex-col items-start gap-4 p-7">
          <h2 className="text-xl font-semibold text-[var(--ink)]">
            {t("signup.plans.error.title")}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--ink2)]">
            {t("signup.plans.error.body")}
          </p>
          <Button
            type="button"
            variant="ghost"
            onClick={vm.retry}
            className="campus-lime-btn h-11 px-5 text-sm"
          >
            {t("signup.plans.error.retry")}
          </Button>
        </div>
      ) : vm.editions.length === 0 ? (
        <div className="py-16 text-center text-[15px] text-[var(--ink2)]">
          {t("signup.plans.empty")}
        </div>
      ) : (
        <>
          <PlanGrid
            editions={vm.editions}
            billingCycle={vm.billingCycle}
            currency={vm.currency}
            locale={vm.locale}
            isFxConverted={vm.isFxConverted}
            reasons={reasons}
            selectedPlanId={wizard.selectedPlan?.id ?? null}
            onSelect={handleSelect}
          />

          <FeatureComparison
            categories={vm.comparisonCategories}
            editions={vm.editions}
            billingCycle={vm.billingCycle}
            currency={vm.currency}
            locale={vm.locale}
            isFxConverted={vm.isFxConverted}
            priorityKeys={vm.priorityKeys}
            selectedPlanId={wizard.selectedPlan?.id ?? null}
            onSelect={handleSelect}
          />
        </>
      )}

      <div className="plans-foot">
        <span>{t("signup.plans.footer.noHiddenFees")}</span>
        <span aria-hidden="true">·</span>
        <span>{t("signup.plans.footer.cancelAnytime")}</span>
        <span aria-hidden="true">·</span>
        <span>{t("signup.plans.footer.secureCheckout")}</span>
      </div>
    </div>
  );
}

export default PlansStage;
