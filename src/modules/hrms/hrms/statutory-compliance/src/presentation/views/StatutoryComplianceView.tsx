"use client";

import React from "react";
import { FileSpreadsheet, Download, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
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
  const form2 = vm.form2;
  const eta = vm.eta;
  const needsRun = vm.tab === "si" || vm.tab === "tax";

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
            <FileSpreadsheet className="h-6 w-6 text-primary" /> {t("statutoryCompliance.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("statutoryCompliance.subtitle")}</p>
        </div>
        {needsRun ? (
          <Select value={vm.activeRunId} onValueChange={vm.setSelectedRunId}>
            <SelectTrigger className="w-full sm:w-72">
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
        ) : (
          <div className="flex items-end gap-2">
            <div>
              <Label className="text-xs">{t("statutoryCompliance.fields.year")}</Label>
              <Input
                type="number"
                min={2000}
                max={2100}
                className="w-24 font-mono"
                dir="ltr"
                value={vm.year}
                onChange={(e) => vm.setYear(Number(e.target.value) || new Date().getFullYear())}
              />
            </div>
            {vm.tab === "etaQuarterly" && (
              <div>
                <Label className="text-xs">{t("statutoryCompliance.fields.quarter")}</Label>
                <Select
                  value={String(vm.quarter)}
                  onValueChange={(v) => vm.setQuarter(Number(v))}
                >
                  <SelectTrigger className="w-24">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Q1</SelectItem>
                    <SelectItem value="2">Q2</SelectItem>
                    <SelectItem value="3">Q3</SelectItem>
                    <SelectItem value="4">Q4</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}
      </div>

      <Card className="flex items-center gap-2 border-primary/20 bg-primary/5 p-3 text-xs text-nx-ink-2">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
        {t("statutoryCompliance.formulaNote")}
      </Card>

      <Tabs value={vm.tab} onValueChange={vm.setTab} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="max-w-full overflow-x-auto flex-nowrap justify-start">
            <TabsTrigger value="si">{t("statutoryCompliance.tabs.socialInsurance")}</TabsTrigger>
            <TabsTrigger value="tax">{t("statutoryCompliance.tabs.incomeTax")}</TabsTrigger>
            <TabsTrigger value="nosiForm2">{t("statutoryCompliance.tabs.nosiForm2")}</TabsTrigger>
            <TabsTrigger value="etaQuarterly">{t("statutoryCompliance.tabs.etaQuarterly")}</TabsTrigger>
          </TabsList>
          {canExport && (!needsRun || Boolean(vm.activeRunId)) && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void vm.exportReport(
                    vm.tab as "si" | "tax" | "nosiForm2" | "etaQuarterly",
                    "csv",
                  )
                }
              >
                <Download className="me-1.5 h-3.5 w-3.5" /> CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void vm.exportReport(
                    vm.tab as "si" | "tax" | "nosiForm2" | "etaQuarterly",
                    "xlsx",
                  )
                }
              >
                <Download className="me-1.5 h-3.5 w-3.5" /> Excel
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void vm.exportReport(
                    vm.tab as "si" | "tax" | "nosiForm2" | "etaQuarterly",
                    "pdf",
                  )
                }
              >
                <Download className="me-1.5 h-3.5 w-3.5" /> PDF
              </Button>
            </div>
          )}
        </div>

        <TabsContent value="si" className="space-y-4">
          {!vm.activeRunId ? (
            <Card className="p-8 text-center text-sm text-nx-ink-3">
              {t("statutoryCompliance.empty")}
            </Card>
          ) : (
            <>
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
            </>
          )}
          </TabsContent>

          <TabsContent value="tax" className="space-y-4">
          {!vm.activeRunId ? (
            <Card className="p-8 text-center text-sm text-nx-ink-3">
              {t("statutoryCompliance.empty")}
            </Card>
          ) : (
            <>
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
            </>
          )}
          </TabsContent>

          <TabsContent value="nosiForm2" className="space-y-4">
            <Card className="flex items-start gap-2 border-warning/30 bg-warning/10 p-3 text-xs text-nx-ink">
              <AlertTriangle className="h-4 w-4 shrink-0 text-warning mt-0.5" />
              <div>
                <div className="font-semibold">{t("statutoryCompliance.workingSheetLabel")}</div>
                <div className="text-nx-ink-2">{t("statutoryCompliance.disclaimers.nosiForm2")}</div>
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.insuredCount")}</div>
                <div className="mt-1 font-mono text-xl font-bold">{String(form2?.totalInsuredCount ?? 0)}</div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.annualEmpShare")}</div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {form2?.isRedacted ? "•••" : Number(form2?.totalAnnualEmployeeShare ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.annualEmprShare")}</div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {form2?.isRedacted ? "•••" : Number(form2?.totalAnnualEmployerShare ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.missingIds")}</div>
                <div className="mt-1 font-mono text-xl font-bold">{String(form2?.missingComplianceCount ?? 0)}</div>
              </Card>
            </div>
            <TanStackCrudTable
              tableId="hrms.statutory.nosiForm2"
              data={(form2?.rows as Record<string, unknown>[]) ?? []}
              loading={vm.isLoadingForm2}
              hideToolbar
              hidePagination
              columns={[
                {
                  key: "employeeName",
                  label: t("statutoryCompliance.fields.employeeName"),
                  render: (_v, r) => (
                    <div>
                      <div className="font-medium">{String(r.employeeName)}</div>
                      <div className="font-mono text-xs text-nx-ink-3" dir="ltr">{String(r.employeeCode)}</div>
                    </div>
                  ),
                },
                {
                  key: "hireDate",
                  label: t("statutoryCompliance.fields.hireDate"),
                  render: (_v, r) => <span className="font-mono text-xs" dir="ltr">{String(r.hireDate)}</span>,
                },
                {
                  key: "socialInsuranceNumber",
                  label: t("statutoryCompliance.fields.siNumber"),
                  render: (_v, r) => <span className="font-mono text-xs" dir="ltr">{String(r.socialInsuranceNumber ?? "—")}</span>,
                },
                {
                  key: "insurableWage",
                  label: t("statutoryCompliance.fields.insurableWage"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {form2?.isRedacted ? "•••" : Number(r.insurableWage ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "annualEmployeeShare",
                  label: t("statutoryCompliance.fields.annualEmpShare"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {form2?.isRedacted ? "•••" : Number(r.annualEmployeeShare ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "annualEmployerShare",
                  label: t("statutoryCompliance.fields.annualEmprShare"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {form2?.isRedacted ? "•••" : Number(r.annualEmployerShare ?? 0).toFixed(2)}
                    </span>
                  ),
                },
              ]}
            />
          </TabsContent>

          <TabsContent value="etaQuarterly" className="space-y-4">
            <Card className="flex items-start gap-2 border-warning/30 bg-warning/10 p-3 text-xs text-nx-ink">
              <AlertTriangle className="h-4 w-4 shrink-0 text-warning mt-0.5" />
              <div>
                <div className="font-semibold">{t("statutoryCompliance.workingSheetLabel")}</div>
                <div className="text-nx-ink-2">{t("statutoryCompliance.disclaimers.etaQuarterly")}</div>
              </div>
            </Card>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.finalizedRuns")}</div>
                <div className="mt-1 font-mono text-xl font-bold">{String(eta?.finalizedRunsCount ?? 0)}</div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.grossEarnings")}</div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {eta?.isRedacted ? "•••" : Number(eta?.totalGrossEarnings ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.incomeTax")}</div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {eta?.isRedacted ? "•••" : Number(eta?.totalTaxWithheld ?? 0).toFixed(2)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-nx-ink-3">{t("statutoryCompliance.fields.martyrsFund")}</div>
                <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                  {eta?.isRedacted ? "•••" : Number(eta?.totalMartyrsFund ?? 0).toFixed(2)}
                </div>
              </Card>
            </div>
            <TanStackCrudTable
              tableId="hrms.statutory.etaQuarterly"
              data={(eta?.rows as Record<string, unknown>[]) ?? []}
              loading={vm.isLoadingEta}
              hideToolbar
              hidePagination
              columns={[
                {
                  key: "employeeName",
                  label: t("statutoryCompliance.fields.employeeName"),
                  render: (_v, r) => (
                    <div>
                      <div className="font-medium">{String(r.employeeName)}</div>
                      <div className="font-mono text-xs text-nx-ink-3" dir="ltr">{String(r.employeeCode)}</div>
                    </div>
                  ),
                },
                {
                  key: "taxId",
                  label: t("statutoryCompliance.fields.taxId"),
                  render: (_v, r) => <span className="font-mono text-xs" dir="ltr">{String(r.taxId ?? "—")}</span>,
                },
                {
                  key: "runsIncluded",
                  label: t("statutoryCompliance.fields.runsIncluded"),
                  render: (_v, r) => <span className="font-mono">{String(r.runsIncluded ?? 0)}</span>,
                },
                {
                  key: "quarterlyGrossEarnings",
                  label: t("statutoryCompliance.fields.grossEarnings"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {eta?.isRedacted ? "•••" : Number(r.quarterlyGrossEarnings ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "quarterlyTaxWithheld",
                  label: t("statutoryCompliance.fields.incomeTax"),
                  render: (_v, r) => (
                    <span className="font-mono font-semibold">
                      {eta?.isRedacted ? "•••" : Number(r.quarterlyTaxWithheld ?? 0).toFixed(2)}
                    </span>
                  ),
                },
                {
                  key: "quarterlyMartyrsFund",
                  label: t("statutoryCompliance.fields.martyrsFund"),
                  render: (_v, r) => (
                    <span className="font-mono">
                      {eta?.isRedacted ? "•••" : Number(r.quarterlyMartyrsFund ?? 0).toFixed(2)}
                    </span>
                  ),
                },
              ]}
            />
          </TabsContent>
        </Tabs>
    </div>
  );
}
