"use client";

import { Card } from "@core/ui/card";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { EmptyState } from "@core/ui/empty-state";
import { Receipt } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { FinanceNav } from "../../../../src/presentation/components/FinanceNav";
import { ExpensesSubNav } from "./ExpensesSubNav";

interface ExpenseWorkspaceFrameProps {
  canViewExpenses: boolean;
  canViewLegal: boolean;
  legalEntities: { id: string; name: string }[];
  legalEntityId: string;
  onSelectLegalEntity: (id: string) => void;
  showLegalPicker?: boolean;
  children: React.ReactNode;
}

export function ExpenseWorkspaceFrame({
  canViewExpenses,
  canViewLegal,
  legalEntities,
  legalEntityId,
  onSelectLegalEntity,
  showLegalPicker = true,
  children,
}: ExpenseWorkspaceFrameProps) {
  useModuleLocales(() => import("../../../../locales"), "finance");
  useModuleLocales(() => import("../../../locales"), "finance.expenses");
  const { t, direction } = useI18n();

  return (
    <div dir={direction} className="space-y-5 p-4 md:p-6">
      <FinanceNav />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-nx-ink md:text-2xl">
            {t("financeExpenses.workspaceTitle")}
          </h1>
          <p className="text-sm text-nx-ink-3">{t("financeExpenses.subtitle")}</p>
        </div>

        {showLegalPicker && canViewLegal && legalEntities.length > 0 && (
          <div className="flex w-full flex-col gap-1 sm:w-72">
            <Label htmlFor="expense-legal-entity" className="text-xs font-medium text-nx-ink-2">
              {t("financeExpenses.legalEntity")}
            </Label>
            <Select value={legalEntityId} onValueChange={onSelectLegalEntity}>
              <SelectTrigger
                id="expense-legal-entity"
                className="border-nx-line bg-nx-surface text-nx-ink"
              >
                <SelectValue placeholder={t("financeExpenses.chooseLegal")} />
              </SelectTrigger>
              <SelectContent>
                {legalEntities.map((le) => (
                  <SelectItem key={le.id} value={le.id}>
                    {le.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <ExpensesSubNav legalEntityId={legalEntityId} />

      {!canViewExpenses ? (
        <EmptyState
          icon={Receipt}
          title={t("financeExpenses.permissionDenied")}
          description={t("finance.common.permissionDescription")}
        />
      ) : showLegalPicker && !canViewLegal && !legalEntityId ? (
        <EmptyState
          icon={Receipt}
          title={t("financeExpenses.legalPermission")}
          description={t("financeExpenses.chooseLegalHint")}
        />
      ) : showLegalPicker && legalEntities.length === 0 && !legalEntityId ? (
        <Card className="border-nx-line bg-nx-surface p-6 text-sm text-nx-ink-3">
          {t("financeExpenses.noLegalEntities")}
        </Card>
      ) : (
        children
      )}
    </div>
  );
}
