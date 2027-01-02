"use client";

import React, { useMemo } from "react";
import { PieChart, CheckCircle2, Download, Calculator } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { TanStackCrudTable } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { useProjectCostsViewModel } from "../viewmodels/useProjectCostsViewModel";
import {
  ALLOCATION_BASIS_MAP,
  COST_BATCH_STATUS_MAP,
  resolveEnumCode,
} from "../../../../shared/utils/enumNormalize";

export function ProjectCostsView() {
  const { t } = useI18n();
  const vm = useProjectCostsViewModel();
  const canCalc = usePermission(HRMS_PERMISSIONS.PROJECT_COST_CALCULATE);
  const canApprove = usePermission(HRMS_PERMISSIONS.PROJECT_COST_APPROVE);

  const basisLabel = useMemo(
    (): Record<number, string> => ({
      1: t("projectCosts.basis.dailyWageSheets"),
      2: t("projectCosts.basis.attendanceBySite"),
      3: t("projectCosts.basis.assignmentSplit"),
      4: t("projectCosts.basis.manualOverride"),
      5: t("projectCosts.basis.unallocatedOverhead"),
    }),
    [t],
  );

  const detail = vm.detail;
  const batch = vm.batch;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
            <PieChart className="h-6 w-6 text-primary" /> {t("projectCosts.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("projectCosts.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCalc && vm.finalizedRuns.length > 0 && (
            <>
              <Select value={vm.selectedRunId} onValueChange={vm.setSelectedRunId}>
                <SelectTrigger className="w-60">
                  <SelectValue placeholder={t("projectCosts.fields.payrollRun")} />
                </SelectTrigger>
                <SelectContent>
                  {vm.finalizedRuns.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.runNumber} · {r.periodName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button disabled={!vm.selectedRunId || vm.isGenerating} onClick={vm.generateBatch}>
                <Calculator className="me-1.5 h-4 w-4" /> {t("projectCosts.actions.generate")}
              </Button>
            </>
          )}
        </div>
      </div>

      {vm.batches.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Select value={vm.activeBatchId} onValueChange={vm.setSelectedBatchId}>
            <SelectTrigger className="w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {vm.batches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.runNumber} ({b.periodName}) —{" "}
                  {resolveEnumCode(b.status, COST_BATCH_STATUS_MAP) === 1
                    ? t("projectCosts.statuses.finalized")
                    : t("projectCosts.statuses.draft")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex gap-2">
            {batch && (
              <Button variant="outline" onClick={() => void vm.exportCsv()}>
                <Download className="me-1.5 h-4 w-4" /> {t("projectCosts.actions.exportCsv")}
              </Button>
            )}
            {batch && resolveEnumCode(batch.status, COST_BATCH_STATUS_MAP) === 0 && canApprove && (
              <Button onClick={() => vm.finalizeBatch(batch.id)}>
                <CheckCircle2 className="me-1.5 h-4 w-4" /> {t("projectCosts.actions.finalize")}
              </Button>
            )}
          </div>
        </div>
      )}

      {batch && detail ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card className="p-4">
              <div className="text-xs text-nx-ink-3">{t("projectCosts.fields.totalPayroll")}</div>
              <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                {batch.isRedacted
                  ? "•••"
                  : `${batch.currency} ${(batch.totalPayrollCost ?? 0).toFixed(2)}`}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-nx-ink-3">{t("projectCosts.fields.totalAllocated")}</div>
              <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                {batch.isRedacted
                  ? "•••"
                  : `${batch.currency} ${(batch.totalAllocatedCost ?? 0).toFixed(2)}`}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-nx-ink-3">
                {t("projectCosts.fields.totalUnallocated")}
              </div>
              <div className="mt-1 font-mono text-xl font-bold" dir="ltr">
                {batch.isRedacted
                  ? "•••"
                  : `${batch.currency} ${(batch.totalUnallocatedCost ?? 0).toFixed(2)}`}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-nx-ink-3">{t("projectCosts.fields.variance")}</div>
              <div className="mt-1">
                <Badge variant={batch.reconciliationVariance === 0 ? "default" : "destructive"}>
                  {batch.reconciliationVariance === 0
                    ? t("projectCosts.reconciled")
                    : batch.reconciliationVariance.toFixed(2)}
                </Badge>
              </div>
            </Card>
          </div>

          <Tabs defaultValue="breakdown" className="space-y-4">
            <TabsList>
              <TabsTrigger value="breakdown">{t("projectCosts.tabs.breakdown")}</TabsTrigger>
              <TabsTrigger value="lines">{t("projectCosts.tabs.lines")}</TabsTrigger>
            </TabsList>
            <TabsContent value="breakdown">
              <TanStackCrudTable
                tableId="hrms.project-costs.breakdown"
                data={detail.projectBreakdown}
                loading={vm.isLoadingDetail}
                hideToolbar
                hidePagination
                columns={[
                  {
                    key: "projectCode",
                    label: t("projectCosts.fields.project"),
                    render: (_v, r) => (
                      <div>
                        <div className="font-medium text-nx-ink">{r.projectName}</div>
                        <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                          {r.projectCode}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "workerCount",
                    label: t("projectCosts.fields.workerCount"),
                    render: (_v, r) => <span className="font-mono">{r.workerCount}</span>,
                  },
                  {
                    key: "totalWorkUnits",
                    label: t("projectCosts.fields.workUnits"),
                    render: (_v, r) => <span className="font-mono">{r.totalWorkUnits}</span>,
                  },
                  {
                    key: "grossWageAmount",
                    label: t("projectCosts.fields.grossWage"),
                    render: (_v, r) => (
                      <span className="font-mono">
                        {batch.isRedacted ? "•••" : (r.grossWageAmount ?? 0).toFixed(2)}
                      </span>
                    ),
                  },
                  {
                    key: "employerSocialInsuranceAmount",
                    label: t("projectCosts.fields.employerSi"),
                    render: (_v, r) => (
                      <span className="font-mono">
                        {batch.isRedacted ? "•••" : (r.employerSocialInsuranceAmount ?? 0).toFixed(2)}
                      </span>
                    ),
                  },
                  {
                    key: "totalCost",
                    label: t("projectCosts.fields.totalCost"),
                    render: (_v, r) => (
                      <span className="font-mono font-semibold">
                        {batch.isRedacted ? "•••" : (r.totalCost ?? 0).toFixed(2)}
                      </span>
                    ),
                  },
                  {
                    key: "sharePercentage",
                    label: t("projectCosts.fields.sharePct"),
                    render: (_v, r) => (
                      <Badge variant={r.isUnallocated ? "secondary" : "default"}>
                        {r.sharePercentage}%
                      </Badge>
                    ),
                  },
                ]}
              />
            </TabsContent>
            <TabsContent value="lines">
              <TanStackCrudTable
                tableId="hrms.project-costs.lines"
                data={detail.lines}
                loading={vm.isLoadingDetail}
                hideToolbar
                hidePagination
                columns={[
                  {
                    key: "staffMemberName",
                    label: t("projectCosts.fields.employee"),
                    render: (_v, r) => (
                      <div>
                        <div className="font-medium">{r.staffMemberName}</div>
                        <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                          {r.employeeCode}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: "projectName",
                    label: t("projectCosts.fields.project"),
                    render: (_v, r) => (
                      <span>{r.projectName ?? t("projectCosts.basis.unallocatedOverhead")}</span>
                    ),
                  },
                  {
                    key: "allocationBasis",
                    label: t("projectCosts.fields.basis"),
                    render: (_v, r) => (
                      <Badge variant="outline">
                        {basisLabel[resolveEnumCode(r.allocationBasis, ALLOCATION_BASIS_MAP)] ??
                          r.allocationBasis}
                      </Badge>
                    ),
                  },
                  {
                    key: "allocationRatio",
                    label: t("projectCosts.fields.ratio"),
                    render: (_v, r) => (
                      <span className="font-mono">{(r.allocationRatio * 100).toFixed(2)}%</span>
                    ),
                  },
                  {
                    key: "totalAllocatedAmount",
                    label: t("projectCosts.fields.totalCost"),
                    render: (_v, r) => (
                      <span className="font-mono font-semibold">
                        {batch.isRedacted ? "•••" : (r.totalAllocatedAmount ?? 0).toFixed(2)}
                      </span>
                    ),
                  },
                ]}
              />
            </TabsContent>
          </Tabs>
        </>
      ) : (
        <Card className="p-8 text-center text-sm text-nx-ink-3">{t("projectCosts.empty")}</Card>
      )}
    </div>
  );
}
