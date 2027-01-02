"use client";

import React, { useMemo } from "react";
import {
  HardHat,
  MapPin,
  Users,
  Plus,
  Trash2,
  CheckCircle2,
  PauseCircle,
  Archive,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import { TanStackCrudTable, type DataGridColumn } from "@core/crud";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { StaffMemberSearchPicker } from "../../../../shared/components/StaffMemberSearchPicker";
import { formatHrmsDate, getHrmsDateLocale } from "../../../../shared/utils/hrmsDateFormat";
import {
  PROJECT_STATUS_MAP,
  SITE_STATUS_MAP,
  resolveEnumCode,
} from "../../../../shared/utils/enumNormalize";
import type {
  ConstructionSiteDto,
  HrmsProjectDto,
  ProjectStaffAssignmentDto,
} from "../../domain/entities/ProjectsEntities";
import { useProjectsManagementViewModel } from "../viewmodels/useProjectsManagementViewModel";

export function ProjectsManagementView() {
  const { t, language } = useI18n();
  const vm = useProjectsManagementViewModel();
  const canCreate = usePermission(HRMS_PERMISSIONS.HRMS_PROJECT_CREATE);
  const canUpdate = usePermission(HRMS_PERMISSIONS.HRMS_PROJECT_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.HRMS_PROJECT_DELETE);

  const projectStatusMeta = useMemo(
    (): Record<
      number,
      { label: string; variant: "default" | "secondary" | "outline" | "destructive" }
    > => ({
      0: { label: t("hrmsProjects.statuses.planned"), variant: "secondary" },
      1: { label: t("hrmsProjects.statuses.active"), variant: "default" },
      2: { label: t("hrmsProjects.statuses.onHold"), variant: "outline" },
      3: { label: t("hrmsProjects.statuses.completed"), variant: "secondary" },
      4: { label: t("hrmsProjects.statuses.archived"), variant: "destructive" },
    }),
    [t],
  );

  const siteStatusLabel = useMemo(
    (): Record<number, string> => ({
      1: t("hrmsProjects.statuses.active"),
      2: t("hrmsProjects.statuses.suspended"),
      3: t("hrmsProjects.statuses.completed"),
      4: t("hrmsProjects.statuses.archived"),
    }),
    [t],
  );

  const projectCols = useMemo<DataGridColumn<HrmsProjectDto>[]>(
    () => [
      {
        key: "code",
        label: t("hrmsProjects.fields.code"),
        render: (_v, r) => (
          <span className="font-mono text-xs font-semibold text-nx-ink" dir="ltr">
            {r.code}
          </span>
        ),
      },
      {
        key: "name",
        label: t("hrmsProjects.fields.name"),
        render: (_v, r) => (
          <div>
            <div className="font-medium text-nx-ink">
              {language === "ar" && r.nameAr ? r.nameAr : r.name}
            </div>
            {r.clientName && <div className="text-xs text-nx-ink-3">{r.clientName}</div>}
          </div>
        ),
      },
      {
        key: "status",
        label: t("hrmsProjects.fields.status"),
        render: (_v, r) => {
          const code = resolveEnumCode(r.status, PROJECT_STATUS_MAP);
          const st = projectStatusMeta[code] ?? {
            label: String(r.status),
            variant: "outline" as const,
          };
          return <Badge variant={st.variant}>{st.label}</Badge>;
        },
      },
      {
        key: "siteCount",
        label: t("hrmsProjects.fields.sitesCount"),
        render: (_v, r) => <span className="font-mono">{r.siteCount}</span>,
      },
      {
        key: "activeAssignmentsCount",
        label: t("hrmsProjects.fields.workersCount"),
        render: (_v, r) => <span className="font-mono">{r.activeAssignmentsCount}</span>,
      },
      {
        key: "startDate",
        label: t("hrmsProjects.fields.startDate"),
        render: (_v, r) => <span>{r.startDate ? formatHrmsDate(r.startDate, language) : "—"}</span>,
      },
      {
        key: "id",
        label: "",
        render: (_v, r) => {
          const code = resolveEnumCode(r.status, PROJECT_STATUS_MAP);
          return canUpdate || canDelete ? (
            <div className="flex items-center justify-end gap-1">
              {canUpdate && code !== 1 && code !== 4 && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("hrmsProjects.actions.activate")}
                  onClick={() => vm.changeProjectStatus(r.id, 1)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                </Button>
              )}
              {canUpdate && code === 1 && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("hrmsProjects.actions.hold")}
                  onClick={() => vm.changeProjectStatus(r.id, 2)}
                >
                  <PauseCircle className="h-4 w-4" />
                </Button>
              )}
              {canUpdate && code !== 4 && (
                <Button
                  size="sm"
                  variant="ghost"
                  title={t("hrmsProjects.actions.archive")}
                  onClick={() => vm.changeProjectStatus(r.id, 4)}
                >
                  <Archive className="h-4 w-4" />
                </Button>
              )}
              {canDelete && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => vm.deleteProject(r.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ) : null;
        },
      },
    ],
    [t, language, canUpdate, canDelete, projectStatusMeta, vm],
  );

  const siteCols = useMemo<DataGridColumn<ConstructionSiteDto>[]>(
    () => [
      {
        key: "code",
        label: t("hrmsProjects.fields.code"),
        render: (_v, r) => (
          <span className="font-mono text-xs font-semibold" dir="ltr">
            {r.code}
          </span>
        ),
      },
      {
        key: "name",
        label: t("hrmsProjects.fields.site"),
        render: (_v, r) => (
          <div>
            <div className="font-medium text-nx-ink">
              {language === "ar" && r.nameAr ? r.nameAr : r.name}
            </div>
            <div className="text-xs text-nx-ink-3">
              {r.projectCode} · {r.projectName}
            </div>
          </div>
        ),
      },
      {
        key: "city",
        label: t("hrmsProjects.fields.city"),
        render: (_v, r) => <span>{r.city || "—"}</span>,
      },
      {
        key: "latitude",
        label: t("hrmsProjects.statuses.gpsLabel"),
        render: (_v, r) => (
          <span className="font-mono text-xs" dir="ltr">
            {r.latitude != null && r.longitude != null
              ? `${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}`
              : "—"}
          </span>
        ),
      },
      {
        key: "geofenceRadiusMeters",
        label: t("hrmsProjects.fields.geofenceRadius"),
        render: (_v, r) => (
          <span className="font-mono">
            {r.requireGeofenceCheck
              ? `${r.geofenceRadiusMeters}m`
              : t("hrmsProjects.statuses.geofenceOff")}
          </span>
        ),
      },
      {
        key: "status",
        label: t("hrmsProjects.fields.status"),
        render: (_v, r) => (
          <Badge variant="secondary">
            {siteStatusLabel[resolveEnumCode(r.status, SITE_STATUS_MAP)] ?? r.status}
          </Badge>
        ),
      },
    ],
    [t, language, siteStatusLabel],
  );

  const assignCols = useMemo<DataGridColumn<ProjectStaffAssignmentDto>[]>(
    () => [
      {
        key: "employeeCode",
        label: t("hrmsProjects.fields.employee"),
        render: (_v, r) => (
          <div>
            <div className="font-medium text-nx-ink">{r.staffMemberName}</div>
            <div className="font-mono text-xs text-nx-ink-3" dir="ltr">
              {r.employeeCode}
            </div>
          </div>
        ),
      },
      {
        key: "constructionSiteName",
        label: t("hrmsProjects.fields.site"),
        render: (_v, r) => <span>{r.constructionSiteName || "—"}</span>,
      },
      {
        key: "roleOnProject",
        label: t("hrmsProjects.fields.roleOnProject"),
        render: (_v, r) => <span>{r.roleOnProject || "—"}</span>,
      },
      {
        key: "allocationPercentage",
        label: t("hrmsProjects.fields.allocationPct"),
        render: (_v, r) => <span className="font-mono font-semibold">{r.allocationPercentage}%</span>,
      },
      {
        key: "effectiveFrom",
        label: t("hrmsProjects.fields.effectiveFrom"),
        render: (_v, r) => <span>{formatHrmsDate(r.effectiveFrom, language)}</span>,
      },
      {
        key: "isActive",
        label: t("hrmsProjects.fields.status"),
        render: (_v, r) => (
          <Badge variant={r.isActive ? "default" : "secondary"}>
            {r.isActive ? t("hrmsProjects.statuses.active") : t("hrmsProjects.statuses.ended")}
          </Badge>
        ),
      },
      {
        key: "id",
        label: "",
        render: (_v, r) =>
          canUpdate && r.isActive ? (
            <Button size="sm" variant="outline" onClick={() => vm.endAssignment(r.id)}>
              {t("hrmsProjects.actions.endAssignment")}
            </Button>
          ) : null,
      },
    ],
    [t, language, canUpdate, vm],
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-nx-ink">
            <HardHat className="h-6 w-6 text-primary" />
            {t("hrmsProjects.title")}
          </h1>
          <p className="mt-1 text-sm text-nx-ink-3">{t("hrmsProjects.subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  vm.setSiteForm((f) => ({ ...f, projectId: vm.effectiveProjectId }));
                  vm.setSiteDialogOpen(true);
                }}
                disabled={vm.projects.length === 0}
              >
                <MapPin className="me-1.5 h-4 w-4" /> {t("hrmsProjects.actions.addSite")}
              </Button>
              <Button onClick={() => vm.setProjectDialogOpen(true)}>
                <Plus className="me-1.5 h-4 w-4" /> {t("hrmsProjects.actions.addProject")}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("hrmsProjects.tabs.projects")}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-nx-ink">{vm.projects.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("hrmsProjects.statuses.active")}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-nx-ink">
            {vm.projects.filter((p) => resolveEnumCode(p.status, PROJECT_STATUS_MAP) === 1).length}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("hrmsProjects.tabs.sites")}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-nx-ink">{vm.sites.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-nx-ink-3">{t("hrmsProjects.fields.workersCount")}</div>
          <div className="mt-1 font-mono text-2xl font-bold text-nx-ink">
            {vm.projects.reduce((acc, p) => acc + p.activeAssignmentsCount, 0)}
          </div>
        </Card>
      </div>

      <Tabs value={vm.activeTab} onValueChange={vm.setActiveTab} className="space-y-4">
        <TabsList className="max-w-full overflow-x-auto flex-nowrap justify-start">
          <TabsTrigger value="projects">
            <HardHat className="me-1.5 h-4 w-4" /> {t("hrmsProjects.tabs.projects")}
          </TabsTrigger>
          <TabsTrigger value="sites">
            <MapPin className="me-1.5 h-4 w-4" /> {t("hrmsProjects.tabs.sites")}
          </TabsTrigger>
          <TabsTrigger value="assignments">
            <Users className="me-1.5 h-4 w-4" /> {t("hrmsProjects.tabs.assignments")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="projects" className="space-y-3">
          <div className="max-w-sm">
            <Input
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              placeholder={`${t("hrmsProjects.fields.code")} / ${t("hrmsProjects.fields.name")}...`}
            />
          </div>
          <TanStackCrudTable
            tableId="hrms.projects.list"
            data={vm.projects}
            columns={projectCols}
            loading={vm.isLoadingProjects}
            hideToolbar
            hidePagination
            emptyMessage={t("hrmsProjects.empty.projects")}
          />
        </TabsContent>

        <TabsContent value="sites" className="space-y-3">
          <TanStackCrudTable
            tableId="hrms.projects.sites"
            data={vm.sites}
            columns={siteCols}
            loading={vm.isLoadingSites}
            hideToolbar
            hidePagination
            emptyMessage={t("hrmsProjects.empty.sites")}
          />
        </TabsContent>

        <TabsContent value="assignments" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select value={vm.effectiveProjectId} onValueChange={vm.setSelectedProjectId}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder={t("hrmsProjects.fields.project")} />
              </SelectTrigger>
              <SelectContent>
                {vm.projects.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canUpdate && vm.effectiveProjectId && (
              <Button
                onClick={() => {
                  vm.setAssignForm((f) => ({ ...f, projectId: vm.effectiveProjectId }));
                  vm.setAssignDialogOpen(true);
                }}
              >
                <Plus className="me-1.5 h-4 w-4" /> {t("hrmsProjects.actions.assignWorker")}
              </Button>
            )}
          </div>
          <TanStackCrudTable
            tableId="hrms.projects.assignments"
            data={vm.assignments}
            columns={assignCols}
            loading={vm.isLoadingAssignments}
            hideToolbar
            hidePagination
            emptyMessage={t("hrmsProjects.empty.assignments")}
          />
        </TabsContent>
      </Tabs>

      {/* New Project Dialog */}
      <Dialog open={vm.projectDialogOpen} onOpenChange={vm.setProjectDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("hrmsProjects.actions.addProject")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t("hrmsProjects.fields.code")} *</Label>
              <Input
                value={vm.projForm.code}
                onChange={(e) => vm.setProjForm({ ...vm.projForm, code: e.target.value })}
                placeholder="PRJ-CAIRO-01"
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.clientName")}</Label>
              <Input
                value={vm.projForm.clientName}
                onChange={(e) => vm.setProjForm({ ...vm.projForm, clientName: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.name")} *</Label>
              <Input
                value={vm.projForm.name}
                onChange={(e) => vm.setProjForm({ ...vm.projForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.nameAr")}</Label>
              <Input
                value={vm.projForm.nameAr}
                onChange={(e) => vm.setProjForm({ ...vm.projForm, nameAr: e.target.value })}
                dir="rtl"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.startDate")}</Label>
              <DatePicker
                value={vm.projForm.startDate}
                onChange={(val) => vm.setProjForm({ ...vm.projForm, startDate: val })}
                maxDate={vm.projForm.plannedEndDate || undefined}
                locale={getHrmsDateLocale(language)}
                aria-label={t("hrmsProjects.fields.startDate")}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.plannedEndDate")}</Label>
              <DatePicker
                value={vm.projForm.plannedEndDate}
                onChange={(val) => vm.setProjForm({ ...vm.projForm, plannedEndDate: val })}
                minDate={vm.projForm.startDate || undefined}
                locale={getHrmsDateLocale(language)}
                aria-label={t("hrmsProjects.fields.plannedEndDate")}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.budget")}</Label>
              <Input
                type="number"
                min="0"
                value={vm.projForm.budgetAmount}
                onChange={(e) => vm.setProjForm({ ...vm.projForm, budgetAmount: e.target.value })}
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.manager")}</Label>
              <StaffMemberSearchPicker
                value={vm.projForm.projectManagerStaffId}
                onChange={(v) =>
                  vm.setProjForm({
                    ...vm.projForm,
                    projectManagerStaffId: typeof v === "string" ? v : "",
                  })
                }
                activeOnly
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setProjectDialogOpen(false)}>
              {t("hrmsProjects.actions.cancel")}
            </Button>
            <Button
              disabled={!vm.projForm.code || !vm.projForm.name || vm.isCreatingProject}
              onClick={vm.createProject}
            >
              {t("hrmsProjects.actions.addProject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Construction Site Dialog */}
      <Dialog open={vm.siteDialogOpen} onOpenChange={vm.setSiteDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{t("hrmsProjects.actions.addSite")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>{t("hrmsProjects.fields.project")} *</Label>
              <Select
                value={vm.siteForm.projectId}
                onValueChange={(v) => vm.setSiteForm({ ...vm.siteForm, projectId: v })}
              >
                <SelectTrigger>
                  <SelectValue />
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
              <Label>{t("hrmsProjects.fields.code")} *</Label>
              <Input
                value={vm.siteForm.code}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, code: e.target.value })}
                placeholder="SITE-A"
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.city")}</Label>
              <Input
                value={vm.siteForm.city}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, city: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.name")} *</Label>
              <Input
                value={vm.siteForm.name}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.nameAr")}</Label>
              <Input
                value={vm.siteForm.nameAr}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, nameAr: e.target.value })}
                dir="rtl"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.latitude")}</Label>
              <Input
                type="number"
                step="0.000001"
                value={vm.siteForm.latitude}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, latitude: e.target.value })}
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.longitude")}</Label>
              <Input
                type="number"
                step="0.000001"
                value={vm.siteForm.longitude}
                onChange={(e) => vm.setSiteForm({ ...vm.siteForm, longitude: e.target.value })}
                dir="ltr"
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.geofenceRadius")}</Label>
              <Input
                type="number"
                min="10"
                max="50000"
                value={vm.siteForm.geofenceRadiusMeters}
                onChange={(e) =>
                  vm.setSiteForm({ ...vm.siteForm, geofenceRadiusMeters: e.target.value })
                }
                dir="ltr"
              />
            </div>
            <div className="flex items-center justify-between pt-5">
              <Label>{t("hrmsProjects.fields.requireGeofence")}</Label>
              <Switch
                checked={vm.siteForm.requireGeofenceCheck}
                onCheckedChange={(c) => vm.setSiteForm({ ...vm.siteForm, requireGeofenceCheck: c })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setSiteDialogOpen(false)}>
              {t("hrmsProjects.actions.cancel")}
            </Button>
            <Button
              disabled={!vm.siteForm.code || !vm.siteForm.name || vm.isCreatingSite}
              onClick={vm.createSite}
            >
              {t("hrmsProjects.actions.addSite")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Staff Dialog */}
      <Dialog open={vm.assignDialogOpen} onOpenChange={vm.setAssignDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t("hrmsProjects.actions.assignWorker")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>{t("hrmsProjects.fields.employee")} *</Label>
              <StaffMemberSearchPicker
                value={vm.assignForm.staffMemberId}
                onChange={(v) =>
                  vm.setAssignForm({
                    ...vm.assignForm,
                    staffMemberId: typeof v === "string" ? v : "",
                  })
                }
                activeOnly
              />
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.site")}</Label>
              <Select
                value={vm.assignForm.constructionSiteId}
                onValueChange={(v) => vm.setAssignForm({ ...vm.assignForm, constructionSiteId: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("hrmsProjects.actions.optional")} />
                </SelectTrigger>
                <SelectContent>
                  {vm.sites
                    .filter((s) => s.projectId === (vm.assignForm.projectId || vm.effectiveProjectId))
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.code} — {s.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>{t("hrmsProjects.fields.roleOnProject")}</Label>
                <Input
                  value={vm.assignForm.roleOnProject}
                  onChange={(e) =>
                    vm.setAssignForm({ ...vm.assignForm, roleOnProject: e.target.value })
                  }
                  placeholder={t("hrmsProjects.placeholders.siteEngineer")}
                />
              </div>
              <div>
                <Label>{t("hrmsProjects.fields.allocationPct")} *</Label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={vm.assignForm.allocationPercentage}
                  onChange={(e) =>
                    vm.setAssignForm({ ...vm.assignForm, allocationPercentage: e.target.value })
                  }
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <Label>{t("hrmsProjects.fields.effectiveFrom")}</Label>
              <DatePicker
                value={vm.assignForm.effectiveFrom}
                onChange={(val) => vm.setAssignForm({ ...vm.assignForm, effectiveFrom: val })}
                locale={getHrmsDateLocale(language)}
                aria-label={t("hrmsProjects.fields.effectiveFrom")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => vm.setAssignDialogOpen(false)}>
              {t("hrmsProjects.actions.cancel")}
            </Button>
            <Button
              disabled={!vm.assignForm.staffMemberId || vm.isAssigningStaff}
              onClick={vm.assignStaff}
            >
              {t("hrmsProjects.actions.assignWorker")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
