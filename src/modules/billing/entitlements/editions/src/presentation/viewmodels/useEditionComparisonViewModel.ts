/* eslint-disable unused-imports/no-unused-vars */
// FILE-EXCEPTION: file length
/**
 * useEditionComparisonViewModel — Data logic for the dual-view comparison page.
 *
 * KEY DESIGN: The list endpoint returns basic metadata (prices via BaseMonthlyPriceUsd).
 * The detail endpoint now also returns the full Prices array (fixed in backend).
 * We fetch details for features AND prices.
 *
 * Flow:
 * 1. Fetch list → get IDs + billing metadata + allowMonthly/Yearly/Lifetime flags
 * 2. Fetch each edition detail in parallel → get features[] + prices[]
 * 3. User selects a billing cycle → prices update for all cards simultaneously
 * 4. Build progressive feature highlights with VALUES (e.g. "Up to 25 admins")
 *
 * Architecture: View → ViewModel → Repository → Service → HTTP
 */
"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueries } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { useI18n } from "@core/providers/i18n-provider";
import { entitlementsContainer } from "@modules/entitlements/di";
import type { Edition, EditionFeatureDto } from "../../domain/entities/Edition";

/**
 * Exported type defining parameters and fields for billing cycle configurations.
 */
export type BillingCycle = "Monthly" | "Yearly" | "Lifetime";

/**
 * Interface defining property specifications, keys types, and structural contract rules for feature row.
 */
