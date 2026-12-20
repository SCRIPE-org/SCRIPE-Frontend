"use client";

import React from "react";
import { CheckCircle2, CreditCard, FileText, Receipt } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useNavigationFeatureEnabled } from "@core/navigation/presentation/hooks/useNavigationFeatureEnabled";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import { preferredName } from "@modules/academy/shared";
import type { AcademyFeeReceivableItem } from "../../domain/entities/AcademyReceivable";
import { InvoiceCapabilityAlerts } from "./InvoiceCapabilityAlerts";
import { getBillingStatusVariant, resolveBillingStatusLabel } from "./billing-status";

interface InvoiceDetailPanelProps {
  item: AcademyFeeReceivableItem;
  onNotifyAction: (messageKey: string) => void;
  financeEnabled?: boolean;
}

export function InvoiceDetailPanel({
  item,
  onNotifyAction,
  financeEnabled,
}: InvoiceDetailPanelProps) {
  const { t, language } = useI18n();
  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";
  const navFinanceEnabled = useNavigationFeatureEnabled({
    workspaceKey: "finance",
    featureFlag: "Finance.Enabled",
    routePrefixes: ["/finance"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const isFinanceEnabled = financeEnabled ?? navFinanceEnabled;
  const isNonNativeSettlement =
    item.billingStatus === "FinanceUnavailable" ||
    item.billingStatus === "FreeNonCommercial" ||
    item.billingStatus === "PendingExternalReference" ||
    item.billingStatus === "ExternallyConfirmed" ||
    item.settlementMode === "ExternalSettlement" ||
    item.settlementMode === "FreeNonCommercial";
  const allowFinanceActions = isFinanceEnabled && !isNonNativeSettlement;

  const athleteName =
    preferredName(item.athleteNameEn, item.athleteNameAr, language) ||
    t("academy.feesReceivables.details.unassignedAthlete");
  const programName = preferredName(item.programNameEn, item.programNameAr, language);
  const offeringName = preferredName(item.offeringNameEn, item.offeringNameAr, language);
  const invoiceRef =
    item.financeInvoiceReference ||
    item.externalSettlementReference ||
    t("academy.feesReceivables.details.noInvoiceAssigned");

  const formatMoney = (amount: number) =>
    `${amount.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${item.priceCurrency}`;

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-nx-line bg-nx-raised p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-nx-ink truncate">
              <bdi>{athleteName}</bdi>
            </h3>
            <p className="text-xs text-nx-ink-2 truncate">
              <bdi>
                {programName} · {offeringName}
              </bdi>
            </p>
          </div>
          <Badge variant={getBillingStatusVariant(item.billingStatus)}>
            {resolveBillingStatusLabel(item.billingStatus, t)}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-nx-line text-xs">
          <div>
            <span className="text-nx-ink-3 block">
              {item.settlementMode === "ExternalSettlement"
                ? t("academy.feesReceivables.details.externalSettlementRef")
                : t("academy.feesReceivables.details.invoiceReference")}
            </span>
            <span className="font-mono font-semibold text-nx-ink">{invoiceRef}</span>
          </div>
          <div>
            <span className="text-nx-ink-3 block">
              {t("academy.feesReceivables.table.enrollmentDate")}
            </span>
            <span className="text-nx-ink">{item.enrollmentDate || "—"}</span>
          </div>
          <div>
            <span className="text-nx-ink-3 block">
              {t("academy.feesReceivables.details.issuedAt")}
            </span>
            <span className="text-nx-ink">
              {item.issuedAtUtc ? new Date(item.issuedAtUtc).toLocaleDateString(locale) : "—"}
            </span>
          </div>
          <div>
            <span className="text-nx-ink-3 block">
              {t("academy.feesReceivables.details.dueAt")}
            </span>
            <span className="text-nx-ink">
              {item.dueAtUtc ? new Date(item.dueAtUtc).toLocaleDateString(locale) : "—"}
            </span>
          </div>
        </div>
      </div>

      <InvoiceCapabilityAlerts item={item} />

      <div className="rounded-xl border border-nx-line bg-nx-raised p-4 space-y-2 text-xs">
        <h4 className="font-semibold text-nx-ink">
          {t("academy.feesReceivables.details.billingBreakdown")}
        </h4>
        <div className="space-y-1.5 divide-y divide-nx-line">
          <div className="flex justify-between py-1.5">
            <span className="text-nx-ink-2">{t("academy.feesReceivables.table.quote")}</span>
            <span dir="ltr" className="font-mono tabular-nums text-nx-ink">
              {formatMoney(item.quoteAmount)}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-nx-ink-2">{t("academy.feesReceivables.table.invoiced")}</span>
            <span dir="ltr" className="font-mono tabular-nums text-nx-ink">
              {formatMoney(item.totalInvoicedAmount)}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-nx-ink-2">{t("academy.feesReceivables.table.paid")}</span>
            <span dir="ltr" className="font-mono tabular-nums text-nx-accent font-semibold">
              {formatMoney(item.paidAmount)}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-nx-ink-2">{t("academy.feesReceivables.table.balance")}</span>
            <span dir="ltr" className="font-mono tabular-nums text-nx-ink font-semibold">
              {formatMoney(item.outstandingAmount)}
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-nx-line bg-nx-raised p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-nx-ink">
            {t("academy.feesReceivables.details.paymentAllocations")}
          </h4>
          <Badge variant="outline">{item.allocations.length}</Badge>
        </div>

        {item.allocations.length === 0 ? (
          <p className="text-nx-ink-2">{t("academy.feesReceivables.details.noAllocations")}</p>
        ) : (
          <div className="space-y-2">
            {item.allocations.map((alloc) => (
              <div
                key={alloc.paymentId}
                className="p-2.5 rounded-lg border border-nx-line bg-nx-surface space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span dir="ltr" className="font-mono tabular-nums font-semibold text-nx-ink">
                    {alloc.paymentNumber}
                  </span>
                  <span dir="ltr" className="font-mono tabular-nums font-semibold text-nx-accent">
                    {alloc.amount.toLocaleString(locale, { minimumFractionDigits: 2 })}{" "}
                    {alloc.currencyCode}
                  </span>
                </div>
                <div className="flex items-center justify-between text-nx-ink-2">
                  <span>
                    {alloc.receiptNumber
                      ? `${t("academy.feesReceivables.details.receiptNumber")}: ${alloc.receiptNumber}`
                      : "—"}
                  </span>
                  <span dir="ltr" className="tabular-nums">
                    {new Date(alloc.allocatedAtUtc).toLocaleDateString(locale)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {allowFinanceActions && (
        <div className="space-y-2 pt-2 border-t border-nx-line">
          <p className="text-xs font-semibold text-nx-ink-2">
            {t("academy.feesReceivables.details.quickActions")}
          </p>
          <div className="flex flex-wrap gap-2">
            {item.billingStatus === "Unbilled" && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onNotifyAction("academy.feesReceivables.generateInvoiceNotice")}
                className="gap-1.5"
              >
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("academy.feesReceivables.generateInvoice")}</span>
              </Button>
            )}
            {item.outstandingAmount > 0 &&
              item.billingStatus !== "Unbilled" &&
              item.billingStatus !== "Waived" &&
              item.billingStatus !== "Voided" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNotifyAction("academy.feesReceivables.recordPaymentNotice")}
                  className="gap-1.5"
                >
                  <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academy.feesReceivables.recordPayment")}</span>
                </Button>
              )}
            {item.allocations.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onNotifyAction("academy.feesReceivables.viewReceiptNotice")}
                className="gap-1.5"
              >
                <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("academy.feesReceivables.viewReceipt")}</span>
              </Button>
            )}
            {item.isOverdue &&
              item.billingStatus !== "Waived" &&
              item.billingStatus !== "Voided" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNotifyAction("academy.feesReceivables.reminderSent")}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academy.feesReceivables.sendReminder")}</span>
                </Button>
              )}
          </div>
        </div>
      )}
    </div>
  );
}

interface InvoiceDetailSheetProps {
  item: AcademyFeeReceivableItem | null;
  onClose: () => void;
  onNotifyAction: (messageKey: string) => void;
  financeEnabled?: boolean;
}

export function InvoiceDetailSheet({
  item,
  onClose,
  onNotifyAction,
  financeEnabled,
}: InvoiceDetailSheetProps) {
  const { t } = useI18n();

  return (
    <DetailSheet
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t("academy.feesReceivables.details.title")}
      side="end"
      width="lg"
    >
      <DetailSheetHeader>
        <h2 className="text-base font-bold text-nx-ink">
          {t("academy.feesReceivables.details.title")}
        </h2>
      </DetailSheetHeader>
      <DetailSheetBody className="p-5">
        {item && (
          <InvoiceDetailPanel
            item={item}
            onNotifyAction={onNotifyAction}
            financeEnabled={financeEnabled}
          />
        )}
      </DetailSheetBody>
      <DetailSheetFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("academy.feesReceivables.details.close")}
        </Button>
      </DetailSheetFooter>
    </DetailSheet>
  );
}
