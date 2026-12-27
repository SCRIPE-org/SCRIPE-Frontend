"use client";

import Link from "@core/routing/link";
import { ExternalLink, X } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinancePaymentMethod } from "../../domain/entities/Finance";
import type { useFinancePaymentsViewModel } from "../viewmodels/useFinancePaymentsViewModel";
import { FinanceStandaloneScopePickers } from "./FinanceStandaloneScopePickers";

const PAYMENT_METHODS: FinancePaymentMethod[] = ["Cash", "Card", "POS", "BankTransfer", "Other"];
const NONE_VALUE = "__none__";

/** Props for {@link FinancePaymentRecordCard}. */
export interface FinancePaymentRecordCardProps {
  model: ReturnType<typeof useFinancePaymentsViewModel>;
}

/**
 * Manual/external payment capture card supporting both open-invoice settlement
 * and standalone Branch/Site/Department-scoped payments without requiring Venue.
 */
export function FinancePaymentRecordCard({ model }: FinancePaymentRecordCardProps) {
  const { t } = useI18n();
  const openInvoices = model.invoices.filter((inv) => inv.outstandingAmount > 0);
  const effectiveStandalone = model.standaloneMode || !model.canAllocate;

  return (
    <Card data-testid="finance-payment-record-card">
      <CardHeader>
        <CardTitle>{t("finance.payments.recordTitle")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!model.canCreatePayment ? (
          <Alert variant="info">
            <AlertDescription>{t("finance.payments.readOnlyNotice")}</AlertDescription>
          </Alert>
        ) : (
          <>
            {model.canAllocate && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="finance-standalone-payment-toggle"
                  checked={model.standaloneMode}
                  onCheckedChange={(checked) => model.setStandaloneMode(Boolean(checked))}
                />
                <Label htmlFor="finance-standalone-payment-toggle">
                  {t("finance.payments.standaloneMode")}
                </Label>
              </div>
            )}

            {!effectiveStandalone ? (
              <div className="space-y-2">
                <Label>{t("finance.payments.linkToInvoice")}</Label>
                <Select
                  value={model.selectedInvoiceId || NONE_VALUE}
                  onValueChange={(val) => model.selectInvoice(val === NONE_VALUE ? "" : val)}
                >
                  <SelectTrigger aria-label={t("finance.payments.selectInvoice")}>
                    <SelectValue placeholder={t("finance.payments.selectInvoice")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE_VALUE}>
                      {t("finance.payments.selectInvoice")}
                    </SelectItem>
                    {openInvoices.map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} — {inv.currencyCode} {inv.outstandingAmount}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {model.venueEnabled && model.selectedInvoice?.reservationId && (
                  <Link
                    href={`/venue/bookings/${encodeURIComponent(model.selectedInvoice.reservationId)}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-nx-accent hover:underline"
                  >
                    <span>{t("finance.payments.viewBooking")}</span>
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3 rounded-lg border border-nx-line bg-nx-raised p-3">
                {model.canSearchContacts ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="finance-pay-contact-search">
                      {t("finance.payments.contactSearch")}
                    </Label>
                    {model.selectedContact ? (
                      <div className="flex items-center justify-between rounded-md border border-nx-line bg-nx-surface px-3 py-1.5">
                        <span className="text-sm font-medium text-nx-ink">
                          {model.selectedContact.displayName}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => model.setSelectedContact(null)}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Input
                          id="finance-pay-contact-search"
                          placeholder={t("finance.payments.contactSearchPlaceholder")}
                          value={model.contactSearch}
                          onChange={(e) => model.setContactSearch(e.target.value)}
                        />
                        {model.contacts.length > 0 && (
                          <div className="max-h-28 divide-y divide-nx-line overflow-y-auto rounded-md border border-nx-line bg-nx-surface">
                            {model.contacts.map((contact) => (
                              <Button
                                key={contact.id}
                                type="button"
                                variant="ghost"
                                className="h-auto w-full justify-start rounded-none px-3 py-1.5 text-sm"
                                onClick={() => model.setSelectedContact(contact)}
                              >
                                {contact.displayName}
                              </Button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="finance-pay-manual-contact">
                      {t("finance.payments.manualContactId")}
                    </Label>
                    <Input
                      id="finance-pay-manual-contact"
                      value={model.manualContactId}
                      onChange={(e) => model.setManualContactId(e.target.value)}
                    />
                  </div>
                )}

                <FinanceStandaloneScopePickers
                  scopeLevel={model.scopeLevel}
                  onScopeLevelChange={model.setScopeLevel}
                  branchId={model.recordBranchId}
                  onBranchChange={model.setRecordBranchId}
                  siteId={model.recordSiteId}
                  onSiteChange={model.setRecordSiteId}
                  departmentId={model.recordDepartmentId}
                  onDepartmentChange={model.setRecordDepartmentId}
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="finance-pay-amount">{t("finance.payments.amount")}</Label>
                <Input
                  id="finance-pay-amount"
                  type="number"
                  min={0.01}
                  step="0.01"
                  dir="ltr"
                  value={model.amount}
                  disabled={model.saving}
                  onChange={(e) => model.setAmount(e.target.value)}
                />
              </div>
              {effectiveStandalone && (
                <div className="space-y-1.5">
                  <Label htmlFor="finance-pay-currency">{t("finance.payments.currencyCode")}</Label>
                  <Input
                    id="finance-pay-currency"
                    maxLength={3}
                    dir="ltr"
                    value={model.currencyCode}
                    disabled={model.saving}
                    onChange={(e) => model.setCurrencyCode(e.target.value.toUpperCase())}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>{t("finance.payments.method")}</Label>
                <Select
                  value={model.method}
                  onValueChange={(val) => model.setMethod(val as FinancePaymentMethod)}
                >
                  <SelectTrigger aria-label={t("finance.payments.method")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {t(`finance.payments.methods.${pm}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="finance-pay-reference">{t("finance.payments.reference")}</Label>
                <Input
                  id="finance-pay-reference"
                  value={model.reference}
                  disabled={model.saving}
                  onChange={(e) => model.setReference(e.target.value)}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="finance-pay-reason">{t("finance.payments.reason")}</Label>
                <Input
                  id="finance-pay-reason"
                  value={model.reason}
                  disabled={model.saving}
                  onChange={(e) => model.setReason(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="button"
              disabled={model.saving}
              onClick={() => void model.submitRecordPayment()}
            >
              {model.saving
                ? t("finance.payments.savingAction")
                : t("finance.payments.recordAction")}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
