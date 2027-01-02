"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Minus, X } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type { ComparisonCategory, ComparisonCellData } from "../../../domain/entities";
import type { PlanPickerEdition } from "../../viewmodels/usePlanPicker";
import { formatCurrency } from "../../helpers/planPickerLogic";

const PRIORITY_TO_CATEGORY: Record<string, string> = {
  security: "Security",
  compliance: "Security",
  hipaa: "Security",
  sso: "Security",
  audit: "Security",
  patientData: "Security",
  analytics: "General",
  automation: "Modules",
  collaboration: "Users & Access",
  scale: "Quotas",
  speed: "Performance",
  performance: "Performance",
  integrations: "General",
  apiAccess: "General",
  api: "General",
  support: "Support",
  dedicatedSupport: "Support",
};

interface FeatureComparisonProps {
  categories: ComparisonCategory[];
  editions: PlanPickerEdition[];
  billingCycle: "monthly" | "annual";
  currency: string;
  locale: string;
  isFxConverted: boolean;
  priorityKeys: string[];
  selectedPlanId?: string | null;
  onSelect?: (edition: PlanPickerEdition, billingCycle: "monthly" | "annual") => void;
}

/**
 * Auth Campus frosted glass "Compare all features" modal overlay.
 * Accessible dialog supporting Escape, backdrop click, X button close, and focus restore.
 */