export interface FeatureRow {
  featureName: string;
  displayNameEn: string;
  displayNameAr: string;
  category: string;
  sortOrder: number;
  values: Record<string, string>; // editionId → value
  valueType: string;
  /** Per-edition marketing display label overrides: editionId → {en, ar} */
  displayLabels: Record<string, { en?: string; ar?: string }>;
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for pricing highlight.
 */
export interface PricingHighlight {
  label: string;
  isUnlimited?: boolean;
  value?: string; // human-readable value e.g. "25", "Unlimited"
}

/** Format a feature value into a human-readable label */
function formatFeatureValue(value: string, valueType: string): string {
  if (value === "-1" || value === "unlimited") return "Unlimited";
  if (value === "false" || value === "0") return "";
  if (value === "true") return "";
  if (valueType === "Numeric") return value;
  return value;
}

/** Build a human-readable highlight label with value for numeric features */
function buildHighlightLabel(
  feature: EditionFeatureDto,
  language: string = "en",
): PricingHighlight {
  // Prefer the per-edition display label (marketing copy) over the generic name
  // Language-aware: use Arabic labels when in Arabic mode
  const isAr = language === "ar";
  const displayLabel = isAr
    ? feature.displayLabelAr || feature.displayLabelEn
    : feature.displayLabelEn;
  const displayName =
    displayLabel ||
    (isAr ? feature.displayNameAr || feature.displayNameEn : feature.displayNameEn) ||
    feature.featureName;
  const isUnlimited = feature.value === "-1" || feature.value === "unlimited";

  // If there's a display label, use it as-is (it's already human-readable marketing text)
  if (displayLabel) {
    return { label: displayName, isUnlimited };
  }

  if (isUnlimited) {
    return { label: displayName, isUnlimited: true, value: "Unlimited" };
  }

  if (feature.valueType === "Numeric" && feature.value !== "0" && feature.value !== "false") {
    return { label: displayName, value: feature.value };
  }

  return { label: displayName };
}

/** Determine which billing cycles ALL editions together support */
function resolveAvailableCycles(editions: Edition[]): BillingCycle[] {
  const cycles = new Set<BillingCycle>();
  editions.forEach((ed) => {
    if (ed.allowMonthly) cycles.add("Monthly");
    if (ed.allowYearly) cycles.add("Yearly");
    if (ed.allowLifetime) cycles.add("Lifetime");
  });
  // Order: Monthly, Yearly, Lifetime
  const ordered: BillingCycle[] = [];
  if (cycles.has("Monthly")) ordered.push("Monthly");
  if (cycles.has("Yearly")) ordered.push("Yearly");
  if (cycles.has("Lifetime")) ordered.push("Lifetime");
  return ordered;
}

/**
 * React hook/ViewModel orchestrating state and data flows for edition comparison view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useEditionComparisonViewModel() {
  const { editionRepository } = entitlementsContainer;
  const { language } = useI18n();
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  // ── Billing cycle toggle state (default: Yearly — industry standard) ──
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>("Yearly");

  // Step 1: Fetch list for IDs and billing metadata
  const { data: listData, isLoading: isListLoading } = useQuery({
    queryKey: ["entitlements", "editions", "comparison-list", tenantScope],
    queryFn: () => editionRepository.getAll({ page: 1, pageSize: 50 }),
    enabled: isScopeReady,
    staleTime: 5 * 60 * 1000,
  });

  // Filter and sort by tierLevel
  const editionSummaries = useMemo(() => {
    if (!listData?.items) return [];
    return listData.items
      .filter((e: Edition) => !e.isRetired)
      .sort((a: Edition, b: Edition) => a.tierLevel - b.tierLevel);
  }, [listData]);

  // Step 2: Fetch each edition's full detail (with features + prices) in parallel
  const detailQueries = useQueries({
    queries: editionSummaries.map((ed: Edition) => ({
      queryKey: ["entitlements", "editions", "detail", ed.id, tenantScope],
      queryFn: () => editionRepository.getById(ed.id),
      staleTime: 5 * 60 * 1000,
      enabled: isScopeReady && editionSummaries.length > 0,
    })),
  });

  const isDetailLoading = detailQueries.some((q) => q.isLoading);
  const isLoading = isListLoading || isDetailLoading;

  // Editions with full features + prices, sorted by tierLevel
  const editions = useMemo(() => {
    if (isDetailLoading) return [];
    return detailQueries
      .filter((q) => q.data)
      .map((q) => q.data!)
      .sort((a: Edition, b: Edition) => a.tierLevel - b.tierLevel);
  }, [detailQueries, isDetailLoading]);

  // ── Determine which billing cycles are available across all editions ──
  const availableCycles = useMemo(() => resolveAvailableCycles(editions), [editions]);

  // ── Build categorized feature matrix ──
  const categorizedFeatures = useMemo(() => {
    const featureMap = new Map<string, FeatureRow>();

    editions.forEach((ed: Edition) => {
      ed.features.forEach((f: EditionFeatureDto) => {
        const category = f.category || "General";
        const key = f.featureName;

        if (!featureMap.has(key)) {
          featureMap.set(key, {
            featureName: f.featureName,
            displayNameEn: f.displayNameEn || f.featureName,
            displayNameAr: f.displayNameAr || f.featureName,
            category,
            sortOrder: f.sortOrder ?? 999,
            values: {},
            valueType: f.valueType,
            displayLabels: {},
          });
        }

        const row = featureMap.get(key)!;
        row.values[ed.id] = f.value;
        // Capture per-edition marketing label override if present
        if (f.displayLabelEn || f.displayLabelAr) {
          row.displayLabels[ed.id] = { en: f.displayLabelEn, ar: f.displayLabelAr };
        }
      });
    });

    // Group by category
    const grouped = new Map<string, FeatureRow[]>();
    featureMap.forEach((row) => {
      const cat = row.category;
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(row);
    });

    // Sort within categories
    grouped.forEach((rows) => rows.sort((a, b) => a.sortOrder - b.sortOrder));

    const CATEGORY_ORDER = [
      "Billing",
      "Modules",
      "Quotas",
      "Security",
      "Users",
      "Performance",
      "Configuration",
      "General",
    ];
    return new Map(
      [...grouped.entries()].sort(([a], [b]) => {
        const ai = CATEGORY_ORDER.indexOf(a);
        const bi = CATEGORY_ORDER.indexOf(b);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.localeCompare(b);
      }),
    );
  }, [editions]);

  /**
   * Progressive feature highlights per edition WITH human-readable values.
   * - Features explicitly marked with isHighlight: true appear first (ordered by highlightOrder).
   * - Lowest tier: show top enabled features (with their values).
   * - Higher tiers: show features that are BETTER than the previous tier, with delta values.
   */
  const progressiveHighlights = useMemo(() => {
    return editions.map((ed: Edition, idx: number) => {
      const prev = idx > 0 ? editions[idx - 1] : null;
      const highlights: PricingHighlight[] = [];
      const addedFeatures = new Set<string>();

      // 1. Explicitly marked highlights take first priority (ordered by highlightOrder)
      const explicitHighlights = ed.features
        .filter((f) => f.isHighlight === true)
        .sort((a, b) => (a.highlightOrder ?? 0) - (b.highlightOrder ?? 0));

      for (const f of explicitHighlights) {
        highlights.push(buildHighlightLabel(f, language));
        addedFeatures.add(f.featureName);
      }

      // 2. Fill remaining slots with progressive or top enabled features
      if (!prev) {
        // Lowest tier: show top enabled features with values
        ed.features
          .filter((f) => {
            if (addedFeatures.has(f.featureName)) return false;
            if (f.value === "false" || f.value === "0" || f.value.trim() === "") return false;
            return true;
          })
          .slice(0, Math.max(0, 8 - highlights.length))
          .forEach((f) => {
            highlights.push(buildHighlightLabel(f, language));
            addedFeatures.add(f.featureName);
          });
      } else {
        // Higher tiers: show features with BETTER values than previous tier
        ed.features.forEach((f) => {
          if (highlights.length >= 8) return;
          if (addedFeatures.has(f.featureName)) return;

          const prevFeature = prev.features.find((pf) => pf.featureName === f.featureName);
          const prevVal = prevFeature?.value ?? "false";

          if (f.value === prevVal) return; // unchanged
          if (f.value === "false" || f.value === "0") return; // not enabled

          // For numeric, only show if current > previous
          if (f.valueType === "Numeric") {
            const curr = parseFloat(f.value);
            const prev_ = parseFloat(prevVal);
            // -1 = unlimited (always better)
            if (curr !== -1 && !isNaN(curr) && !isNaN(prev_) && curr <= prev_) return;
          }

          highlights.push(buildHighlightLabel(f, language));
          addedFeatures.add(f.featureName);
        });

        // Fallback: if fewer than 5 highlights, supplement with top features of this tier
        if (highlights.length < 5) {
          ed.features
            .filter(
              (f) =>
                !addedFeatures.has(f.featureName) &&
                f.value !== "false" &&
                f.value !== "0" &&
                f.value.trim() !== "",
            )
            .slice(0, 5 - highlights.length)
            .forEach((f) => {
              highlights.push(buildHighlightLabel(f, language));
              addedFeatures.add(f.featureName);
            });
        }
      }

      return highlights;
    });
  }, [editions, language]);

