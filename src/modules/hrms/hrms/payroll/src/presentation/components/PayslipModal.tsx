"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate, formatHrmsDateTime } from "../../../../shared/utils/hrmsDateFormat";
import type { EmployeePayslip } from "../../domain/entities/PayrollEntities";
import { Printer, ShieldCheck, Building2, CheckCircle2 } from "lucide-react";

interface Props {
  payslip: EmployeePayslip | null;
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
}

export function PayslipModal({ payslip, isOpen, onClose, isLoading }: Props) {
  const { t, language } = useI18n();

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink sm:max-w-3xl print:p-0 print:border-none">
        <DialogHeader className="print:hidden">
          <div className="flex items-center justify-between pe-4">
            <DialogTitle className="text-lg font-semibold text-nx-ink">
              {t("hrms.payroll.viewPayslip")}
            </DialogTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="border-nx-line text-nx-ink hover:bg-nx-raised"
              >
                <Printer className="me-1.5 h-3.5 w-3.5" />
                {t("hrms.payroll.printPayslip")}
              </Button>
            </div>
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-48 items-center justify-center text-sm text-nx-ink-3">
            {t("hrms.payroll.loadingPayslip")}
          </div>
        ) : !payslip ? (
          <div className="p-6 text-sm text-nx-ink-3">{t("hrms.payroll.payslipNotFound")}</div>
        ) : (
          <div className="space-y-6 pt-2 font-sans">
            {/* Header / Document Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-nx-line pb-4 gap-2">
              <div>
                <span className="text-xs uppercase tracking-wider text-nx-ink-3">
                  {t("hrms.payroll.officialPayslip")}
                </span>
                <h3 className="text-xl font-bold text-nx-ink">{payslip.employeeName}</h3>
                <p className="text-xs text-nx-ink-2 font-mono">
                  {payslip.employeeCode} {payslip.jobTitle ? `• ${payslip.jobTitle}` : ""}
                </p>
              </div>
              <div className="text-end">
                <span className="text-xs text-nx-ink-3">{t("hrms.payroll.runNumber")}</span>
                <p className="font-mono text-sm font-bold text-nx-ink">{payslip.runNumber}</p>
                <span className="text-xs text-nx-ink-3">
                  {payslip.periodName} ({formatHrmsDate(payslip.startDate, language)} -{" "}
                  {formatHrmsDate(payslip.endDate, language)})
                </span>
              </div>
            </div>

            {/* Status & Payment Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={
                  payslip.runStatus === "Finalized"
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-warning/30 bg-warning/10 text-warning"
                }
              >
                {payslip.runStatus === "Finalized"
                  ? t("hrms.payroll.statusFinalized")
                  : payslip.runStatus === "NeedsReview"
                    ? t("hrms.payroll.statusNeedsReview")
                    : payslip.runStatus === "Draft"
                      ? t("hrms.payroll.statusDraft")
                      : payslip.runStatus}
              </Badge>

              {payslip.paymentReference && (
                <Badge
                  variant="outline"
                  className={
                    payslip.paymentStatus === "Reconciled"
                      ? "border-success/30 bg-success/10 text-success"
                      : "border-info/30 bg-info/10 text-info"
                  }
                >
                  <CheckCircle2 className="me-1 h-3 w-3 inline" />
                  {payslip.paymentMethod === "BankTransfer"
                    ? t("hrms.payroll.paymentMethodBankTransfer")
                    : payslip.paymentMethod === "Cheque"
                      ? t("hrms.payroll.paymentMethodCheque")
                      : payslip.paymentMethod === "Cash"
                        ? t("hrms.payroll.paymentMethodCash")
                        : payslip.paymentMethod === "InstaPay"
                          ? t("hrms.payroll.paymentMethodInstaPay")
                          : payslip.paymentMethod}
                  : {payslip.paymentReference} (
                  {payslip.paymentStatus === "Reconciled"
                    ? t("hrms.payroll.reconciledStatusLabel")
                    : t("hrms.payroll.unverifiedStatusLabel")}
                  )
                </Badge>
              )}
            </div>

            {/* Grid 1: Earnings vs Deductions Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Earnings Column */}
              <div className="rounded-xl border border-nx-line bg-nx-surface p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-nx-line pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                    {t("hrms.payroll.grossEarnings")}
                  </h4>
                  <span className="font-mono text-sm font-bold text-nx-ink">
                    EGP{" "}
                    {payslip.grossEarnings.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 text-nx-ink-2">
                    <span>
                      {t("hrms.payroll.baseEarningsLabel")} ({payslip.wageBasis})
                    </span>
                    <span className="font-mono font-medium text-nx-ink">
                      EGP{" "}
                      {payslip.baseEarnings.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  {payslip.recurringAllowances > 0 && (
                    <div className="flex justify-between py-1 text-nx-ink-2">
                      <span>{t("hrms.payroll.allowancesLabel")}</span>
                      <span className="font-mono font-medium text-nx-ink">
                        EGP{" "}
                        {payslip.recurringAllowances.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}
                  {payslip.approvedOvertimeEarnings > 0 && (
                    <div className="flex justify-between py-1 text-nx-ink-2">
                      <span>{t("hrms.payroll.approvedOvertimeLabel")}</span>
                      <span className="font-mono font-medium text-nx-ink">
                        EGP{" "}
                        {payslip.approvedOvertimeEarnings.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}
                  {payslip.oneOffEarnings > 0 && (
                    <div className="flex justify-between py-1 text-nx-ink-2">
                      <span>{t("hrms.payroll.bonusesCommissionsLabel")}</span>
                      <span className="font-mono font-medium text-nx-ink">
                        EGP{" "}
                        {payslip.oneOffEarnings.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Statutory Withholdings Column */}
              <div className="rounded-xl border border-nx-line bg-nx-surface p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-nx-line pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-destructive">
                    {t("hrms.payroll.withholdingsDeductionsHeading")}
                  </h4>
                  <span className="font-mono text-sm font-bold text-destructive">
                    - EGP{" "}
                    {(
                      payslip.totalEmployeeWithholdings + payslip.authorizedDeductions
                    ).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between py-1 text-nx-ink-2">
                    <span>{t("hrms.payroll.employeeSocialInsurance")}</span>
                    <span className="font-mono font-medium text-destructive">
                      - EGP{" "}
                      {payslip.employeeSocialInsurance.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 text-nx-ink-2">
                    <span>{t("hrms.payroll.incomeTaxWithholding")}</span>
                    <span className="font-mono font-medium text-destructive">
                      - EGP{" "}
                      {payslip.incomeTaxWithholding.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 text-nx-ink-2">
                    <span>{t("hrms.payroll.martyrsFund")}</span>
                    <span className="font-mono font-medium text-destructive">
                      - EGP{" "}
                      {payslip.martyrsFund.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  {payslip.authorizedDeductions > 0 && (
                    <div className="flex justify-between py-1 text-nx-ink-2">
                      <span>{t("hrms.payroll.authorizedDeductions")}</span>
                      <span className="font-mono font-medium text-destructive">
                        - EGP{" "}
                        {payslip.authorizedDeductions.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Net Pay Banner */}
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-5 flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider text-primary font-bold">
                  {t("hrms.payroll.reconciledNetPay")}
                </span>
                <p className="text-xs text-nx-ink-2 mt-0.5">{t("hrms.payroll.netPaySubtext")}</p>
              </div>
              <div className="text-end">
                <span className="font-mono text-2xl sm:text-3xl font-extrabold text-nx-ink">
                  EGP{" "}
                  {payslip.netPayable.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>

            {/* Employer Liability Note */}
            <div className="rounded-xl border border-nx-line bg-nx-raised p-4">
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-nx-ink-3 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-nx-ink">
                      {t("hrms.payroll.employerSocialInsurance")}
                    </span>
                    <span className="font-mono text-xs font-bold text-nx-ink">
                      EGP{" "}
                      {payslip.employerSocialInsurance.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-nx-ink-3">
                    {t("hrms.payroll.employerContributionNotice")}
                  </p>
                </div>
              </div>
            </div>

            {/* Disclaimer & Footer */}
            <div className="border-t border-nx-line pt-4 text-center text-[11px] text-nx-ink-3">
              {t("hrms.payroll.generatedSecurelyFooter", {
                date: formatHrmsDateTime(payslip.generatedAtUtc, language),
              })}
            </div>

            <div className="flex justify-end pt-2 print:hidden">
              <Button variant="outline" onClick={onClose}>
                {t("hrms.payroll.close")}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
