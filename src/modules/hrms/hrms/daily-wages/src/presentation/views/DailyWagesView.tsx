"use client";

import React, { useMemo } from "react";
import { Hammer, Plus, CheckCircle2, XCircle, Send, ClipboardList } from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import { formatHrmsDate, getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import { DAILY_WAGE_STATUS_MAP, MUSTER_STATE_MAP, resolveEnumCode } from "../../../../shared/utils/enumNormalize";
import { useDailyWagesViewModel } from "../viewmodels/useDailyWagesViewModel";

export function DailyWagesView() {
  const { t, language } = useI18n();
  const vm = useDailyWagesViewModel();
  const canCreate = usePermission(HRMS_PERMISSIONS.DAILY_WAGE_CREATE);
  const canApprove = usePermission(HRMS_PERMISSIONS.DAILY_WAGE_APPROVE);
  const canMuster = usePermission(HRMS_PERMISSIONS.DAILY_WAGE_MUSTER);

  const statusMeta = useMemo(
    (): Record<
      number,
      { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
    > => ({
      0: { label: t("dailyWages.statuses.draft"), variant: "secondary" },
      1: { label: t("dailyWages.statuses.submitted"), variant: "outline" },
      2: { label: t("dailyWages.statuses.approved"), variant: "default" },
      3: { label: t("dailyWages.statuses.rejected"), variant: "destructive" },
      4: { label: t("dailyWages.statuses.paidInPayroll"), variant: "secondary" },
    }),
    [t],
  );

  const columns = useMemo<DataGridColumn<(typeof vm.entries)[number]>[]>(
    () => [
      {
        key: "staffMemberName",
        label: t("dailyWages.fields.employee"),
        render: (_v, r) => (
          <div>
            <div className="font-medium text-nx-ink">{r.staffMemberName}</div>
            <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
              {r.employeeCode}
              {r.tradeSpecialty ? ` · ${r.tradeSpecialty}` : ""}
            </div>
          </div>
        ),
      },
      {
        key: "workDate",
        label: t("dailyWages.fields.workDate"),
        render: (_v, r) => <span>{formatHrmsDate(r.workDate, language)}</span>,
      },
      {
        key: "projectName",
        label: t("dailyWages.fields.project"),
        render: (_v, r) => (
          <span>
            {r.projectName || "—"}
            {r.constructionSiteName ? ` / ${r.constructionSiteName}` : ""}
          </span>
        ),
      },
      {
        key: "payableUnits",
        label: t("dailyWages.fields.payableUnits"),
        render: (_v, r) => <span className="font-mono">{r.payableUnits}</span>,
      },
      {
        key: "overtimeUnits",
        label: t("dailyWages.fields.overtimeUnits"),
        render: (_v, r) => <span className="font-mono">{r.overtimeUnits}</span>,
      },
      {
        key: "totalAmount",
        label: t("dailyWages.fields.totalAmount"),
        render: (_v, r) => (
          <span className="font-mono font-semibold" dir="ltr">
            {r.isRedacted ? "•••" : `${r.currency} ${(r.totalAmount ?? 0).toFixed(2)}`}
          </span>
        ),
      },
      {
        key: "status",
        label: t("dailyWages.fields.status"),
        render: (_v, r) => {
          const s = statusMeta[resolveEnumCode(r.status, DAILY_WAGE_STATUS_MAP)] ?? {
            label: String(r.status),
            variant: "outline" as const,
          };
          return <Badge variant={s.variant}>{s.label}</Badge>;
        },
      },
      {
        key: "id",
        label: "",
        render: (_v, r) => {
          const st = resolveEnumCode(r.status, DAILY_WAGE_STATUS_MAP);
          return (
            <div className="flex items-center justify-end gap-1">
              {canCreate && st === 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("dailyWages.actions.submit")}
                  onClick={() => vm.runAction(r.id, "submit")}
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
              {canApprove && (st === 0 || st === 1) && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("dailyWages.actions.approve")}
                  onClick={() => vm.runAction(r.id, "approve")}
                >
                  <CheckCircle2 className="h-4 w-4 text-success" />
                </Button>
              )}
              {canApprove && st !== 4 && st !== 3 && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("dailyWages.actions.reject")}
                  onClick={() => vm.runAction(r.id, "reject")}
                >
                  <XCircle className="h-4 w-4 text-destructive" />
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [t, language, canCreate, canApprove, statusMeta, vm],
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
            <Hammer className="h-6 w-6 text-primary" /> {t("dailyWages.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("dailyWages.subtitle")}</p>
        </div>
        {canCreate && (
          <Button onClick={() => vm.setOpen(true)}>
            <Plus className="me-1.5 h-4 w-4" /> {t("dailyWages.actions.addEntry")}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("dailyWages.kpi.totalEntries")}</div>
          <div className="mt-1 font-mono text-2xl font-bold">{vm.summary?.totalEntries ?? 0}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("dailyWages.kpi.approved")}</div>
          <div className="mt-1 font-mono text-2xl font-bold">
            {vm.summary?.approvedEntries ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("dailyWages.kpi.totalUnits")}</div>
          <div className="mt-1 font-mono text-2xl font-bold">
            {vm.summary?.totalPayableUnits ?? 0}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("dailyWages.kpi.totalAmount")}</div>
          <div className="mt-1 font-mono text-2xl font-bold" dir="ltr">
            {vm.summary?.isRedacted
              ? "•••"
              : `${vm.summary?.currency ?? "EGP"} ${(vm.summary?.totalAmount ?? 0).toFixed(2)}`}
          </div>
        </Card>
      </div>

      <Tabs value={vm.activeTab} onValueChange={vm.setActiveTab} className="space-y-4">
        <TabsList className="max-w-full overflow-x-auto flex-nowrap justify-start">
          <TabsTrigger value="entries">
            <Hammer className="me-1.5 h-4 w-4" /> {t("dailyWages.tabs.entries")}
          </TabsTrigger>
          {canMuster && (
            <TabsTrigger value="muster">
              <ClipboardList className="me-1.5 h-4 w-4" /> {t("dailyWages.tabs.muster")}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="entries">
          <TanStackCrudTable
            tableId="hrms.daily-wages.list"
            data={vm.entries}
            columns={columns}
            loading={vm.isLoadingEntries}
            hideToolbar
            hidePagination
            emptyMessage={t("dailyWages.empty")}
          />
        </TabsContent>

        {canMuster && (
          <TabsContent value="muster" className="space-y-4">
            <Card className="p-4 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-nx-ink">
                  {t("dailyWages.muster.title")}
                </h2>
                <p className="text-xs text-nx-ink-3">{t("dailyWages.muster.subtitle")}</p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <Label className="text-xs">{t("dailyWages.fields.project")}</Label>
                  <Select
                    value={vm.musterProjectId}
                    onValueChange={(v) => {
                      vm.setMusterProjectId(v);
                      vm.setMusterSiteId("");
                      vm.setMusterDraft({});
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("dailyWages.fields.project")} />
                    </SelectTrigger>
                    <SelectContent>
                      {vm.projects.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{t("dailyWages.fields.site")}</Label>
                  <Select
                    value={vm.musterSiteId}
                    onValueChange={(v) => {
                      vm.setMusterSiteId(v);
                      vm.setMusterDraft({});
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("dailyWages.fields.site")} />
                    </SelectTrigger>
                    <SelectContent>
                      {vm.musterSites.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{t("dailyWages.fields.workDate")}</Label>
                  <DatePicker
                    value={vm.musterDate}
                    onChange={(val) => {
                      vm.setMusterDate(val);
                      vm.setMusterDraft({});
                    }}
                    locale={getHrmsDateLocale(language)}
                    aria-label={t("dailyWages.fields.workDate")}
                  />
                </div>
              </div>

              {!vm.musterProjectId || !vm.musterSiteId ? (
                <div className="rounded border border-nx-line p-6 text-center text-sm text-nx-ink-3">
                  {t("dailyWages.muster.selectPrompt")}
                </div>
              ) : vm.isLoadingMusterCrew ? (
                <div className="p-6 text-center text-sm text-nx-ink-3">...</div>
              ) : vm.musterCrew.length === 0 ? (
                <div className="rounded border border-nx-line p-6 text-center text-sm text-nx-ink-3">
                  {t("dailyWages.muster.emptyCrew")}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="overflow-x-auto rounded-lg border border-nx-line">
                    <table className="w-full text-sm">
                      <thead className="bg-nx-raised text-xs text-nx-ink-3">
                        <tr>
                          <th className="p-2.5 text-start">{t("dailyWages.fields.employee")}</th>
                          <th className="p-2.5 text-start">{t("dailyWages.muster.subcontractor")}</th>
                          <th className="p-2.5 text-start">{t("dailyWages.fields.status")}</th>
                          <th className="p-2.5 text-start">{t("dailyWages.muster.overtimeHrs")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-nx-line">
                        {vm.musterCrew.map((m) => {
                          const existingSt =
                            m.existingStatus !== null && m.existingStatus !== undefined
                              ? resolveEnumCode(m.existingStatus, DAILY_WAGE_STATUS_MAP)
                              : -1;
                          const locked = existingSt === 2 || existingSt === 4;
                          const draft = vm.musterDraft[m.staffMemberId] ?? {
                            state: resolveEnumCode(m.suggestedState, MUSTER_STATE_MAP, 1),
                            overtimeUnits: String(m.existingOvertimeUnits ?? 0),
                            notes: m.notes ?? "",
                          };
                          return (
                            <tr key={m.staffMemberId}>
                              <td className="p-2.5">
                                <div className="font-medium text-nx-ink">{m.staffMemberName}</div>
                                <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
                                  {m.employeeCode}
                                  {m.tradeSpecialty ? ` · ${m.tradeSpecialty}` : ""}
                                </div>
                              </td>
                              <td className="p-2.5">
                                {m.subcontractorName ? (
                                  <Badge variant="outline">{m.subcontractorName}</Badge>
                                ) : (
                                  <Badge variant="secondary">
                                    {t("dailyWages.muster.directLabour")}
                                  </Badge>
                                )}
                              </td>
                              <td className="p-2.5">
                                {locked ? (
                                  <Badge variant="default">{t("dailyWages.muster.lockedPaid")}</Badge>
                                ) : (
                                  <Select
                                    value={String(draft.state)}
                                    onValueChange={(val) =>
                                      vm.setMusterDraft((prev) => ({
                                        ...prev,
                                        [m.staffMemberId]: { ...draft, state: Number(val) },
                                      }))
                                    }
                                  >
                                    <SelectTrigger className="w-40">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="1">{t("dailyWages.muster.present")}</SelectItem>
                                      <SelectItem value="2">{t("dailyWages.muster.halfDay")}</SelectItem>
                                      <SelectItem value="3">{t("dailyWages.muster.absent")}</SelectItem>
                                    </SelectContent>
                                  </Select>
                                )}
                              </td>
                              <td className="p-2.5">
                                <Input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  max="12"
                                  disabled={locked}
                                  className="w-24 font-mono"
                                  dir="ltr"
                                  value={draft.overtimeUnits}
                                  onChange={(e) =>
                                    vm.setMusterDraft((prev) => ({
                                      ...prev,
                                      [m.staffMemberId]: {
                                        ...draft,
                                        overtimeUnits: e.target.value,
                                      },
                                    }))
                                  }
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={vm.musterAutoSubmit}
                        onCheckedChange={vm.setMusterAutoSubmit}
                      />
                      <span className="text-xs text-nx-ink-2">
                        {t("dailyWages.muster.autoSubmit")}
                      </span>
                    </div>
                    <Button disabled={vm.isSubmittingMuster} onClick={vm.submitMuster}>
                      {vm.isSubmittingMuster
                        ? t("dailyWages.muster.saving")
                        : t("dailyWages.muster.submitBatch")}
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={vm.open} onOpenChange={vm.setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("dailyWages.actions.addEntry")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("dailyWages.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.form.staffMemberId}
                onChange={(v) =>
                  vm.setForm({ ...vm.form, staffMemberId: typeof v === "string" ? v : "" })
                }
                activeOnly
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("dailyWages.fields.project")}</Label>
                <Select
                  value={vm.form.projectId}
                  onValueChange={(v) =>
                    vm.setForm({ ...vm.form, projectId: v, constructionSiteId: "" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("dailyWages.actions.optional")} />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("dailyWages.fields.site")}</Label>
                <Select
                  value={vm.form.constructionSiteId}
                  onValueChange={(v) => vm.setForm({ ...vm.form, constructionSiteId: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("dailyWages.actions.optional")} />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.sites.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>{t("dailyWages.fields.workDate")} *</Label>
                <DatePicker
                  value={vm.form.workDate}
                  onChange={(val) => vm.setForm({ ...vm.form, workDate: val })}
                  locale={getHrmsDateLocale(language)}
                  required
                  aria-label={t("dailyWages.fields.workDate")}
                />
              </div>
              <div>
                <Label>{t("dailyWages.fields.dailyRate")}</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder={t("dailyWages.placeholders.autoRate")}
                  value={vm.form.dailyRateOverride}
                  onChange={(e) => vm.setForm({ ...vm.form, dailyRateOverride: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("dailyWages.fields.payableUnits")} *</Label>
                <Input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="3"
                  value={vm.form.payableUnits}
                  onChange={(e) => vm.setForm({ ...vm.form, payableUnits: e.target.value })}
                  dir="ltr"
                />
              </div>
              <div>
                <Label>{t("dailyWages.fields.overtimeUnits")}</Label>
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="12"
                  value={vm.form.overtimeUnits}
                  onChange={(e) => vm.setForm({ ...vm.form, overtimeUnits: e.target.value })}
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <Label>{t("dailyWages.fields.notes")}</Label>
              <Input
                value={vm.form.notes}
                onChange={(e) => vm.setForm({ ...vm.form, notes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setOpen(false)}>
              {t("dailyWages.actions.cancel")}
            </Button>
            <Button disabled={!vm.form.staffMemberId || vm.isCreating} onClick={vm.createEntry}>
              {t("dailyWages.actions.addEntry")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
