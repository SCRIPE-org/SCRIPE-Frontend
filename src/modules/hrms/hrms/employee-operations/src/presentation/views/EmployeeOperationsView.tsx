"use client";

import React, { useMemo } from "react";
import { Wallet, Plus, CheckCircle2, XCircle, Send, Banknote, RotateCcw, Package, FileCheck2, Download, ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { TanStackCrudTable } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import { formatHrmsDate, getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import {
  ADVANCE_STATUS_MAP,
  CUSTODY_STATUS_MAP,
  EOSB_STATUS_MAP,
  PENALTY_STATUS_MAP,
  resolveEnumCode,
} from "../../../../shared/utils/enumNormalize";
import { useEmployeeOperationsViewModel } from "../viewmodels/useEmployeeOperationsViewModel";

export function EmployeeOperationsView() {
  const { t, language } = useI18n();
  const vm = useEmployeeOperationsViewModel();

  const canAdvCreate = usePermission(HRMS_PERMISSIONS.EMPLOYEE_ADVANCE_CREATE);
  const canAdvApprove = usePermission(HRMS_PERMISSIONS.EMPLOYEE_ADVANCE_APPROVE);
  const canPenCreate = usePermission(HRMS_PERMISSIONS.EMPLOYEE_PENALTY_CREATE);
  const canPenApprove = usePermission(HRMS_PERMISSIONS.EMPLOYEE_PENALTY_APPROVE);
  const canCustManage = usePermission(HRMS_PERMISSIONS.EMPLOYEE_CUSTODY_MANAGE);
  const canEosbCalc = usePermission(HRMS_PERMISSIONS.EOSB_CALCULATE);
  const canEosbApprove = usePermission(HRMS_PERMISSIONS.EOSB_APPROVE);

  const advStatus = useMemo(
    (): Record<number, string> => ({
      0: t("employeeOps.statuses.advance.draft"),
      1: t("employeeOps.statuses.advance.submitted"),
      2: t("employeeOps.statuses.advance.approved"),
      3: t("employeeOps.statuses.advance.rejected"),
      4: t("employeeOps.statuses.advance.disbursed"),
      5: t("employeeOps.statuses.advance.repaying"),
      6: t("employeeOps.statuses.advance.settled"),
      7: t("employeeOps.statuses.advance.cancelled"),
    }),
    [t],
  );

  const penStatus = useMemo(
    (): Record<number, string> => ({
      0: t("employeeOps.statuses.penalty.draft"),
      1: t("employeeOps.statuses.penalty.submitted"),
      2: t("employeeOps.statuses.penalty.approved"),
      3: t("employeeOps.statuses.penalty.rejected"),
      4: t("employeeOps.statuses.penalty.appliedInPayroll"),
      5: t("employeeOps.statuses.penalty.waived"),
    }),
    [t],
  );

  const cstStatus = useMemo(
    (): Record<number, string> => ({
      0: t("employeeOps.statuses.custody.issued"),
      1: t("employeeOps.statuses.custody.returned"),
      2: t("employeeOps.statuses.custody.damaged"),
      3: t("employeeOps.statuses.custody.lost"),
      4: t("employeeOps.statuses.custody.writtenOff"),
    }),
    [t],
  );

  const eosbStatus = useMemo(
    (): Record<number, string> => ({
      0: t("employeeOps.eosb.statuses.draft"),
      1: t("employeeOps.eosb.statuses.pendingClearance"),
      2: t("employeeOps.eosb.statuses.approved"),
      3: t("employeeOps.eosb.statuses.finalized"),
      4: t("employeeOps.eosb.statuses.cancelled"),
    }),
    [t],
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
          <Wallet className="h-6 w-6 text-primary" /> {t("employeeOps.title")}
        </h1>
        <p className="mt-1 text-sm text-nx-ink-3">{t("employeeOps.subtitle")}</p>
      </div>

      <Tabs defaultValue="advances" className="space-y-4">
        <TabsList className="max-w-full overflow-x-auto flex-nowrap justify-start">
          <TabsTrigger value="advances">
            <Banknote className="me-1.5 h-4 w-4" /> {t("employeeOps.tabs.advances")}
          </TabsTrigger>
          <TabsTrigger value="penalties">
            <XCircle className="me-1.5 h-4 w-4" /> {t("employeeOps.tabs.penalties")}
          </TabsTrigger>
          <TabsTrigger value="custody">
            <Package className="me-1.5 h-4 w-4" /> {t("employeeOps.tabs.custody")}
          </TabsTrigger>
          <TabsTrigger value="eosb">
            <FileCheck2 className="me-1.5 h-4 w-4" /> {t("employeeOps.tabs.eosb")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="advances" className="space-y-3">
          {canAdvCreate && (
            <div className="flex justify-end">
              <Button onClick={() => vm.setAdvOpen(true)}>
                <Plus className="me-1.5 h-4 w-4" /> {t("employeeOps.actions.newAdvance")}
              </Button>
            </div>
          )}
          <TanStackCrudTable
            tableId="hrms.ops.advances"
            data={vm.advances}
            loading={vm.isLoadingAdvances}
            hideToolbar
            hidePagination
            emptyMessage={t("employeeOps.empty.advances")}
            columns={[
              {
                key: "advanceNumber",
                label: t("employeeOps.fields.number"),
                render: (_v, r) => (
                  <span className="font-mono text-xs font-semibold" dir="ltr">
                    {String(r.advanceNumber)}
                  </span>
                ),
              },
              {
                key: "staffMemberName",
                label: t("employeeOps.fields.employee"),
                render: (_v, r) => (
                  <div>
                    <div className="font-medium">{String(r.staffMemberName)}</div>
                    <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                      {String(r.employeeCode)}
                    </div>
                  </div>
                ),
              },
              {
                key: "principalAmount",
                label: t("employeeOps.fields.principal"),
                render: (_v, r) => (
                  <span className="font-mono" dir="ltr">
                    {r.isRedacted
                      ? "•••"
                      : `${String(r.currency)} ${Number(r.principalAmount ?? 0).toFixed(2)}`}
                  </span>
                ),
              },
              {
                key: "remainingBalance",
                label: t("employeeOps.fields.remaining"),
                render: (_v, r) => (
                  <span className="font-mono font-semibold" dir="ltr">
                    {r.isRedacted ? "•••" : Number(r.remainingBalance ?? 0).toFixed(2)}
                  </span>
                ),
              },
              {
                key: "installmentCount",
                label: t("employeeOps.fields.installments"),
                render: (_v, r) => <span className="font-mono">{String(r.installmentCount)}</span>,
              },
              {
                key: "status",
                label: t("employeeOps.fields.status"),
                render: (_v, r) => (
                  <Badge variant="secondary">
                    {advStatus[resolveEnumCode(r.status, ADVANCE_STATUS_MAP)] ?? String(r.status)}
                  </Badge>
                ),
              },
              {
                key: "id",
                label: "",
                render: (_v, r) => {
                  const id = String(r.id);
                  const st = resolveEnumCode(r.status, ADVANCE_STATUS_MAP);
                  return (
                    <div className="flex justify-end gap-1">
                      {canAdvCreate && st === 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          title={t("employeeOps.actions.submit")}
                          onClick={() => vm.submitAdvance(id)}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      )}
                      {canAdvApprove && (st === 0 || st === 1) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          title={t("employeeOps.actions.approve")}
                          onClick={() => vm.approveAdvance(id)}
                        >
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        </Button>
                      )}
                      {canAdvApprove && st === 2 && (
                        <Button size="sm" variant="outline" onClick={() => vm.disburseAdvance(id)}>
                          {t("employeeOps.actions.disburse")}
                        </Button>
                      )}
                      {canAdvApprove && (st === 0 || st === 1) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          title={t("employeeOps.actions.reject")}
                          onClick={() => vm.rejectAdvance(id)}
                        >
                          <XCircle className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  );
                },
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="penalties" className="space-y-3">
          {canPenCreate && (
            <div className="flex justify-end">
              <Button onClick={() => vm.setPenOpen(true)}>
                <Plus className="me-1.5 h-4 w-4" /> {t("employeeOps.actions.newPenalty")}
              </Button>
            </div>
          )}
          <TanStackCrudTable
            tableId="hrms.ops.penalties"
            data={vm.penalties}
            loading={vm.isLoadingPenalties}
            hideToolbar
            hidePagination
            emptyMessage={t("employeeOps.empty.penalties")}
            columns={[
              {
                key: "penaltyNumber",
                label: t("employeeOps.fields.number"),
                render: (_v, r) => (
                  <span className="font-mono text-xs font-semibold" dir="ltr">
                    {String(r.penaltyNumber)}
                  </span>
                ),
              },
              {
                key: "staffMemberName",
                label: t("employeeOps.fields.employee"),
                render: (_v, r) => (
                  <div>
                    <div className="font-medium">{String(r.staffMemberName)}</div>
                    <div className="text-xs text-nx-ink-3">{String(r.reason)}</div>
                  </div>
                ),
              },
              {
                key: "incidentDate",
                label: t("employeeOps.fields.incidentDate"),
                render: (_v, r) => <span>{formatHrmsDate(String(r.incidentDate), language)}</span>,
              },
              {
                key: "amount",
                label: t("employeeOps.fields.amount"),
                render: (_v, r) => (
                  <span className="font-mono font-semibold" dir="ltr">
                    {r.isRedacted
                      ? "•••"
                      : `${String(r.currency)} ${Number(r.amount ?? 0).toFixed(2)}`}
                  </span>
                ),
              },
              {
                key: "applyYear",
                label: t("employeeOps.fields.applyPeriod"),
                render: (_v, r) => (
                  <span className="font-mono" dir="ltr">
                    {String(r.applyYear)}-{String(r.applyMonth).padStart(2, "0")}
                  </span>
                ),
              },
              {
                key: "status",
                label: t("employeeOps.fields.status"),
                render: (_v, r) => (
                  <Badge variant="secondary">
                    {penStatus[resolveEnumCode(r.status, PENALTY_STATUS_MAP)] ?? String(r.status)}
                  </Badge>
                ),
              },
              {
                key: "id",
                label: "",
                render: (_v, r) => {
                  const id = String(r.id);
                  const st = resolveEnumCode(r.status, PENALTY_STATUS_MAP);
                  return (
                    <div className="flex justify-end gap-1">
                      {canPenApprove && (st === 0 || st === 1) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          title={t("employeeOps.actions.approve")}
                          onClick={() => vm.approvePenalty(id)}
                        >
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        </Button>
                      )}
                      {canPenApprove && st !== 4 && st !== 5 && (
                        <Button size="sm" variant="outline" onClick={() => vm.waivePenalty(id)}>
                          {t("employeeOps.actions.waive")}
                        </Button>
                      )}
                    </div>
                  );
                },
              },
            ]}
          />
        </TabsContent>

        <TabsContent value="custody" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              variant={vm.outstandingOnly ? "default" : "outline"}
              size="sm"
              onClick={() => vm.setOutstandingOnly((v) => !v)}
            >
              {t("employeeOps.fields.outstandingOnly")}
            </Button>
            {canCustManage && (
              <Button onClick={() => vm.setCstOpen(true)}>
                <Plus className="me-1.5 h-4 w-4" /> {t("employeeOps.actions.issueCustody")}
              </Button>
            )}
          </div>
          <TanStackCrudTable
            tableId="hrms.ops.custody"
            data={vm.custody}
            loading={vm.isLoadingCustody}
            hideToolbar
            hidePagination
            emptyMessage={t("employeeOps.empty.custody")}
            columns={[
              {
                key: "custodyNumber",
                label: t("employeeOps.fields.number"),
                render: (_v, r) => (
                  <span className="font-mono text-xs font-semibold" dir="ltr">
                    {String(r.custodyNumber)}
                  </span>
                ),
              },
              {
                key: "assetName",
                label: t("employeeOps.fields.assetName"),
                render: (_v, r) => (
                  <div>
                    <div className="font-medium">{String(r.assetName)}</div>
                    <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                      {String(r.assetCode)} · {String(r.assetCategory)}
                    </div>
                  </div>
                ),
              },
              {
                key: "staffMemberName",
                label: t("employeeOps.fields.employee"),
                render: (_v, r) => <span>{String(r.staffMemberName)}</span>,
              },
              {
                key: "issuedDate",
                label: t("employeeOps.fields.issuedDate"),
                render: (_v, r) => <span>{formatHrmsDate(String(r.issuedDate), language)}</span>,
              },
              {
                key: "status",
                label: t("employeeOps.fields.status"),
                render: (_v, r) => {
                  const st = resolveEnumCode(r.status, CUSTODY_STATUS_MAP);
                  return (
                    <Badge variant={st === 0 ? "default" : "secondary"}>
                      {cstStatus[st] ?? String(r.status)}
                    </Badge>
                  );
                },
              },
              {
                key: "id",
                label: "",
                render: (_v, r) =>
                  canCustManage && resolveEnumCode(r.status, CUSTODY_STATUS_MAP) === 0 ? (
                    <Button size="sm" variant="outline" onClick={() => vm.setRetOpen(String(r.id))}>
                      <RotateCcw className="me-1.5 h-3.5 w-3.5" />{" "}
                      {t("employeeOps.actions.markReturned")}
                    </Button>
                  ) : null,
              },
            ]}
          />
        </TabsContent>
        <TabsContent value="eosb" className="space-y-3">
          {canEosbCalc && (
            <div className="flex justify-end">
              <Button onClick={() => vm.setEosbOpen(true)}>
                <Plus className="me-1.5 h-4 w-4" /> {t("employeeOps.eosb.calculate")}
              </Button>
            </div>
          )}
          <TanStackCrudTable
            tableId="hrms.ops.eosb"
            data={vm.settlements}
            loading={vm.isLoadingSettlements}
            hideToolbar
            hidePagination
            emptyMessage={t("employeeOps.eosb.empty")}
            columns={[
              {
                key: "settlementNumber",
                label: t("employeeOps.fields.number"),
                render: (_v, r) => (
                  <span className="font-mono text-xs font-semibold" dir="ltr">
                    {r.settlementNumber}
                  </span>
                ),
              },
              {
                key: "employeeName",
                label: t("employeeOps.fields.employee"),
                render: (_v, r) => (
                  <div>
                    <div className="font-medium">{r.employeeName}</div>
                    <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                      {r.employeeCode} · {r.serviceYears.toFixed(2)}y
                    </div>
                  </div>
                ),
              },
              {
                key: "terminationDate",
                label: t("employeeOps.eosb.terminationDate"),
                render: (_v, r) => <span>{formatHrmsDate(r.terminationDate, language)}</span>,
              },
              {
                key: "netSettlementAmount",
                label: t("employeeOps.eosb.netSettlement"),
                render: (_v, r) => (
                  <span className="font-mono font-semibold" dir="ltr">
                    {r.isRedacted
                      ? "•••"
                      : `${r.currency} ${Number(r.netSettlementAmount ?? 0).toFixed(2)}`}
                  </span>
                ),
              },
              {
                key: "outstandingCustodyCount",
                label: t("employeeOps.tabs.custody"),
                render: (_v, r) =>
                  r.outstandingCustodyCount > 0 ? (
                    <Badge variant="destructive">{r.outstandingCustodyCount}</Badge>
                  ) : (
                    <Badge variant="default">OK</Badge>
                  ),
              },
              {
                key: "status",
                label: t("employeeOps.fields.status"),
                render: (_v, r) => (
                  <Badge variant="secondary">
                    {eosbStatus[resolveEnumCode(r.status, EOSB_STATUS_MAP)] ?? String(r.status)}
                  </Badge>
                ),
              },
              {
                key: "id",
                label: "",
                render: (_v, r) => {
                  const st = resolveEnumCode(r.status, EOSB_STATUS_MAP);
                  return (
                    <div className="flex flex-wrap justify-end gap-1">
                      {canEosbCalc && (st === 0 || st === 1) && (
                        <Button size="sm" variant="outline" onClick={() => vm.openClearance(r)}>
                          <ShieldCheck className="me-1 h-3.5 w-3.5" /> {t("employeeOps.eosb.clearance")}
                        </Button>
                      )}
                      {canEosbApprove && (st === 0 || st === 1) && (
                        <Button size="sm" variant="ghost" title={t("employeeOps.eosb.approve")} onClick={() => vm.approveEosb(r.id)}>
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        </Button>
                      )}
                      {canEosbApprove && st === 2 && (
                        <Button size="sm" variant="outline" onClick={() => vm.finalizeEosb(r.id)}>
                          {t("employeeOps.eosb.finalize")}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" title={t("employeeOps.eosb.statementPdf")} onClick={() => void vm.downloadEosbPdf(r.id, "statement", r.settlementNumber)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" title={t("employeeOps.eosb.experienceCertPdf")} onClick={() => void vm.downloadEosbPdf(r.id, "certificate", r.employeeCode || r.settlementNumber)}>
                        <FileCheck2 className="h-4 w-4 text-primary" />
                      </Button>
                    </div>
                  );
                },
              },
            ]}
          />
        </TabsContent>
      </Tabs>

      {/* New Advance Dialog */}
      <Dialog open={vm.advOpen} onOpenChange={vm.setAdvOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.actions.newAdvance")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("employeeOps.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.advForm.staffMemberId}
                onChange={(v) =>
                  vm.setAdvForm({ ...vm.advForm, staffMemberId: typeof v === "string" ? v : "" })
                }
                activeOnly
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("employeeOps.fields.principal")} *</Label>
                <Input
                  type="number"
                  min="1"
                  value={vm.advForm.principalAmount}
                  onChange={(e) =>
                    vm.setAdvForm({ ...vm.advForm, principalAmount: e.target.value })
                  }
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.installments")} *</Label>
                <Input
                  type="number"
                  min="1"
                  max="60"
                  value={vm.advForm.installmentCount}
                  onChange={(e) =>
                    vm.setAdvForm({ ...vm.advForm, installmentCount: e.target.value })
                  }
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.year")} *</Label>
                <Input
                  type="number"
                  value={vm.advForm.firstDeductionYear}
                  onChange={(e) =>
                    vm.setAdvForm({ ...vm.advForm, firstDeductionYear: e.target.value })
                  }
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.month")} *</Label>
                <Input
                  type="number"
                  min="1"
                  max="12"
                  value={vm.advForm.firstDeductionMonth}
                  onChange={(e) =>
                    vm.setAdvForm({ ...vm.advForm, firstDeductionMonth: e.target.value })
                  }
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <Label>{t("employeeOps.fields.reason")}</Label>
              <Input
                value={vm.advForm.reason}
                onChange={(e) => vm.setAdvForm({ ...vm.advForm, reason: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setAdvOpen(false)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button
              disabled={
                !vm.advForm.staffMemberId || !vm.advForm.principalAmount || vm.isCreatingAdvance
              }
              onClick={vm.createAdvance}
            >
              {t("employeeOps.actions.newAdvance")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Penalty Dialog */}
      <Dialog open={vm.penOpen} onOpenChange={vm.setPenOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.actions.newPenalty")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("employeeOps.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.penForm.staffMemberId}
                onChange={(v) =>
                  vm.setPenForm({ ...vm.penForm, staffMemberId: typeof v === "string" ? v : "" })
                }
                activeOnly
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("employeeOps.fields.incidentDate")} *</Label>
                <DatePicker
                  value={vm.penForm.incidentDate}
                  onChange={(val) => vm.setPenForm({ ...vm.penForm, incidentDate: val })}
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("employeeOps.fields.incidentDate")}
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.penaltyType")}</Label>
                <Select
                  value={vm.penForm.penaltyType}
                  onValueChange={(v) => vm.setPenForm({ ...vm.penForm, penaltyType: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("employeeOps.penaltyTypes.warningOnly")}</SelectItem>
                    <SelectItem value="1">{t("employeeOps.penaltyTypes.fixedAmount")}</SelectItem>
                    <SelectItem value="2">{t("employeeOps.penaltyTypes.daysDeduction")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("employeeOps.fields.amount")}</Label>
                <Input
                  type="number"
                  min="0"
                  value={vm.penForm.amount}
                  onChange={(e) => vm.setPenForm({ ...vm.penForm, amount: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.daysDeducted")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  value={vm.penForm.daysDeducted}
                  onChange={(e) => vm.setPenForm({ ...vm.penForm, daysDeducted: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.applyYear")}</Label>
                <Input
                  type="number"
                  value={vm.penForm.applyYear}
                  onChange={(e) => vm.setPenForm({ ...vm.penForm, applyYear: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.applyMonth")}</Label>
                <Input
                  type="number"
                  min="1"
                  max="12"
                  value={vm.penForm.applyMonth}
                  onChange={(e) => vm.setPenForm({ ...vm.penForm, applyMonth: e.target.value })}
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <Label>{t("employeeOps.fields.reason")} *</Label>
              <Input
                value={vm.penForm.reason}
                onChange={(e) => vm.setPenForm({ ...vm.penForm, reason: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setPenOpen(false)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button
              disabled={!vm.penForm.staffMemberId || !vm.penForm.reason || vm.isCreatingPenalty}
              onClick={vm.createPenalty}
            >
              {t("employeeOps.actions.newPenalty")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Issue Custody Dialog */}
      <Dialog open={vm.cstOpen} onOpenChange={vm.setCstOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.actions.issueCustody")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("employeeOps.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.cstForm.staffMemberId}
                onChange={(v) =>
                  vm.setCstForm({ ...vm.cstForm, staffMemberId: typeof v === "string" ? v : "" })
                }
                activeOnly
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("employeeOps.fields.assetCategory")} *</Label>
                <Input
                  value={vm.cstForm.assetCategory}
                  onChange={(e) => vm.setCstForm({ ...vm.cstForm, assetCategory: e.target.value })}
                  placeholder="Tools / PPE / Laptop"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.assetCode")} *</Label>
                <Input
                  value={vm.cstForm.assetCode}
                  onChange={(e) => vm.setCstForm({ ...vm.cstForm, assetCode: e.target.value })}
                  placeholder="EQ-001"
                  dir="ltr"
                />
              </div>
              <div className="col-span-2">
                <Label>{t("employeeOps.fields.assetName")} *</Label>
                <Input
                  value={vm.cstForm.assetName}
                  onChange={(e) => vm.setCstForm({ ...vm.cstForm, assetName: e.target.value })}
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.serialNumber")}</Label>
                <Input
                  value={vm.cstForm.serialNumber}
                  onChange={(e) => vm.setCstForm({ ...vm.cstForm, serialNumber: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("employeeOps.fields.estimatedValue")}</Label>
                <Input
                  type="number"
                  min="0"
                  value={vm.cstForm.estimatedValue}
                  onChange={(e) => vm.setCstForm({ ...vm.cstForm, estimatedValue: e.target.value })}
                  dir="ltr"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setCstOpen(false)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button
              disabled={
                !vm.cstForm.staffMemberId ||
                !vm.cstForm.assetName ||
                !vm.cstForm.assetCode ||
                vm.isIssuingCustody
              }
              onClick={vm.issueCustody}
            >
              {t("employeeOps.actions.issueCustody")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Return Custody Dialog */}
      <Dialog open={Boolean(vm.retOpen)} onOpenChange={(o) => !o && vm.setRetOpen(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.actions.markReturned")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("employeeOps.fields.returnedDate")}</Label>
              <DatePicker
                value={vm.retForm.returnedDate}
                onChange={(val) => vm.setRetForm({ ...vm.retForm, returnedDate: val })}
                locale={getHrmsDateLocale(language)}
                aria-label={t("employeeOps.fields.returnedDate")}
              />
            </div>
            <div>
              <Label>{t("employeeOps.fields.status")}</Label>
              <Select
                value={vm.retForm.outcome}
                onValueChange={(v) => vm.setRetForm({ ...vm.retForm, outcome: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">{t("employeeOps.statuses.custody.returned")}</SelectItem>
                  <SelectItem value="2">{t("employeeOps.statuses.custody.damaged")}</SelectItem>
                  <SelectItem value="3">{t("employeeOps.statuses.custody.lost")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{t("employeeOps.fields.condition")}</Label>
              <Input
                value={vm.retForm.conditionAtReturn}
                onChange={(e) =>
                  vm.setRetForm({ ...vm.retForm, conditionAtReturn: e.target.value })
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setRetOpen(null)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button onClick={vm.returnCustody}>{t("employeeOps.actions.markReturned")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Calculate EOSB Dialog */}
      <Dialog open={vm.eosbOpen} onOpenChange={vm.setEosbOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.eosb.calculate")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("employeeOps.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.eosbForm.staffMemberId}
                onChange={(v) =>
                  vm.setEosbForm({ ...vm.eosbForm, staffMemberId: typeof v === "string" ? v : "" })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("employeeOps.eosb.terminationDate")} *</Label>
                <DatePicker
                  value={vm.eosbForm.terminationDate}
                  onChange={(val) => vm.setEosbForm({ ...vm.eosbForm, terminationDate: val })}
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("employeeOps.eosb.terminationDate")}
                />
              </div>
              <div>
                <Label>{t("employeeOps.eosb.reason")} *</Label>
                <Select
                  value={vm.eosbForm.reason}
                  onValueChange={(v) => vm.setEosbForm({ ...vm.eosbForm, reason: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{t("employeeOps.eosb.reasons.resignation")}</SelectItem>
                    <SelectItem value="2">{t("employeeOps.eosb.reasons.employerTermination")}</SelectItem>
                    <SelectItem value="3">{t("employeeOps.eosb.reasons.contractExpiry")}</SelectItem>
                    <SelectItem value="4">{t("employeeOps.eosb.reasons.retirement")}</SelectItem>
                    <SelectItem value="5">{t("employeeOps.eosb.reasons.mutualAgreement")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("employeeOps.eosb.salaryOverride")}</Label>
                <Input
                  type="number"
                  min="0"
                  dir="ltr"
                  value={vm.eosbForm.lastMonthlySalaryOverride}
                  onChange={(e) =>
                    vm.setEosbForm({ ...vm.eosbForm, lastMonthlySalaryOverride: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>{t("employeeOps.eosb.leaveOverride")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  dir="ltr"
                  value={vm.eosbForm.unusedLeaveDaysOverride}
                  onChange={(e) =>
                    vm.setEosbForm({ ...vm.eosbForm, unusedLeaveDaysOverride: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>{t("employeeOps.eosb.unpaidWages")}</Label>
                <Input
                  type="number"
                  min="0"
                  dir="ltr"
                  value={vm.eosbForm.unpaidWagesAmount}
                  onChange={(e) =>
                    vm.setEosbForm({ ...vm.eosbForm, unpaidWagesAmount: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>{t("employeeOps.eosb.otherAdjustments")}</Label>
                <Input
                  type="number"
                  dir="ltr"
                  value={vm.eosbForm.otherAdjustments}
                  onChange={(e) =>
                    vm.setEosbForm({ ...vm.eosbForm, otherAdjustments: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setEosbOpen(false)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button
              disabled={!vm.eosbForm.staffMemberId || vm.isCalculatingEosb}
              onClick={vm.calculateEosb}
            >
              {t("employeeOps.eosb.calculate")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clearance Checklist Dialog */}
      <Dialog open={Boolean(vm.clrItem)} onOpenChange={(o) => !o && vm.setClrItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("employeeOps.eosb.clearance")}</DialogTitle>
          </DialogHeader>
          {vm.clrItem && (
            <div className="space-y-3">
              {vm.clrItem.outstandingCustodyCount > 0 && (
                <Card className="flex items-start gap-2 border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {t("employeeOps.eosb.custodyWarning", {
                      count: vm.clrItem.outstandingCustodyCount,
                    })}
                  </span>
                </Card>
              )}
              <div className="flex items-center justify-between rounded border border-nx-line p-2.5 text-sm">
                <span>{t("employeeOps.eosb.custodyCleared")}</span>
                <Switch
                  checked={vm.clrForm.custodyCleared}
                  onCheckedChange={(v) => vm.setClrForm({ ...vm.clrForm, custodyCleared: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded border border-nx-line p-2.5 text-sm">
                <span>{t("employeeOps.eosb.financeCleared")}</span>
                <Switch
                  checked={vm.clrForm.financeCleared}
                  onCheckedChange={(v) => vm.setClrForm({ ...vm.clrForm, financeCleared: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded border border-nx-line p-2.5 text-sm">
                <span>{t("employeeOps.eosb.hrCleared")}</span>
                <Switch
                  checked={vm.clrForm.hrCleared}
                  onCheckedChange={(v) => vm.setClrForm({ ...vm.clrForm, hrCleared: v })}
                />
              </div>
              <div className="flex items-center justify-between rounded border border-nx-line p-2.5 text-sm">
                <span>{t("employeeOps.eosb.siteManagerCleared")}</span>
                <Switch
                  checked={vm.clrForm.siteManagerCleared}
                  onCheckedChange={(v) => vm.setClrForm({ ...vm.clrForm, siteManagerCleared: v })}
                />
              </div>
              {vm.clrItem.outstandingCustodyCount > 0 && (
                <div>
                  <Label className="text-xs">{t("employeeOps.eosb.overrideReason")}</Label>
                  <Input
                    value={vm.clrForm.clearanceOverrideReason}
                    onChange={(e) =>
                      vm.setClrForm({ ...vm.clrForm, clearanceOverrideReason: e.target.value })
                    }
                  />
                </div>
              )}
              <p className="text-[11px] text-nx-ink-3">{t("employeeOps.eosb.legalDisclaimer")}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setClrItem(null)}>
              {t("employeeOps.actions.cancel")}
            </Button>
            <Button onClick={vm.saveClearance}>{t("employeeOps.eosb.saveClearance")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
