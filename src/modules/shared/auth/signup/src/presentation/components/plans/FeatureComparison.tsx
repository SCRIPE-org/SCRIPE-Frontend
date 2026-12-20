// FILE-EXCEPTION: file length
"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { Check, Minus, ChevronDown } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useSignupTheme } from "@core/providers/signup-theme";
import { Button } from "@core/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import type { ComparisonCategory, ComparisonCellData } from "../../../domain/entities";
import type { PlanPickerEdition } from "../../viewmodels/usePlanPicker";
import { formatCurrency } from "../../helpers/planPickerLogic";

// ═══════════════════════════════════════════════════════════════════════════
// FeatureComparison — a real, collapsible "Compare all features" matrix.
//
//   • Columns = the active vertical's editions (tier order).
//   • Rows grouped by feature category; cells show ✓ / ✗ / value.
//   • Rows in categories matching the user's Q3 PRIORITIES are highlighted.
//   • Enterprise / contact-sales column header shows "Custom" — never a price.
//   • Sticky header row; horizontal scroll on small screens.
//   • Light + dark via theme tokens; RTL via logical properties.
//
// Pure UI — matrix + priorities come from the viewmodel.
// ═══════════════════════════════════════════════════════════════════════════

// Q3 priority value → feature category label that should be highlighted.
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
  /** Q3 priority values (lowercased) — drive row highlighting. */
  priorityKeys: string[];
}

