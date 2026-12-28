"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceScopeOption } from "../../domain/entities/Finance";
import type { DraftInvoiceLine } from "../hooks/useFinanceIssueInvoice";

const NONE_SCOPE = "__none__";

/** Props for {@link FinanceInvoiceLineDraftsSection}. */
export interface FinanceInvoiceLineDraftsSectionProps {
  lines: DraftInvoiceLine[];
  isConsolidated: boolean;
  canViewBranches: boolean;
  branches: FinanceScopeOption[];
  onAddLine: () => void;
  onRemoveLine: (localId: string) => void;
  onUpdateLine: (localId: string, patch: Partial<DraftInvoiceLine>) => void;
}

/**
 * Editable draft invoice lines editor extracted from `FinanceIssueInvoiceDialog`
 * with optional per-line Branch scope pickers when issuing a `Consolidated` invoice.
 */
export function FinanceInvoiceLineDraftsSection({
  lines,
  isConsolidated,
  canViewBranches,
  branches,
  onAddLine,
  onRemoveLine,
  onUpdateLine,
}: FinanceInvoiceLineDraftsSectionProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-2 rounded-lg border border-nx-line bg-nx-raised p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-nx-ink">
          {t("finance.receivables.detail.linesTitle")}
        </span>
        <Button type="button" variant="outline" size="sm" onClick={onAddLine}>
          <Plus className="size-3.5" aria-hidden="true" />
          <span>{t("finance.receivables.issueDialog.addLine")}</span>
        </Button>
      </div>

      {lines.map((line) => (
        <div key={line.localId} className="grid gap-2 border-t border-nx-line pt-2 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <Input
              aria-label={t("finance.receivables.issueDialog.lineDescription")}
              placeholder={t("finance.receivables.issueDialog.lineDescription")}
              value={line.description}
              onChange={(e) => onUpdateLine(line.localId, { description: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              type="number"
              min="0.01"
              step="0.01"
              aria-label={t("finance.receivables.issueDialog.quantity")}
              placeholder={t("finance.receivables.issueDialog.quantity")}
              value={line.quantity}
              onChange={(e) => onUpdateLine(line.localId, { quantity: e.target.value })}
            />
          </div>
          <div className="sm:col-span-3">
            <Input
              type="number"
              min="0"
              step="0.01"
              aria-label={t("finance.receivables.issueDialog.unitAmount")}
              placeholder={t("finance.receivables.issueDialog.unitAmount")}
              value={line.unitAmount}
              onChange={(e) => onUpdateLine(line.localId, { unitAmount: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-end sm:col-span-2">
            {lines.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={t("finance.receivables.issueDialog.removeLine")}
                onClick={() => onRemoveLine(line.localId)}
              >
                <Trash2 className="size-4 text-nx-ink-2" aria-hidden="true" />
              </Button>
            )}
          </div>
          {isConsolidated && canViewBranches && (
            <div className="sm:col-span-12">
              <Select
                value={line.branchId || NONE_SCOPE}
                onValueChange={(val) =>
                  onUpdateLine(line.localId, { branchId: val === NONE_SCOPE ? "" : val })
                }
              >
                <SelectTrigger aria-label={t("finance.scope.branch")} className="h-8 text-xs">
                  <SelectValue placeholder={t("finance.scope.branch")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_SCOPE}>{t("finance.scope.allBranches")}</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
