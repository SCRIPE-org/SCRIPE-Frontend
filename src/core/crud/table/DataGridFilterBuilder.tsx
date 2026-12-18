"use client";

import React, { useState } from "react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { Plus, RotateCcw, Trash2, X } from "lucide-react";
import GenericSelect from "../components/generic-select";
import { useCrudI18n } from "../hooks/useCrudI18n";
import styles from "./datagrid.module.css";
import { getOperatorsForFilterFieldType, isValuelessFilterOperator } from "./dataGridFlsAndExport";
import type {
  DataGridFilterField,
  DataGridFilterGroup,
  DataGridFilterOperator,
  DataGridFilterRule,
} from "./types";

export interface DataGridFilterBuilderProps {
  fields: DataGridFilterField[];
  value?: DataGridFilterGroup;
  onApply: (next: DataGridFilterGroup) => void;
  onClose?: () => void;
  showHeader?: boolean;
}

function createEmptyRule(firstField?: DataGridFilterField): DataGridFilterRule {
  const defaultOps = firstField?.operators?.length
    ? firstField.operators
    : getOperatorsForFilterFieldType(firstField?.type);
  return {
    id: `rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    fieldKey: firstField?.key ?? "",
    operator: defaultOps[0] ?? "contains",
    value: "",
  };
}

/**
 * Typed flat `AND / OR` Advanced Filter Builder (`V06.1 S04` `G-04`).
 * Buffers edits in draft state with accessible field/operator/value validation,
 * uses `@core/ui/*` + `GenericSelect` primitives exclusively, and only exposes
 * FLS-authorized `fields`.
 */
export function DataGridFilterBuilder({
  fields,
  value,
  onApply,
  onClose,
  showHeader = true,
}: DataGridFilterBuilderProps) {
  const { t } = useCrudI18n();
  const [logic, setLogic] = useState<"AND" | "OR">(value?.logic ?? "AND");
  const [rules, setRules] = useState<DataGridFilterRule[]>(() =>
    value?.rules && value.rules.length > 0 ? value.rules.map((r) => ({ ...r })) : [],
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const getOperatorLabel = (op: DataGridFilterOperator): string =>
    t(`crud.table.op_${op}`, {
      defaultValue:
        op === "contains"
          ? "contains"
          : op === "eq"
            ? "equals"
            : op === "neq"
              ? "does not equal"
              : op === "startsWith"
                ? "starts with"
                : op === "gt"
                  ? "greater than"
                  : op === "gte"
                    ? "at least"
                    : op === "lt"
                      ? "less than"
                      : op === "lte"
                        ? "at most"
                        : op === "isEmpty"
                          ? "is empty"
                          : "is not empty",
    });

  const handleAddRule = () => {
    if (fields.length === 0) return;
    setValidationError(null);
    setRules((prev) => [...prev, createEmptyRule(fields[0])]);
  };

  const handleFieldChange = (ruleId: string, nextFieldKey: string) => {
    const nextField = fields.find((f) => f.key === nextFieldKey);
    const allowedOps = nextField?.operators?.length
      ? nextField.operators
      : getOperatorsForFilterFieldType(nextField?.type);
    setValidationError(null);
    setRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              fieldKey: nextFieldKey,
              operator: allowedOps.includes(rule.operator)
                ? rule.operator
                : (allowedOps[0] ?? "eq"),
              value: "",
            }
          : rule,
      ),
    );
  };

  const handleOperatorChange = (ruleId: string, nextOp: DataGridFilterOperator) => {
    setValidationError(null);
    setRules((prev) =>
      prev.map((rule) =>
        rule.id === ruleId
          ? {
              ...rule,
              operator: nextOp,
              value: isValuelessFilterOperator(nextOp) ? "" : rule.value,
            }
          : rule,
      ),
    );
  };

  const handleValueChange = (ruleId: string, nextValue: string) => {
    setValidationError(null);
    setRules((prev) =>
      prev.map((rule) => (rule.id === ruleId ? { ...rule, value: nextValue } : rule)),
    );
  };

  const handleRemoveRule = (ruleId: string) => {
    setValidationError(null);
    setRules((prev) => prev.filter((rule) => rule.id !== ruleId));
  };

  const handleApply = () => {
    const hasMissingValue = rules.some(
      (rule) =>
        !rule.fieldKey || (!isValuelessFilterOperator(rule.operator) && !(rule.value ?? "").trim()),
    );
    if (hasMissingValue) {
      setValidationError(
        t("crud.table.filterValidationRequired", {
          defaultValue: "Enter a value for every active condition.",
        }),
      );
      return;
    }
    setValidationError(null);
    onApply({
      logic,
      rules: rules.map((r) => ({
        ...r,
        value: isValuelessFilterOperator(r.operator) ? undefined : (r.value ?? "").trim(),
      })),
    });
    onClose?.();
  };

  const handleReset = () => {
    setValidationError(null);
    setRules([]);
    setLogic("AND");
    onApply({ logic: "AND", rules: [] });
    onClose?.();
  };

  return (
    <div data-testid="datagrid-filter-builder" className="flex flex-col gap-3">
      {showHeader && (
        <div className="flex items-center justify-between gap-2 border-b border-nx-line pb-2">
          <span className="text-sm font-semibold text-nx-ink">
            {t("crud.table.advancedFilters", { defaultValue: "Advanced filters" })}
          </span>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t("common.close", { defaultValue: "Close" })}
              className={cn("h-7 w-7 p-0 text-nx-ink-3 hover:text-nx-ink", styles.touchTarget)}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {/* Flat AND / OR combinator */}
      <fieldset
        aria-label={t("crud.table.filterLogicLabel", { defaultValue: "Filter match mode" })}
        className="m-0 inline-flex w-fit items-center gap-1 rounded-nx-md border border-nx-line bg-nx-ground p-0.5"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="filter-logic-and"
          aria-pressed={logic === "AND"}
          onClick={() => setLogic("AND")}
          className={cn(
            "h-7 px-2.5 text-xs",
            styles.touchRowTarget,
            logic === "AND"
              ? "bg-nx-raised font-semibold text-nx-ink"
              : "text-nx-ink-3 hover:text-nx-ink",
          )}
        >
          {t("crud.table.matchAllAnd", { defaultValue: "Match all (AND)" })}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="filter-logic-or"
          aria-pressed={logic === "OR"}
          onClick={() => setLogic("OR")}
          className={cn(
            "h-7 px-2.5 text-xs",
            styles.touchRowTarget,
            logic === "OR"
              ? "bg-nx-raised font-semibold text-nx-ink"
              : "text-nx-ink-3 hover:text-nx-ink",
          )}
        >
          {t("crud.table.matchAnyOr", { defaultValue: "Match any (OR)" })}
        </Button>
      </fieldset>

      {/* Rule Rows */}
      <div className="custom-scrollbar max-h-[300px] space-y-2 overflow-y-auto pe-1">
        {rules.length === 0 ? (
          <p className="rounded-nx-md border border-nx-line bg-nx-ground px-3 py-4 text-center text-xs text-nx-ink-3">
            {t("crud.table.noActiveFilters", { defaultValue: "No conditions added yet." })}
          </p>
        ) : (
          rules.map((rule, idx) => {
            const activeField = fields.find((f) => f.key === rule.fieldKey) ?? fields[0];
            const allowedOperators = activeField?.operators?.length
              ? activeField.operators
              : getOperatorsForFilterFieldType(activeField?.type);
            const hideValue = isValuelessFilterOperator(rule.operator);
            const enumOptions =
              activeField?.type === "boolean"
                ? [
                    { value: "true", label: t("common.yes", { defaultValue: "Yes" }) },
                    { value: "false", label: t("common.no", { defaultValue: "No" }) },
                  ]
                : activeField?.options;

            return (
              <div
                key={rule.id}
                data-testid={`filter-rule-row-${idx}`}
                className="flex flex-wrap items-center gap-1.5 rounded-nx-md border border-nx-line-hi bg-nx-ground p-2"
              >
                <GenericSelect
                  type="single"
                  aria-label={t("crud.table.filterFieldPlaceholder", { defaultValue: "Field" })}
                  options={fields.map((f) => ({ value: f.key, label: f.label }))}
                  value={rule.fieldKey}
                  onValueChange={(val: string | string[]) =>
                    handleFieldChange(rule.id, typeof val === "string" ? val : val[0])
                  }
                  allowClear={false}
                  className="h-8 min-w-[120px] flex-1 text-xs"
                />

                <GenericSelect
                  type="single"
                  aria-label={t("crud.table.filterOperatorPlaceholder", {
                    defaultValue: "Operator",
                  })}
                  options={allowedOperators.map((op) => ({
                    value: op,
                    label: getOperatorLabel(op),
                  }))}
                  value={rule.operator}
                  onValueChange={(val: string | string[]) =>
                    handleOperatorChange(
                      rule.id,
                      (typeof val === "string" ? val : val[0]) as DataGridFilterOperator,
                    )
                  }
                  allowClear={false}
                  className="h-8 min-w-[120px] flex-1 text-xs"
                />

                {!hideValue &&
                  (enumOptions && enumOptions.length > 0 ? (
                    <GenericSelect
                      type="single"
                      aria-label={t("crud.table.filterValuePlaceholder", {
                        defaultValue: "Value...",
                      })}
                      options={enumOptions}
                      value={rule.value ?? ""}
                      onValueChange={(val: string | string[]) =>
                        handleValueChange(rule.id, typeof val === "string" ? val : val[0])
                      }
                      placeholder={t("crud.table.filterValuePlaceholder", {
                        defaultValue: "Value...",
                      })}
                      allowClear={false}
                      className="h-8 min-w-[130px] flex-1 text-xs"
                    />
                  ) : (
                    <Input
                      type={
                        activeField?.type === "number"
                          ? "number"
                          : activeField?.type === "date"
                            ? "date"
                            : "text"
                      }
                      data-testid={`filter-rule-value-${idx}`}
                      aria-label={
                        activeField?.placeholder ??
                        t("crud.table.filterValuePlaceholder", { defaultValue: "Value..." })
                      }
                      placeholder={
                        activeField?.placeholder ??
                        t("crud.table.filterValuePlaceholder", { defaultValue: "Value..." })
                      }
                      value={rule.value ?? ""}
                      onChange={(e) => handleValueChange(rule.id, e.target.value)}
                      className="h-8 min-w-[130px] flex-1 text-xs"
                    />
                  ))}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  data-testid={`filter-rule-remove-${idx}`}
                  onClick={() => handleRemoveRule(rule.id)}
                  aria-label={t("common.delete", { defaultValue: "Remove" })}
                  className={cn(
                    "h-8 w-8 shrink-0 p-0 text-nx-ink-3 hover:text-nx-danger",
                    styles.touchTarget,
                  )}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            );
          })
        )}
      </div>

      {validationError && (
        <p role="alert" className="text-xs font-medium text-nx-danger">
          {validationError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-nx-line pt-2.5">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="filter-builder-add-rule"
            disabled={fields.length === 0}
            onClick={handleAddRule}
            className={cn("h-8 gap-1.5 px-2.5 text-xs", styles.touchRowTarget)}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{t("crud.table.addFilterRule", { defaultValue: "Add condition" })}</span>
          </Button>
          {rules.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="filter-builder-reset"
              onClick={handleReset}
              className={cn("h-8 gap-1 px-2 text-xs text-nx-ink-2", styles.touchRowTarget)}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{t("crud.table.resetFilters", { defaultValue: "Reset" })}</span>
            </Button>
          )}
        </div>

        <div className="ms-auto flex items-center gap-1.5">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="filter-builder-cancel"
              onClick={onClose}
              className={cn("h-8 px-2.5 text-xs", styles.touchRowTarget)}
            >
              {t("common.cancel", { defaultValue: "Cancel" })}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            data-testid="filter-builder-apply"
            onClick={handleApply}
            className={cn("h-8 px-3 text-xs", styles.touchRowTarget)}
          >
            {t("crud.table.applyFilters", { defaultValue: "Apply filters" })}
          </Button>
        </div>
      </div>
    </div>
  );
}