/**
 * Presentation UI component rendering the feature comparison.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function FeatureComparison({
  categories,
  editions,
  billingCycle,
  currency,
  locale,
  isFxConverted,
  priorityKeys,
}: FeatureComparisonProps) {
  const { t, language } = useI18n();
  const { tokens, theme } = useSignupTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleScroll = () => {
      if (!containerRef.current) return;

      const thead = containerRef.current.querySelector("thead");
      if (!thead) return;

      const theadRect = thead.getBoundingClientRect();
      const threshold = theadRect.bottom;

      const categoryRows = containerRef.current.querySelectorAll(".category-header-row");

      let currentCategory: string | null = null;

      categoryRows.forEach((row) => {
        const rect = row.getBoundingClientRect();
        // Check if the bottom of the category header row has crossed or met the bottom of the sticky header.
        // We add a tiny buffer (like 2px) to avoid rounding issues.
        if (rect.bottom <= threshold + 2) {
          const label = row.getAttribute("data-category-label");
          if (label) {
            currentCategory = label;
          }
        }
      });

      setActiveCategory((prev) => (prev !== currentCategory ? currentCategory : prev));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    // Run once on the next frame to avoid synchronous reads/writes inside the effect execution
    const rId = requestAnimationFrame(handleScroll);

    return () => {
      cancelAnimationFrame(rId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [categories, open]);

  const highlightedCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of priorityKeys) {
      const cat = PRIORITY_TO_CATEGORY[p] ?? PRIORITY_TO_CATEGORY[p.toLowerCase()];
      if (cat) set.add(cat);
    }
    return set;
  }, [priorityKeys]);

  const headerPrice = (edition: PlanPickerEdition): string => {
    if (edition.priceDisplay === "free") return t("signup.plans.price.free");
    if (edition.priceDisplay === "custom" || edition.checkoutMode === "contact-sales")
      return t("signup.plans.price.custom");
    const amount = billingCycle === "monthly" ? edition.monthlyPrice : edition.annualPrice;
    if (!amount) return "—";
    const monthly = billingCycle === "annual" ? Math.round(amount / 12) : amount;
    return `${formatCurrency(monthly, currency, locale, isFxConverted)}/${t("signup.plans.price.perMonth")}`;
  };

  if (editions.length === 0 || categories.length === 0) return null;

  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <div className="flex justify-center">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setOpen((v) => {
              const next = !v;
              if (!next) setActiveCategory(null);
              return next;
            });
          }}
          aria-expanded={open}
          className="inline-flex h-auto items-center gap-2 rounded-full px-5 py-2.5 text-[0.875rem] font-semibold transition-colors duration-200 hover:bg-transparent focus-visible:outline-none focus-visible:ring-2"
          style={{
            background: tokens.surfaceRaised,
            border: tokens.borderCard,
            color: tokens.inkMuted,
            // @ts-expect-error — CSS custom prop for Tailwind ring color.
            "--tw-ring-color": tokens.accent,
          }}
        >
          {open ? t("signup.plans.compare.hide") : t("signup.plans.compare.show")}
          <ChevronDown
            size={16}
            aria-hidden
            className="transition-transform duration-200 motion-reduce:transition-none"
            style={{ transform: open ? "rotate(180deg)" : "none" }}
          />
        </Button>
      </div>

      {open && (
        <div
          ref={containerRef}
          className="mt-6 overflow-hidden rounded-2xl lg:overflow-visible"
          style={{ background: tokens.surfaceCard, border: tokens.borderCard }}
        >
          <Table
            wrapperClassName="overflow-x-auto rounded-2xl lg:overflow-visible lg:rounded-none"
            className="border-collapse text-start"
          >
            <TableHeader className="sticky top-14 z-10">
              <TableRow
                className="border-0 transition-none hover:bg-transparent"
                style={{ background: tokens.surfaceRaised }}
              >
                <TableHead
                  className="sticky start-0 top-14 z-20 h-auto py-4 pe-4 ps-4 text-start text-[0.6875rem] font-semibold uppercase tracking-wider transition-colors duration-200 sm:ps-6"
                  style={{
                    color: activeCategory ? tokens.accent : tokens.inkFaint,
                    background: tokens.surfaceRaised,
                    minWidth: 180,
                  }}
                >
                  {activeCategory ?? t("signup.plans.compare.featuresColumn")}
                </TableHead>
                {editions.map((edition) => (
                  <TableHead
                    key={edition.id}
                    className="sticky top-14 z-10 h-auto px-4 py-4 text-center align-bottom"
                    style={{
                      minWidth: 120,
                      background: edition.isRecommended
                        ? `color-mix(in srgb, ${tokens.accent} 10%, ${tokens.surface})`
                        : tokens.surfaceRaised,
                    }}
                  >
                    <div className="flex flex-col items-center gap-1">
                      <span
                        className="text-[0.8125rem] font-semibold"
                        style={{ color: tokens.ink }}
                      >
                        {edition.name}
                      </span>
                      {edition.isRecommended && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[0.5625rem] font-bold uppercase tracking-wider"
                          style={{ background: `${tokens.accent}26`, color: tokens.accent }}
                        >
                          {t("signup.plans.badge.recommended")}
                        </span>
                      )}
                      <span
                        className="text-xs font-semibold tabular-nums"
                        style={{ color: tokens.cyan }}
                      >
                        {headerPrice(edition)}
                      </span>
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
                    theme={theme}
                    tokens={tokens}
                    unlimitedLabel={t("signup.plans.feature.unlimited")}
                  />
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

// ─── Category block (section header + its feature rows) ─────────────────────────

function CategoryBlock({
  category,
  editions,
  language,
  highlighted,
  theme,
  tokens,
  unlimitedLabel,
}: {
  category: ComparisonCategory;
  editions: PlanPickerEdition[];
  language: string;
  highlighted: boolean;
  theme: "light" | "dark";
  tokens: {
    surface: string;
    ink: string;
    inkMuted: string;
    inkFaint: string;
    accent: string;
    border: string;
    surfaceRaised: string;
  };
  unlimitedLabel: string;
}) {
  return (
    <>
      <TableRow
        className="category-header-row border-0 transition-none hover:bg-transparent"
        data-category-label={category.label}
        style={{ background: highlighted ? `${tokens.accent}12` : tokens.surfaceRaised }}
      >
        <TableCell
          colSpan={editions.length + 1}
          className="py-2.5 ps-4 text-[0.6875rem] font-bold uppercase tracking-wider sm:ps-6"
          style={{ color: highlighted ? tokens.accent : tokens.inkFaint }}
        >
          {category.label}
        </TableCell>
      </TableRow>
      {category.features.map((row) => (
        <TableRow
          key={row.featureName}
          className="border-0 transition-none hover:bg-transparent"
          style={{ borderTop: `1px solid ${tokens.border}` }}
        >
          <TableCell
            className="sticky start-0 py-3 pe-4 ps-4 text-start text-[0.75rem] font-medium sm:ps-6"
            style={{
              color: highlighted ? tokens.ink : tokens.inkMuted,
              background: highlighted
                ? `color-mix(in srgb, ${tokens.accent} 8%, ${tokens.surface})`
                : theme === "dark"
                  ? tokens.surface
                  : tokens.surfaceRaised,
              minWidth: 180,
            }}
          >
            {row.label}
          </TableCell>
          {editions.map((edition) => (
            <TableCell
              key={edition.id}
              className="px-4 py-3 text-center align-middle"
              style={{ minWidth: 120 }}
            >
              <Cell
                cell={row.values[edition.id]}
                language={language}
                tokens={tokens}
                unlimitedLabel={unlimitedLabel}
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

// ─── Single cell renderer ───────────────────────────────────────────────────────

function Cell({
  cell,
  language,
  tokens,
  unlimitedLabel,
}: {
  cell: ComparisonCellData | undefined;
  language: string;
  tokens: { ink: string; inkMuted: string; inkFaint: string; accent: string; border: string };
  unlimitedLabel: string;
}) {
  if (!cell)
    return (
      <Minus
        size={14}
        className="mx-auto opacity-30"
        style={{ color: tokens.inkFaint }}
        aria-hidden
      />
    );

  const displayLabel =
    (language === "ar" ? cell.displayLabelAr : cell.displayLabelEn) ?? cell.displayLabelEn ?? null;
  if (displayLabel) {
    return (
      <span className="text-[0.75rem] font-medium" style={{ color: tokens.ink }}>
        {displayLabel}
      </span>
    );
  }

  if (cell.valueType === "Boolean") {
    return cell.value === "true" ? (
      <Check size={15} className="mx-auto" style={{ color: tokens.accent }} aria-hidden />
    ) : (
      <Minus
        size={14}
        className="mx-auto opacity-30"
        style={{ color: tokens.inkFaint }}
        aria-hidden
      />
    );
  }

  if (cell.valueType === "Numeric") {
    if (cell.value === "-1") {
      return (
        <span className="text-[0.6875rem] font-semibold" style={{ color: tokens.accent }}>
          {unlimitedLabel}
        </span>
      );
    }
    if (cell.value === "0") {
      return (
        <Minus
          size={14}
          className="mx-auto opacity-30"
          style={{ color: tokens.inkFaint }}
          aria-hidden
        />
      );
    }
    return (
      <span className="text-[0.75rem] font-semibold tabular-nums" style={{ color: tokens.ink }}>
        {Number(cell.value).toLocaleString()}
      </span>
    );
  }

  if (!cell.value || cell.value === "false" || cell.value === "none") {
    return (
      <Minus
        size={14}
        className="mx-auto opacity-30"
        style={{ color: tokens.inkFaint }}
        aria-hidden
      />
    );
  }
  return (
    <span className="text-[0.6875rem]" style={{ color: tokens.inkMuted }}>
      {cell.value}
    </span>
  );
}
