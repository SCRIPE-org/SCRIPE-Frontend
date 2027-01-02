"use client";

import { PlanCard } from "./PlanCard";
import type { PlanPickerEdition } from "../../viewmodels/usePlanPicker";

interface PlanGridProps {
  editions: PlanPickerEdition[];
  billingCycle: "monthly" | "annual";
  currency: string;
  locale: string;
  isFxConverted: boolean;
  reasons: string[];
  selectedPlanId?: string | null;
  onSelect: (edition: PlanPickerEdition, billingCycle: "monthly" | "annual") => void;
}

/**
 * Auth Campus 4-column frosted glass plan grid with equal-height cards.
 */
export function PlanGrid({
  editions,
  billingCycle,
  currency,
  locale,
  isFxConverted,
  reasons,
  selectedPlanId,
  onSelect,
}: PlanGridProps) {
  const customCols =
    editions.length === 3
      ? "lg:grid-cols-3"
      : editions.length === 2
        ? "lg:grid-cols-2"
        : editions.length === 1
          ? "lg:grid-cols-1 max-w-md"
          : "";

  return (
    <div className={`plan-grid ${customCols}`}>
      {editions.map((edition, index) => (
        <PlanCard
          key={edition.id}
          edition={edition}
          billingCycle={billingCycle}
          currency={currency}
          locale={locale}
          isFxConverted={isFxConverted}
          reasons={reasons}
          isSelected={selectedPlanId === edition.id}
          index={index}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
