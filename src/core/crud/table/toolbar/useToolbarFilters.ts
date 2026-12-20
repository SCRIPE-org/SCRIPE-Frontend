"use client";
import { useMemo } from "react";
import { useCrudI18n } from "../../hooks/useCrudI18n";
import { isValuelessFilterOperator } from "../dataGridFlsAndExport";
import type { DataGridFilterChip } from "../types";
import type { DataGridToolbarProps } from "../DataGridToolbar";
export function useToolbarFilters<TItem>({
  toolbarFilters,
  toolbarActiveFilterCount,
  activeFilterChips,
  onClearAllFilters,
  filterFields,
  filterGroup,
  onApplyFilterGroup,
  toolbarLeading,
}: Pick<
  DataGridToolbarProps<TItem>,
  | "toolbarFilters"
  | "toolbarActiveFilterCount"
  | "activeFilterChips"
  | "onClearAllFilters"
  | "filterFields"
  | "filterGroup"
  | "onApplyFilterGroup"
  | "toolbarLeading"
>) {
  const { t } = useCrudI18n();
  const hasFilterBuilder = Boolean(filterFields && filterFields.length > 0 && onApplyFilterGroup);
  const filterRuleChips = useMemo<DataGridFilterChip[]>(() => {
    if (!hasFilterBuilder || !filterGroup || !filterGroup.rules.length) return [];
    return filterGroup.rules.map((rule) => {
      const fieldMeta = filterFields!.find((f) => f.key === rule.fieldKey);
      const valueless = isValuelessFilterOperator(rule.operator);
      const optionLabel = fieldMeta?.options?.find((o) => o.value === rule.value)?.label;
      return {
        id: `fg-${rule.id}`,
        fieldKey: rule.fieldKey,
        fieldLabel: fieldMeta?.label ?? rule.fieldKey,
        operatorLabel: t(`crud.table.op_${rule.operator}`, { defaultValue: rule.operator }),
        valueLabel: valueless ? "" : (optionLabel ?? rule.value ?? ""),
        onRemove: () => {
          const nextRules = filterGroup.rules.filter((r) => r.id !== rule.id);
          onApplyFilterGroup?.({ logic: filterGroup.logic, rules: nextRules });
        },
      };
    });
  }, [filterFields, filterGroup, hasFilterBuilder, onApplyFilterGroup, t]);

  const combinedChips = useMemo(
    () => [...filterRuleChips, ...(activeFilterChips ?? [])],
    [filterRuleChips, activeFilterChips],
  );

  const handleClearAllCombinedFilters = useMemo(() => {
    const canClearGroup = Boolean(hasFilterBuilder && filterGroup && filterGroup.rules.length > 0);
    if (!onClearAllFilters && !canClearGroup) return undefined;
    return () => {
      if (canClearGroup) {
        onApplyFilterGroup?.({ logic: "AND", rules: [] });
      }
      onClearAllFilters?.();
    };
  }, [filterGroup, hasFilterBuilder, onApplyFilterGroup, onClearAllFilters]);

  const hasMobileFilters = Boolean(toolbarFilters || toolbarLeading || hasFilterBuilder);
  const activeFilterCount =
    toolbarActiveFilterCount ??
    (combinedChips.length > 0 ? combinedChips.length : (filterGroup?.rules.length ?? 0));
  return {
    combinedChips,
    hasFilterBuilder,
    handleClearAllCombinedFilters,
    hasMobileFilters,
    activeFilterCount,
  };
}
