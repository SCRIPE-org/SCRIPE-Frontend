"use client";

import React, { useMemo } from "react";
import { Landmark, Download, FileSpreadsheet, AlertTriangle, Ban } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Input } from "@core/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { TanStackCrudTable } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { usePayrollBankFilesViewModel } from "../viewmodels/usePayrollBankFilesViewModel";
import {
  BANK_BATCH_STATUS_MAP,
  BANK_FILE_FORMAT_MAP,
  BANK_ITEM_STATUS_MAP,
  PAYMENT_CHANNEL_MAP,
  resolveEnumCode,
} from "../../../../shared/utils/enumNormalize";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payrollRunId?: string;
  runNumber?: string;
}

export function PayrollBankFilesDialog({ open, onOpenChange, payrollRunId, runNumber }: Props) {
  const { t } = useI18n();
  const canExport = usePermission(HRMS_PERMISSIONS.PAYROLL_BANK_FILE_EXPORT);
  const vm = usePayrollBankFilesViewModel(payrollRunId, open);

  const preview = vm.preview;
  const items = (preview?.items as Record<string, unknown>[] | undefined) ?? [];
  const hasActiveBatch = Boolean(preview?.hasExistingActiveBatch);

  const statusMeta = useMemo(
    (): Record<number, { label: string; variant: "default" | "destructive" | "secondary" }> => ({
      1: { label: t("hrms.payrollBankFiles.statusEligible"), variant: "default" },
      2: { label: t("hrms.payrollBankFiles.statusMissingBank"), variant: "destructive" },
      3: { label: t("hrms.payrollBankFiles.statusInvalidIban"), variant: "destructive" },
      4: { label: t("hrms.payrollBankFiles.statusZeroNet"), variant: "secondary" },
    }),
    [t],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-6xl max-h-[90vh] overflow-y-auto overflow-x-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-primary" />
            {t("hrms.payrollBankFiles.title")}
            {runNumber && (
              <span className="font-mono text-sm text-nx-ink-3" dir="ltr">
                ({runNumber})
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <Card className="flex items-start gap-2.5 border-warning/30 bg-warning/5 p-3 text-xs text-nx-ink-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>{t("hrms.payrollBankFiles.disclaimer")}</span>
          </Card>

          {preview && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card className="p-3">
                <div className="text-xs text-nx-ink-3">
                  {t("hrms.payrollBankFiles.totalEmployees")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold text-nx-ink">
                  {String(preview.totalEmployeesCount ?? 0)}
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-xs text-nx-ink-3">{t("hrms.payrollBankFiles.eligible")}</div>
                <div className="mt-1 font-mono text-xl font-bold text-success">
                  {String(preview.eligibleCount ?? 0)}
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-xs text-nx-ink-3">{t("hrms.payrollBankFiles.excluded")}</div>
                <div className="mt-1 font-mono text-xl font-bold text-destructive">
                  {String(preview.excludedCount ?? 0)}
                </div>
              </Card>
              <Card className="p-3">
                <div className="text-xs text-nx-ink-3">{t("hrms.payrollBankFiles.totalNet")}</div>
                <div className="mt-1 font-mono text-xl font-bold text-nx-ink" dir="ltr">
                  {preview.isRedacted
                    ? "•••"
                    : `${String(preview.currency ?? "EGP")} ${Number(
                        preview.totalEligibleNetAmount ?? 0,
                      ).toFixed(2)}`}
                </div>
              </Card>
            </div>
          )}

          {canExport && preview && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              {hasActiveBatch ? (
                <div className="text-xs text-warning">
                  {t("hrms.payrollBankFiles.activeBatchExists")}
                </div>
              ) : (
                <div />
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={hasActiveBatch || vm.isGenerating}
                  onClick={() => vm.generateBatch(1)}
                >
                  <FileSpreadsheet className="me-1.5 h-3.5 w-3.5" />
                  {t("hrms.payrollBankFiles.generateCsv")}
                </Button>
                <Button
                  size="sm"
                  disabled={hasActiveBatch || vm.isGenerating}
                  onClick={() => vm.generateBatch(2)}
                >
                  <FileSpreadsheet className="me-1.5 h-3.5 w-3.5" />
                  {t("hrms.payrollBankFiles.generateXlsx")}
                </Button>
              </div>
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <TanStackCrudTable
              tableId="hrms.payroll.bank-preview"
              data={items}
              loading={vm.isLoadingPreview}
              hideToolbar
              hidePagination
              columns={[
                {
                  key: "employeeName",
                  label: t("hrms.payrollBankFiles.colEmployee"),
                  render: (_v, r) => (
                    <div className="min-w-[150px] whitespace-nowrap">
                      <div className="font-medium text-nx-ink whitespace-nowrap">
                        {String(r.employeeName)}
                      </div>
                      <div className="font-mono text-xs text-nx-ink-3 whitespace-nowrap" dir="ltr">
                        {String(r.employeeCode)}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "paymentChannel",
                  label: t("hrms.payrollBankFiles.colChannel"),
                  render: (_v, r) => (
                    <Badge variant="outline" className="whitespace-nowrap">
                      {resolveEnumCode(r.paymentChannel, PAYMENT_CHANNEL_MAP) === 2
                        ? t("hrms.payrollBankFiles.channelCash")
                        : t("hrms.payrollBankFiles.channelBank")}
                    </Badge>
                  ),
                },
                {
                  key: "bankName",
                  label: t("hrms.payrollBankFiles.colBank"),
                  render: (_v, r) => (
                    <span className="text-xs text-nx-ink-2 whitespace-nowrap">
                      {r.bankName
                        ? `${String(r.bankName)}${r.bankBranchCode ? ` / ${String(r.bankBranchCode)}` : ""}`
                        : "—"}
                    </span>
                  ),
                },
                {
                  key: "maskedAccountNumber",
                  label: t("hrms.payrollBankFiles.colAccount"),
                  render: (_v, r) => (
                    <span className="font-mono text-xs whitespace-nowrap" dir="ltr">
                      {String(r.maskedAccountNumber ?? "—")}
                    </span>
                  ),
                },
                {
                  key: "maskedIban",
                  label: t("hrms.payrollBankFiles.colIban"),
                  render: (_v, r) => (
                    <span className="font-mono text-xs whitespace-nowrap" dir="ltr">
                      {String(r.maskedIban ?? "—")}
                    </span>
                  ),
                },
                {
                  key: "netPayableAmount",
                  label: t("hrms.payrollBankFiles.colNet"),
                  render: (_v, r) => (
                    <span className="font-mono font-semibold whitespace-nowrap" dir="ltr">
                      {preview?.isRedacted
                        ? "•••"
                        : `${String(r.currency ?? "EGP")} ${Number(r.netPayableAmount ?? 0).toFixed(2)}`}
                    </span>
                  ),
                },
                {
                  key: "validationStatus",
                  label: t("hrms.payrollBankFiles.colStatus"),
                  render: (_v, r) => {
                    const meta = statusMeta[resolveEnumCode(r.validationStatus, BANK_ITEM_STATUS_MAP)] ?? {
                      label: String(r.validationStatus),
                      variant: "secondary" as const,
                    };
                    return (
                      <Badge
                        variant={meta.variant}
                        className="whitespace-nowrap"
                        title={String(r.validationMessage ?? "")}
                      >
                        {meta.label}
                      </Badge>
                    );
                  },
                },
              ]}
            />
          </div>

          <div className="space-y-2 pt-2">
            <h3 className="text-sm font-semibold text-nx-ink">
              {t("hrms.payrollBankFiles.batchesTitle")}
            </h3>
            {vm.batches.length === 0 ? (
              <Card className="p-4 text-center text-xs text-nx-ink-3">
                {t("hrms.payrollBankFiles.noBatches")}
              </Card>
            ) : (
              <div className="space-y-2">
                {vm.batches.map((b) => {
                  const id = String(b.id);
                  const batchNumber = String(b.batchNumber);
                  const isVoided = resolveEnumCode(b.status, BANK_BATCH_STATUS_MAP) === 3;
                  return (
                    <Card key={id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-nx-ink whitespace-nowrap" dir="ltr">
                          {batchNumber}
                        </span>
                        <Badge variant={isVoided ? "destructive" : "default"} className="whitespace-nowrap">
                          {isVoided
                            ? t("hrms.payrollBankFiles.statusVoided")
                            : t("hrms.payrollBankFiles.statusGenerated")}
                        </Badge>
                        <Badge variant="outline" className="whitespace-nowrap">
                          {resolveEnumCode(b.format, BANK_FILE_FORMAT_MAP) === 2 ? "XLSX" : "CSV"}
                        </Badge>
                        <span className="text-nx-ink-3">
                          {t("hrms.payrollBankFiles.eligible")}: {String(b.eligibleCount ?? 0)}
                        </span>
                        {b.voidReason ? (
                          <span className="text-destructive">({String(b.voidReason)})</span>
                        ) : null}
                      </div>
                      {canExport && !isVoided && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void vm.downloadBatch(id, batchNumber, "csv")}
                          >
                            <Download className="me-1 h-3.5 w-3.5" />
                            {t("hrms.payrollBankFiles.downloadCsv")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void vm.downloadBatch(id, batchNumber, "xlsx")}
                          >
                            <Download className="me-1 h-3.5 w-3.5" />
                            {t("hrms.payrollBankFiles.downloadXlsx")}
                          </Button>
                          {vm.voidingBatchId === id ? (
                            <div className="flex items-center gap-1">
                              <Input
                                value={vm.voidReason}
                                onChange={(e) => vm.setVoidReason(e.target.value)}
                                placeholder={t("hrms.payrollBankFiles.voidReasonPlaceholder")}
                                className="h-8 w-44 text-xs"
                              />
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={!vm.voidReason.trim() || vm.isVoiding}
                                onClick={vm.confirmVoid}
                              >
                                {t("hrms.payrollBankFiles.confirmVoid")}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => vm.setVoidingBatchId(null)}
                              >
                                {t("hrms.payrollBankFiles.cancel")}
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive"
                              onClick={() => {
                                vm.setVoidingBatchId(id);
                                vm.setVoidReason("");
                              }}
                            >
                              <Ban className="me-1 h-3.5 w-3.5" />
                              {t("hrms.payrollBankFiles.voidBatch")}
                            </Button>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("hrms.payrollBankFiles.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
