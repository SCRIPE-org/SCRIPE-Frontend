"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";

interface BillingCycleToggleProps {
  value: "monthly" | "annual";
  onChange: (cycle: "monthly" | "annual") => void;
  /** Annual savings %, 0 hides the chip. */
  savingsPercent: number;
}

/**
 * Auth Campus Monthly / Annual billing pill toggle with live savings badge.
 */
export function BillingCycleToggle({ value, onChange, savingsPercent }: BillingCycleToggleProps) {
  const { t } = useI18n();
  const cycles: ("monthly" | "annual")[] = ["monthly", "annual"];

  return (
    <div
      role="group"
      aria-label={t("signup.plans.billing.label")}
      className="billing"
    >
      {cycles.map((cycle) => {
        const active = value === cycle;
        return (
          <Button
            key={cycle}
            type="button"
            variant="ghost"
            aria-pressed={active}
            onClick={() => onChange(cycle)}
            className={`inline-flex h-[42px] items-center gap-2 rounded-full px-6 text-[14.5px] font-semibold hover:bg-transparent ${active ? "on" : ""}`}
          >
            <span>
              {cycle === "monthly"
                ? t("signup.plans.billing.monthly")
                : t("signup.plans.billing.annual")}
            </span>
            {cycle === "annual" && savingsPercent > 0 && (
              <span className="save-badge">
                {t("signup.plans.billing.save", { percent: savingsPercent })}
              </span>
            )}
          </Button>
        );
      })}
    </div>
  );
}