export function FeatureComparison({
  categories,
  editions,
  billingCycle,
  currency,
  locale,
  isFxConverted,
  priorityKeys,
  selectedPlanId,
  onSelect,
}: FeatureComparisonProps) {
  const { t, language, direction } = useI18n();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const highlightedCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of priorityKeys) {
      const cat = PRIORITY_TO_CATEGORY[p] ?? PRIORITY_TO_CATEGORY[p.toLowerCase()];
      if (cat) set.add(cat);
    }
    return set;
  }, [priorityKeys]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const headerPrice = (edition: PlanPickerEdition): string => {
    if (edition.priceDisplay === "free") return t("signup.plans.price.free");
    if (edition.priceDisplay === "custom" || edition.checkoutMode === "contact-sales") {
      return t("signup.plans.price.custom");
    }
    const amount = billingCycle === "monthly" ? edition.monthlyPrice : edition.annualPrice;
    if (!amount) return "—";
    const monthly = billingCycle === "annual" ? Math.round(amount / 12) : amount;
    return `${formatCurrency(monthly, currency, locale, isFxConverted)}/${t("signup.plans.price.perMonth")}`;
  };

  if (editions.length === 0 || categories.length === 0) return null;

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="compare-trigger hover:bg-transparent"
      >
        <span>{t("signup.plans.compare.show")}</span>
        <ChevronRight className="h-4 w-4 flip" aria-hidden="true" />
      </Button>

      {open && (
        <div
          className="cmp-overlay-backdrop"
          dir={direction}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="signup-compare-title"
            className="cmp-overlay-panel"
          >
            <div className="cmp-head">
              <div>
                <h2
                  id="signup-compare-title"
                  className="text-2xl font-semibold text-[var(--ink)]"
                >
                  {t("signup.plans.compare.title")}
                </h2>
                <p className="mt-1 text-sm text-[var(--ink2)]">
                  {t("signup.plans.compare.subtitle")}
                </p>
              </div>
              <Button
                ref={closeRef}
                type="button"
                variant="ghost"
                size="icon"
                onClick={close}
                aria-label={t("signup.plans.compare.close")}
                className="circle-btn h-11 min-h-[44px] w-11 min-w-[44px]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>

            <div className="cmp-scroll">
              <Table className="border-collapse text-start">
                <TableHeader>
                  <TableRow className="border-b border-[var(--line)] hover:bg-transparent">
                    <TableHead className="min-w-[180px] py-4 pe-4 ps-4 text-start text-xs font-bold uppercase tracking-wider text-[var(--ink3)]">
                      {t("signup.plans.compare.featuresColumn")}
                    </TableHead>
                    {editions.map((edition) => (
                      <TableHead
                        key={edition.id}
                        className="min-w-[140px] px-3 py-4 text-center align-bottom"
                      >
                        <div className="flex flex-col items-center gap-1.5">
                          <span className="text-sm font-bold text-[var(--ink)]">
                            {edition.name}
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-[var(--lime-text)]">
                            {headerPrice(edition)}
                          </span>
                          {onSelect && (
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={() => {
                                close();
                                onSelect(edition, billingCycle);
                              }}
                              className={`mt-1 h-8 rounded-full px-3.5 text-xs font-semibold ${
                                edition.isRecommended || selectedPlanId === edition.id
                                  ? "campus-lime-btn"
                                  : "campus-ghost-btn"
                              }`}
                            >
                              {t("signup.plan.choosePlan", { plan: edition.name })}
                            </Button>
                          )}
                        </div>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {categories.map((category) => {
                    const highlighted = highlightedCategories.has(category.key);
                    return (
                      <CategoryBlock
                        key={category.key}
                        category={category}
                        editions={editions}
                        language={language}
                        highlighted={highlighted}
                        unlimitedLabel={t("signup.plans.feature.unlimited")}
                      />
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="cmp-foot">
              <span>{t("signup.plans.footer.noHiddenFees")}</span>
              <span aria-hidden="true">·</span>
              <span>{t("signup.plans.footer.cancelAnytime")}</span>
              <span aria-hidden="true">·</span>
              <span>{t("signup.plans.footer.secureCheckout")}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CategoryBlock({
  category,
  editions,
  language,
  highlighted,
  unlimitedLabel,
}: {
  category: ComparisonCategory;
  editions: PlanPickerEdition[];
  language: string;
  highlighted: boolean;
  unlimitedLabel: string;
}) {
  return (
    <>
      <TableRow className="border-t border-[var(--line)] hover:bg-transparent">
        <TableCell
          colSpan={editions.length + 1}
          className={`cmp-group-cell py-2.5 ps-4 text-[11px] font-bold uppercase tracking-wider ${
            highlighted ? "text-[var(--lime-text)]" : "text-[var(--ink3)]"
          }`}
        >
          {category.label}
        </TableCell>
      </TableRow>
      {category.features.map((row) => (
        <TableRow
          key={row.featureName}
          className="border-t border-[var(--line)] hover:bg-white/[0.03]"
        >
          <TableCell className="py-3 pe-4 ps-4 text-start text-[13px] font-medium text-[var(--ink2)]">
            {row.label}
          </TableCell>
          {editions.map((edition) => (
            <TableCell
              key={edition.id}
              className="px-3 py-3 text-center align-middle"
            >
              <ComparisonCell
                cell={row.values[edition.id]}
                language={language}
                unlimitedLabel={unlimitedLabel}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

function ComparisonCell({
  cell,
  language,
  unlimitedLabel,
}: {
  cell: ComparisonCellData | undefined;
  language: string;
  unlimitedLabel: string;
}) {
  if (!cell) {
    return <Minus size={14} className="mx-auto text-[var(--ink3)] opacity-45" aria-hidden="true" />;
  }

  const displayLabel =
    (language === "ar" ? cell.displayLabelAr : cell.displayLabelEn) ?? cell.displayLabelEn ?? null;
  if (displayLabel) {
    return <span className="text-[13px] font-medium text-[var(--ink)]">{displayLabel}</span>;
  }

  if (cell.valueType === "Boolean") {
    return cell.value === "true" ? (
      <Check size={16} className="mx-auto text-[var(--lime-text)]" aria-hidden="true" />
    ) : (
      <Minus size={14} className="mx-auto text-[var(--ink3)] opacity-45" aria-hidden="true" />
    );
  }

  if (cell.valueType === "Numeric") {
    if (cell.value === "-1") {
      return (
        <span className="text-[12.5px] font-semibold text-[var(--lime-text)]">
          {unlimitedLabel}
        </span>
      );
    }
    if (cell.value === "0") {
      return <Minus size={14} className="mx-auto text-[var(--ink3)] opacity-45" aria-hidden="true" />;
    }
    return (
      <span className="text-[13px] font-semibold tabular-nums text-[var(--ink)]">
        {Number(cell.value).toLocaleString()}
      </span>
    );
  }

  if (!cell.value || cell.value === "false" || cell.value === "none") {
    return <Minus size={14} className="mx-auto text-[var(--ink3)] opacity-45" aria-hidden="true" />;
  }
  return <span className="text-[12.5px] text-[var(--ink2)]">{cell.value}</span>;
}