  /**
   * For the selected billing cycle, compute the price each edition shows.
   * Returns { price: number | undefined, isFree: boolean, isContactSales: boolean }
   */
  const cyclePrices = useMemo(() => {
    return editions.map((ed: Edition) => {
      if (ed.isFreeEdition) {
        return { price: 0, isFree: true, isContactSales: false };
      }
      if (ed.isContactSalesOnly) {
        return { price: undefined, isFree: false, isContactSales: true };
      }

      const price = ed.getPriceForCycle(selectedCycle);
      return { price, isFree: price === undefined, isContactSales: false };
    });
  }, [editions, selectedCycle]);

  /** Savings % for each edition when comparing Monthly → Yearly (shown on Yearly toggle) */
  const savingsPercents = useMemo(() => {
    return editions.map((ed: Edition) => ed.getSavingsPercent());
  }, [editions]);

  const totalFeatureCount = useMemo(() => {
    const nameSet = new Set<string>();
    editions.forEach((ed: Edition) => {
      ed.features.forEach((f) => nameSet.add(f.featureName));
    });
    return nameSet.size;
  }, [editions]);

  return {
    editions,
    categorizedFeatures,
    progressiveHighlights,
    totalFeatureCount,
    isLoading,
    isEmpty: !isLoading && editions.length === 0,
    // Billing cycle toggle
    selectedCycle,
    setSelectedCycle,
    availableCycles,
    cyclePrices,
    savingsPercents,
  };
}
