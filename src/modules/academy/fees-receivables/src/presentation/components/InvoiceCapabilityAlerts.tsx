"use client";

import React from "react";
import { AlertCircle, Info, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription } from "@core/ui/alert";
import type { AcademyFeeReceivableItem } from "../../domain/entities/AcademyReceivable";

interface InvoiceCapabilityAlertsProps {
  item: AcademyFeeReceivableItem;
}

/**
 * Displays contextual capability, waiver, and overdue alerts inside the invoice
 * reconciliation drawer without fabricating Finance paid states.
 */
export function InvoiceCapabilityAlerts({ item }: InvoiceCapabilityAlertsProps) {
  const { t } = useI18n();
  const isExternal =
    item.settlementMode === "ExternalSettlement" ||
    item.billingStatus === "PendingExternalReference" ||
    item.billingStatus === "ExternallyConfirmed";
  const isFree =
    item.settlementMode === "FreeNonCommercial" || item.billingStatus === "FreeNonCommercial";

  return (
    <>
      {item.isOverdue && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>
            {t("academy.feesReceivables.details.overdueAlert", { days: item.daysOverdue })}
          </AlertDescription>
        </Alert>
      )}

      {item.billingStatus === "FinanceUnavailable" && (
        <Alert>
          <ShieldAlert className="h-4 w-4 text-nx-warning" aria-hidden="true" />
          <AlertDescription>
            {t("academy.feesReceivables.details.financeUnavailableNotice")}
          </AlertDescription>
        </Alert>
      )}

      {isExternal && (
        <Alert>
          <Info className="h-4 w-4 text-nx-accent" aria-hidden="true" />
          <AlertDescription>
            {t("academy.feesReceivables.details.externalConfirmedNotice")}
          </AlertDescription>
        </Alert>
      )}

      {isFree && (
        <Alert>
          <Info className="h-4 w-4 text-nx-ink-2" aria-hidden="true" />
          <AlertDescription>
            {t("academy.feesReceivables.details.freeNonCommercialNotice")}
          </AlertDescription>
        </Alert>
      )}

      {item.billingStatus === "Waived" && (
        <Alert>
          <ShieldAlert className="h-4 w-4 text-nx-accent" aria-hidden="true" />
          <AlertDescription>
            <strong className="block text-xs">
              {t("academy.feesReceivables.details.waiverProvenance")}
            </strong>
            <span className="text-xs text-nx-ink-2">
              {item.notes || t("academy.feesReceivables.details.waiverNotice")}
            </span>
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}
