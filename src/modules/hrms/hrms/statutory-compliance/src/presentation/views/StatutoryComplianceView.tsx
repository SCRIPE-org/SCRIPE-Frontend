"use client";

import React from "react";
import { FileSpreadsheet, Download, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { TanStackCrudTable } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { useStatutoryComplianceViewModel } from "../viewmodels/useStatutoryComplianceViewModel";

export function StatutoryComplianceView() {
  const { t } = useI18n();
  const vm = useStatutoryComplianceViewModel();
  const canExport = usePermission(HRMS_PERMISSIONS.STATUTORY_COMPLIANCE_EXPORT);

  const si = vm.si;
  const tax = vm.tax;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
            <FileSpreadsheet className="h-6 w-6 text-primary" /> {t("statutoryCompliance.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("statutoryCompliance.subtitle")}</p>
        </div>
        <Select value={vm.activeRunId} onValueChange={vm.setSelectedRunId}>
          <SelectTrigger className="w-72">
            <SelectValue placeholder={t("statutoryCompliance.fields.payrollRun")} />
          </SelectTrigger>
          <SelectContent>
            {vm.finalizedRuns.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.runNumber} · {r.periodName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card className="flex items-center gap-2 border-primary/20 bg-primary/5 p-3 text-xs text-nx-ink-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
        {t("statutoryCompliance.formulaNote")}
      </Card>

      {!vm.activeRunId ? (
        <Card className="p-8 text-center text-sm text-nx-ink-3">
          {t("statutoryCompliance.empty")}
        </Card>
      ) : (
        <Tabs value={vm.tab} onValueChange={vm.setTab} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TabsList>
              <TabsTrigger value="si">{t("statutoryCompliance.tabs.socialInsurance")}</TabsTrigger>
              <TabsTrigger value="tax">{t("statutoryCompliance.tabs.incomeTax")}</TabsTrigger>
            </TabsList>
            {canExport && (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void vm.exportReport(vm.tab as "si" | "tax", "csv")}
                >
                  <Download className="me-1.5 h-3.5 w-3.5" /> CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void vm.exportReport(vm.tab as "si" | "tax", "xlsx")}
                >
                  <Download className="me-1.5 h-3.5 w-3.5" /> Excel
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void vm.exportReport(vm.tab as "si" | "tax", "pdf")}
                >
                  <Download className="me-1.5 h-3.5 w-3.5" /> PDF
                </Button>
              </div>
            )}
          </div>

          <TabsContent value="si" className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.insurableWage")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {si?.isRedacted ? "•••" : Number(si?.totalInsurableWages ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.employeeShare")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {si?.isRedacted ? "•••" : Number(si?.totalEmployeeShare ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.employerShare")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {si?.isRedacted ? "•••" : Number(si?.totalEmployerShare ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.missingIds")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold">
                  {String(si?.missingComplianceCount ?? 0)}
                </div>
              </Card>
            </div>
            <TanStackCrudTable
              tableId="hrms.statutory.si"
              data={(si?.rows as Record<string, unknown>[]) ?? []}
              loading={vm.isLoadingSi}
              hideToolbar
              hidePagination
              columns={[
                {
                  key: "employeeName",
                  label: t("statutoryCompliance.fields.employeeName"),
                  render: (_v, r) => (
                    <div>
                      <div className="font-medium">{String(r.employeeName)}</div>
                      <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                        {String(r.employeeCode)}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "nationalId",
                  label: t("statutoryCompliance.fields.nationalId"),
                  render: (_v, r) => (
                    <span className="font-mono text-xs" dir="ltr">
                      {String(r.nationalId ?? "—")}
                    </span>
                  ),
                },
                {
                  key: "socialInsuranceNumber",
                  label: t("statutoryCompliance.fields.siNumber"),
                  render: (_v, r) => (
                    <span className="font-mono text-xs" dir="ltr">
                      {String(r.socialInsuranceNumber ?? "—")}
                    </span>
                  ),
                },
                {
                  key: "insurableWage",
                  label: t("statutoryCompliance.fields.insurableWage"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {si?.isRedacted ? "•••" : Number(r.insurableWage ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "employeeShare11Pct",
                  label: t("statutoryCompliance.fields.employeeShare"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {si?.isRedacted ? "•••" : Number(r.employeeShare11Pct ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "employerShare1875Pct",
                  label: t("statutoryCompliance.fields.employerShare"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {si?.isRedacted ? "•••" : Number(r.employerShare1875Pct ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "missingComplianceId",
                  label: t("statutoryCompliance.fields.status"),
                  render: (_v, r) =>
                    r.missingComplianceId ? (
                      <Badge variant="destructive">
                        <AlertTriangle className="me-1 h-3 w-3" />{" "}
                        {t("statutoryCompliance.statuses.missingId")}
                      </Badge>
                    ) : (
                      <Badge variant="default">{t("statutoryCompliance.statuses.compliant")}</Badge>
                    ),
                },
              ]}
            />
          </TabsContent>

          <TabsContent value="tax" className="space-y-4">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.grossEarnings")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {tax?.isRedacted ? "•••" : Number(tax?.totalGrossEarnings ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.incomeTax")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {tax?.isRedacted ? "•••" : Number(tax?.totalIncomeTaxWithholding ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.martyrsFund")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {tax?.isRedacted ? "•••" : Number(tax?.totalMartyrsFund ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">
                  {t("statutoryCompliance.fields.netPayable")}
                </div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {tax?.isRedacted ? "•••" : Number(tax?.totalNetPayable ?? 0).toFixed(2)}
                </div>
              </Card>
            </div>
            <TanStackCrudTable
              tableId="hrms.statutory.tax"
              data={(tax?.rows as Record<string, unknown>[]) ?? []}
              loading={vm.isLoadingTax}
              hideToolbar
              hidePagination
              columns={[
                {
                  key: "employeeName",
                  label: t("statutoryCompliance.fields.employeeName"),
                  render: (_v, r) => (
                    <div>
                      <div className="font-medium">{String(r.employeeName)}</div>
                      <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                        {String(r.employeeCode)}
                      </div>
                    </div>
                  ),
                },
                {
                  key: "taxId",
                  label: t("statutoryCompliance.fields.taxId"),
                  render: (_v, r) => (
                    <span className="font-mono text-xs" dir="ltr">
                      {String(r.taxId ?? "—")}
                    </span>
                  ),
                },
                {
                  key: "grossEarnings",
                  label: t("statutoryCompliance.fields.grossEarnings"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {tax?.isRedacted ? "•••" : Number(r.grossEarnings ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "annualTaxableIncome",
                  label: t("statutoryCompliance.fields.annualTaxable"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {tax?.isRedacted ? "•••" : Number(r.annualTaxableIncome ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "incomeTaxWithholding",
                  label: t("statutoryCompliance.fields.incomeTax"),
                  render: (_v, r) => (
                    <span className="font-mono font-semibold">
                      {tax?.isRedacted ? "•••" : Number(r.incomeTaxWithholding ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "martyrsFund",
                  label: t("statutoryCompliance.fields.martyrsFund"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {tax?.isRedacted ? "•••" : Number(r.martyrsFund ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "netPayable",
                  label: t("statutoryCompliance.fields.netPayable"),
                  render: (_v, r) => (
                    <span className="font-mono font-semibold">
                      {tax?.isRedacted ? "•••" : Number(r.netPayable ?? 0).toFixed(2)}
                    </span>
                  ),
                },
              ]}
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
