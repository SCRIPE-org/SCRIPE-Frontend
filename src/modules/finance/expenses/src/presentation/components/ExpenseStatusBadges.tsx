"use client";

import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import {
  EXPENSE_PAYMENT_STATUS,
  EXPENSE_STATUS,
  type ExpensePaymentStatus,
  type ExpenseStatus,
} from "../../domain/entities/Expense";

export function ExpenseStatusBadge({ status }: { status: ExpenseStatus }) {
  const { t } = useI18n();
  const variant =
    status === EXPENSE_STATUS.Posted
      ? "default"
      : status === EXPENSE_STATUS.Rejected || status === EXPENSE_STATUS.Cancelled
        ? "destructive"
        : "secondary";
  return <Badge variant={variant}>{t(`financeExpenses.statuses.${status}`)}</Badge>;
}

export function ExpensePaymentStatusBadge({ status }: { status: ExpensePaymentStatus }) {
  const { t } = useI18n();
  const variant =
    status === EXPENSE_PAYMENT_STATUS.Paid
      ? "default"
      : status === EXPENSE_PAYMENT_STATUS.Outstanding
        ? "outline"
        : "secondary";
  return <Badge variant={variant}>{t(`financeExpenses.paymentStatuses.${status}`)}</Badge>;
}
