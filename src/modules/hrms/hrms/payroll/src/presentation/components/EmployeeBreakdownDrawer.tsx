"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { useI18n } from "@core/providers/i18n-provider";
import type { PayrollEmployeeDetail } from "../../domain/entities/PayrollEntities";
import { AlertTriangle, ShieldCheck, Building2, Wallet } from "lucide-react";

interface Props {
  detail: PayrollEmployeeDetail | null;
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
}

export function EmployeeBreakdownDrawer({
  detail,
  isOpen,
  onClose,
  isLoading,
}: Props) {
  const { t } = useI18n();

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-center justify-between pr-4">
            <DialogTitle className="text-lg font-semibold text-nx-ink">
              {t("hrms.payroll.employeeBreakdown")}
            </DialogTitle>
            {detail?.requiresReview && (
              <Badge className="border-warning/20 bg-warning/10 text-warning">
                <AlertTriangle className="mr-1 h-3 w-3 inline" />
                {t("hrms.payroll.reviewRequired")}
              </Badge>
            )}
          </div>
        </DialogHeader>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-sm text-nx-ink-3">
            {t("hrms.payroll.loadingBreakdown")}
          </div>
        ) : !detail ? (
          <div className="p-4 text-sm text-nx-ink-3">{t("hrms.payroll.noDetailsAvailable")}</div>
        ) : (
          <div className="space-y-6 pt-2">
            {/* Employee Header Info */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-nx-line bg-nx-raised/40 p-4 sm:grid-cols-4">
              <div>
                <span className="text-xs text-nx-ink-3">{t("hrms.payroll.employee")}</span>
                <p className="font-semibold text-nx-ink">{detail.staffName}</p>
                {detail.employeeCode && (
                  <span className="font-mono text-xs text-nx-ink-2">{detail.employeeCode}</span>
                )}
              </div>
              <div>
                <span className="text-xs text-nx-ink-3">{t("hrms.payroll.department")}</span>
                <p className="text-sm font-medium text-nx-ink">
                  {detail.departmentName || t("hrms.payroll.generalDepartment")}
                </p>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3">{t("hrms.payroll.wageBasis")}</span>
                <p className="text-sm font-medium text-nx-ink">
                  <Badge variant="outline" className="border-nx-line bg-nx-surface">
                    {detail.wageBasis}
                  </Badge>
                </p>
              </div>
              <div>
                <span className="text-xs text-nx-ink-3">{t("hrms.payroll.payableUnits")}</span>
                <p className="font-mono text-sm font-bold text-nx-ink">{detail.payableUnits.toLocaleString()}</p>
              </div>
            </div>

            {/* Review Notes Alert if Present */}
            {detail.requiresReview && detail.reviewNotes && (
              <div className="rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-xs text-warning">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">{t("hrms.payroll.reviewNotes")}: </span>
                    {detail.reviewNotes}
                  </div>
                </div>
              </div>
            )}

            {/* Core Financial Totals */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-primary font-semibold">{t("hrms.payroll.grossEarnings")}</span>
                  <Wallet className="h-4 w-4 text-primary" />
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
                  EGP {detail.grossEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-destructive font-semibold">{t("hrms.payroll.statutoryWithholdings")}</span>
                  <ShieldCheck className="h-4 w-4 text-destructive" />
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-destructive">
                  - EGP {(detail.employeeStatutoryWithholdings + detail.recordedDeductions).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>

              <div className="rounded-xl border border-success/20 bg-success/5 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-success font-semibold">{t("hrms.payroll.netPayable")}</span>
                  <span className="text-[10px] font-mono text-success">{t("hrms.payroll.netLabel")}</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">
                  EGP {detail.netPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            {/* Statutory Employer Liability Card (Isolated from Net Pay) */}
            <div className="rounded-xl border border-nx-line bg-nx-raised/30 p-4">
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-nx-ink-2 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-nx-ink">
                      {t("hrms.payroll.employerSocialInsurance")}
                    </span>
                    <span className="font-mono text-sm font-bold text-nx-ink">
                      EGP {detail.employerSocialInsuranceTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-nx-ink-3">
                    {t("hrms.payroll.employerContributionNotice")}
                  </p>
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-nx-ink">
                  {t("hrms.payroll.lineItems")} ({detail.lineItems.length})
                </h4>
              </div>

              <div className="overflow-hidden rounded-xl border border-nx-line bg-nx-surface">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-nx-line bg-nx-raised/60 text-nx-ink-3">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">{t("hrms.payroll.lineType")}</th>
                      <th className="py-2.5 px-3 font-medium">{t("hrms.payroll.lineName")}</th>
                      <th className="py-2.5 px-3 font-medium">{t("hrms.payroll.notes")}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{t("hrms.payroll.amount")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nx-line">
                    {detail.lineItems.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-nx-ink-3">
                          {t("hrms.payroll.noLineItemsCalculated")}
                        </td>
                      </tr>
                    ) : (
                      detail.lineItems.map((li) => {
                        const isDeduction =
                          li.lineType === "EmployeeSocialInsurance" ||
                          li.lineType === "IncomeTaxWithholding" ||
                          li.lineType === "MartyrsFund" ||
                          li.lineType === "AuthorizedDeduction";

                        const isEmployer = li.lineType === "EmployerSocialInsurance";

                        return (
                          <tr key={li.id} className="hover:bg-nx-raised/30">
                            <td className="py-2.5 px-3">
                              <Badge
                                variant="outline"
                                className={
                                  li.lineType === "BaseWage"
                                    ? "border-primary/30 bg-primary/10 text-primary"
                                    : li.lineType === "Allowance"
                                    ? "border-info/30 bg-info/10 text-info"
                                    : li.lineType === "Overtime"
                                    ? "border-success/30 bg-success/10 text-success"
                                    : isDeduction
                                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                                    : isEmployer
                                    ? "border-nx-line bg-nx-raised text-nx-ink-2"
                                    : "border-nx-line bg-nx-raised text-nx-ink-2"
                                }
                              >
                                {li.lineType}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-medium text-nx-ink">{li.description}</div>
                            </td>
                            <td className="py-2.5 px-3 text-nx-ink-3">
                              {li.calculationDetails || "-"}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono font-semibold ${
                                isDeduction
                                  ? "text-destructive"
                                  : isEmployer
                                  ? "text-nx-ink-3"
                                  : "text-nx-ink"
                              }`}
                            >
                              {isDeduction ? "- " : isEmployer ? `${t("hrms.payroll.employerCostPrefix")} ` : ""}
                              EGP {li.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-2">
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
