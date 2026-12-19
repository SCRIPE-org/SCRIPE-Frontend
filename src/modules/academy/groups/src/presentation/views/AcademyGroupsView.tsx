"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@core/routing/link";
import { useRouter, useSearchParams } from "@core/routing/navigation";
import {
  Archive,
  Award,
  Calendar,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  ShieldAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import {
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  GenericCrudView,
  GenericSelect,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type CrudStatusTabItem,
  type GenericSelectOption,
  type StatGridItem,
} from "@core/crud";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import {
  WeeklySchedulePicker,
  type WeeklyScheduleValue,
} from "@core/ui/forms/weekly-schedule-picker";
import {
  AcademyWorkspaceGate,
  evaluateGroupCapacity,
  preferredName,
} from "@modules/academy/shared";
import type {
  CreateTrainingGroupPayload,
  TrainingGroup,
} from "../../domain/entities/TrainingGroup";
import { EditTrainingGroupModal } from "../components/EditTrainingGroupModal";
import { useTrainingGroupsViewModel } from "../viewmodels/useTrainingGroupsViewModel";

const ALL_STATUS = "all";
const ALL_OFFERINGS = "all";

export function AcademyGroupsView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const seasonFilter = searchParams?.get("seasonId") || "";

  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyGroups");
  const vm = useTrainingGroupsViewModel();
  const confirmAction = useConfirmedAction();
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();

  const [searchQuery, setSearchQuery] = useState("");
  const [offeringFilter, setOfferingFilter] = useState(ALL_OFFERINGS);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createOfferingId, setCreateOfferingId] = useState("");
  const [createNameEn, setCreateNameEn] = useState("");
  const [createNameAr, setCreateNameAr] = useState("");
  const [createCode, setCreateCode] = useState("");
  const [createMinCap, setCreateMinCap] = useState(1);
  const [createMaxCap, setCreateMaxCap] = useState(20);
  const [createSchedule, setCreateSchedule] = useState<WeeklyScheduleValue>({
    daysOfWeek: [],
    startTime: "",
    endTime: "",
    timeZoneId: "UTC",
    descriptionEn: "",
    descriptionAr: "",
    isValid: true,
  });

  const [editTargetGroup, setEditTargetGroup] = useState<TrainingGroup | null>(null);

  const canView = vm.canView;
  const fetchGroups = vm.fetchGroups;
  const loadOfferings = vm.loadOfferings;
  const vmGroups = vm.groups;
  const vmOfferings = vm.offerings;
  const vmStatusFilter = vm.statusFilter;
  const vmLoading = vm.loading;
  const vmError = vm.error;

  useEffect(() => {
    if (canView) {
      void fetchGroups();
      void loadOfferings();
    }
  }, [canView, fetchGroups, loadOfferings]);

  const filteredGroups = useMemo(() => {
    return vmGroups.filter((g) => {
      if (vmStatusFilter && g.status !== vmStatusFilter) return false;
      if (offeringFilter !== ALL_OFFERINGS && g.offeringId !== offeringFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const haystack = [g.nameEn, g.nameAr, g.code, g.offeringNameEn, g.offeringNameAr]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [offeringFilter, searchQuery, vmGroups, vmStatusFilter]);

  const eligibleOfferings = useMemo(
    () =>
      vmOfferings.filter(
        (offering) =>
          offering.status !== "Completed" &&
          offering.status !== "Cancelled" &&
          (!seasonFilter || offering.seasonId === seasonFilter),
      ),
    [seasonFilter, vmOfferings],
  );

  const selectedOfferingIsEligible = eligibleOfferings.some((o) => o.id === createOfferingId);

  const offeringSelectOptions: GenericSelectOption[] = useMemo(
    () =>
      eligibleOfferings.map((o) => ({
        value: o.id,
        label: preferredName(o.nameEn, o.nameAr, language) || o.id,
        description: `${t("academyGroups.capacity")}: ${o.enrolledCount ?? 0}/${o.maxCapacity}`,
      })),
    [eligibleOfferings, language, t],
  );

  const kpiCards: StatGridItem[] = useMemo(() => {
    const all = vmGroups;
    const nearCapacity = all.filter(
      (g) => g.maxCapacity > 0 && g.activeMemberCount / g.maxCapacity >= 0.9,
    ).length;
    const totalAthletes = all.reduce((sum, g) => sum + (g.activeMemberCount || 0), 0);
    const activeSquads = all.filter((g) => g.status === "Active").length;
    return [
      { label: t("academyGroups.kpiTotalGroups"), value: all.length, icon: Layers, featured: true },
      { label: t("academyGroups.kpiNearCapacity"), value: nearCapacity, icon: Award },
      { label: t("academyGroups.kpiTotalAthletes"), value: totalAthletes, icon: Users },
      { label: t("academyGroups.kpiActiveGroups"), value: activeSquads, icon: UserPlus },
    ];
  }, [t, vmGroups]);

  const statusTabs: CrudStatusTabItem[] = useMemo(() => {
    const all = vmGroups;
    const count = (st: string) => all.filter((g) => g.status === st).length;
    return [
      { key: ALL_STATUS, label: t("academyGroups.allStatuses"), count: all.length },
      {
        key: "Active",
        label: t("academyGroups.statusActive"),
        count: count("Active"),
        tone: "success",
      },
      { key: "Draft", label: t("academyGroups.statusDraft"), count: count("Draft"), tone: "info" },
      { key: "Archived", label: t("academyGroups.statusArchived"), count: count("Archived") },
    ];
  }, [t, vmGroups]);

  const columns: CrudColumn<TrainingGroup>[] = useMemo(
    () => [
      {
        key: "nameEn",
        label: t("academyGroups.groupName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, g) => (
          <CellIdentity
            primary={<bdi>{preferredName(g.nameEn, g.nameAr, language)}</bdi>}
            secondary={
              <bdi>
                {preferredName(g.offeringNameEn, g.offeringNameAr, language) || g.code || "—"}
              </bdi>
            }
          />
        ),
      },
      {
        key: "code",
        label: t("academyGroups.code"),
        sortable: true,
        priority: "detail",
        hideWhenSplit: true,
        hideOnMobile: true,
        render: (_, g) => <span className="font-mono text-xs text-nx-ink-2">{g.code || "—"}</span>,
      },
      {
        key: "activeMemberCount",
        label: t("academyGroups.capacity"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (_, g) => {
          const cap = evaluateGroupCapacity(g.activeMemberCount, g.maxCapacity);
          const tone = cap.isFull ? "danger" : cap.isNearFull ? "warning" : "success";
          return (
            <div className="flex items-center justify-end gap-2">
              <CellNumeric value={g.activeMemberCount} suffix={`/${g.maxCapacity}`} emphasize />
              <CellStatusDot
                label={preferredName(cap.badgeLabelEn, cap.badgeLabelAr, language)}
                tone={tone}
              />
            </div>
          );
        },
      },
      {
        key: "status",
        label: t("academyGroups.status"),
        sortable: true,
        priority: "core",
        render: (_, g) => (
          <CellStatusDot label={g.status} tone={g.status === "Active" ? "success" : "neutral"} />
        ),
      },
    ],
    [language, t],
  );

  const crudViewModel = useMemo(
    () => ({
      items: filteredGroups,
      loading: vmLoading,
      error: vmError,
      selectedItems,
      setSelectedItems,
      sortBy: vm.sortBy,
      sortDirection: vm.sortDirection,
      handleSortChange: vm.handleSortChange,
      refreshItems: async () => {
        await fetchGroups();
      },
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => setShowCreateModal(true),
      isEditModalOpen: false,
      closeEditModal: () => undefined,
    }),
    [
      fetchGroups,
      filteredGroups,
      selectedItems,
      vm.handleSortChange,
      vm.sortBy,
      vm.sortDirection,
      vmError,
      vmLoading,
    ],
  );

  const crudConfig: CrudConfig<TrainingGroup> = useMemo(
    () => ({
      tableId: "academy.groups",
      defaultSummaryCollapsed: true,
      titleKey: "academyGroups.title",
      subtitleKey: "academyGroups.subtitle",
      resource: "academy.groups",
      layoutPreset: "operational-split",
      integratedToolbar: true,
      kpiStyle: "compact",
      kpiCollapsible: true,
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      kpiCards,
      statusTabs,
      activeStatusTab: vm.statusFilter || ALL_STATUS,
      onStatusTabChange: (key) => vm.setStatusFilter(key === ALL_STATUS ? "" : key),
      selectedRowId: selectedId,
      getRowHref: (g) => `/academy/groups/${encodeURIComponent(g.id)}`,
      onRowSelect: (row) => {
        if (row) openDetail(row.id);
        else closeDetail();
      },
      hideAddButton: true,
      columns,
      permissions: {
        canView: vm.canView,
        canCreate: vm.canCreate,
        canUpdate: vm.canManage,
        canDelete: vm.canDelete,
      },
      searchConfig: { enabled: true },
      getActions: (): CrudAction<TrainingGroup>[] => [
        {
          label: t("academyGroups.viewFullDetails"),
          icon: <ExternalLink className="h-4 w-4" aria-hidden="true" />,
          onClick: async (g) => {
            router.push(`/academy/groups/${encodeURIComponent(g.id)}`);
          },
        },
        {
          label: t("academyGroups.editGroup"),
          icon: <Pencil className="h-4 w-4" aria-hidden="true" />,
          show: (g) => vm.canManage && g.status !== "Archived",
          onClick: async (g) => setEditTargetGroup(g),
        },
        {
          label: t("academyGroups.archiveGroup"),
          icon: <Archive className="h-4 w-4" aria-hidden="true" />,
          variant: "destructive",
          show: (g) => vm.canDelete && g.status !== "Archived",
          onClick: async (g) => {
            confirmAction.requestConfirmation(
              async () => {
                await vm.archiveGroup(g.id);
              },
              {
                title: t("academyGroups.archiveGroup"),
                description: t("academyGroups.archiveConfirmation"),
                variant: "destructive",
                confirmButtonText: t("academyGroups.confirm"),
              },
            );
          },
        },
      ],
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2">
          <Select value={offeringFilter} onValueChange={setOfferingFilter}>
            <SelectTrigger className="w-48" aria-label={t("academyGroups.filterByOffering")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_OFFERINGS}>{t("academyGroups.allOfferings")}</SelectItem>
              {vm.offerings.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {preferredName(o.nameEn, o.nameAr, language) || o.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DataExchangeToolbarActions
            entityKey="academy.group"
            activeSearch={searchQuery}
            onImportComplete={() => void vm.fetchGroups()}
          />

          {vm.canCreate && (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowCreateModal(true)}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("academyGroups.createNewGroup")}</span>
            </Button>
          )}
        </div>
      ),
      renderSplitDetail: (grp) => {
        const cap = evaluateGroupCapacity(grp.activeMemberCount, grp.maxCapacity);
        const capVariant = cap.isFull ? "destructive" : cap.isNearFull ? "warning" : "success";
        return (
          <div className="space-y-4">
            <div className="space-y-1.5 border-b border-nx-line pb-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-nx-ink truncate">
                  <bdi>{preferredName(grp.nameEn, grp.nameAr, language)}</bdi>
                </h3>
                <Badge variant={grp.status === "Active" ? "success" : "secondary"}>
                  {grp.status}
                </Badge>
              </div>
              <p className="text-xs text-nx-ink-2">
                <bdi>{preferredName(grp.offeringNameEn, grp.offeringNameAr, language)}</bdi>
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">{t("academyGroups.minCapacity")}</dt>
                <dd className="font-bold text-nx-ink mt-0.5">
                  {grp.minCapacity} {t("academyGroups.athletesCountUnit")}
                </dd>
              </div>
              <div className="rounded-lg border border-nx-line bg-nx-raised p-2.5">
                <dt className="text-nx-ink-3">{t("academyGroups.maxCapacity")}</dt>
                <dd className="font-bold text-nx-ink mt-0.5">
                  {grp.activeMemberCount} / {grp.maxCapacity}
                </dd>
              </div>
              <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5 flex items-center justify-between">
                <span className="text-nx-ink-3">{t("academyGroups.capacity")}</span>
                <Badge variant={capVariant}>
                  {preferredName(cap.badgeLabelEn, cap.badgeLabelAr, language)}
                </Badge>
              </div>
              {(grp.scheduleDescriptionEn || grp.scheduleDescriptionAr) && (
                <div className="col-span-2 rounded-lg border border-nx-line bg-nx-raised p-2.5">
                  <dt className="text-nx-ink-3 flex items-center gap-1">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    <span>{t("academyGroups.schedule")}</span>
                  </dt>
                  <dd className="text-nx-ink mt-1">
                    {preferredName(grp.scheduleDescriptionEn, grp.scheduleDescriptionAr, language)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-nx-line">
              <Button asChild size="sm">
                <Link href={`/academy/groups/${encodeURIComponent(grp.id)}`} className="gap-1.5">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("academyGroups.viewFullDetails")}</span>
                </Link>
              </Button>
              {vm.canManage && grp.status !== "Archived" && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditTargetGroup(grp)}
                >
                  {t("academyGroups.editGroup")}
                </Button>
              )}
            </div>
          </div>
        );
      },
    }),
    [
      closeDetail,
      columns,
      confirmAction,
      kpiCards,
      language,
      offeringFilter,
      openDetail,
      router,
      searchQuery,
      selectedId,
      statusTabs,
      t,
      vm,
    ],
  );

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !selectedOfferingIsEligible ||
      !createNameEn.trim() ||
      !createNameAr.trim() ||
      !createSchedule.isValid
    )
      return;

    const payload: CreateTrainingGroupPayload = {
      offeringId: createOfferingId,
      nameEn: createNameEn.trim(),
      nameAr: createNameAr.trim(),
      code: createCode.trim() || undefined,
      minCapacity: Number(createMinCap),
      maxCapacity: Number(createMaxCap),
      scheduleDaysOfWeek:
        createSchedule.daysOfWeek.length > 0 ? createSchedule.daysOfWeek : undefined,
      scheduleStartTime: createSchedule.startTime || undefined,
      scheduleEndTime: createSchedule.endTime || undefined,
      scheduleTimeZoneId: createSchedule.timeZoneId || "UTC",
      scheduleDescriptionEn: createSchedule.descriptionEn || undefined,
      scheduleDescriptionAr: createSchedule.descriptionAr || undefined,
    };

    const created = await vm.createGroup(payload);
    setShowCreateModal(false);
    setCreateNameEn("");
    setCreateNameAr("");
    setCreateCode("");
    if (created?.id) openDetail(created.id);
  };

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate>
        <div dir={direction} className="p-6">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academyGroups.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyGroups.unauthorizedDesc")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  return (
    <AcademyWorkspaceGate>
      <div dir={direction} className="p-4 md:p-6 space-y-4">
        {seasonFilter && (
          <div className="flex items-center justify-between p-3 rounded-xl border border-nx-accent bg-nx-accent-wash text-xs">
            <span className="font-semibold text-nx-ink">
              {t("academyGroups.seasonFilterLabel")}: {seasonFilter}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => router.push("/academy/groups")}
            >
              {t("academyGroups.clearFilter")}
            </Button>
          </div>
        )}

        <GenericCrudView<TrainingGroup>
          config={crudConfig}
          viewModel={crudViewModel}
          search={{
            value: searchQuery,
            onChange: setSearchQuery,
            placeholder: t("academyGroups.searchPlaceholder"),
          }}
        />

        {/* Create Group Dialog */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent
            dir={direction}
            className="max-w-xl max-h-[90vh] overflow-y-auto bg-nx-surface border-nx-line"
          >
            <DialogHeader>
              <DialogTitle>{t("academyGroups.modalCreateTitle")}</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateGroupSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyGroups.offering")}</Label>
                <GenericSelect
                  options={offeringSelectOptions}
                  value={createOfferingId}
                  onValueChange={(value: string) => setCreateOfferingId(value)}
                  placeholder={t("academyGroups.selectOffering")}
                  loading={vm.loadingOfferings}
                  error={vm.offeringsError}
                  onRetry={() => void vm.loadOfferings()}
                  emptyText={t("academyGroups.noEligibleOfferings")}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="create-group-name-en">{t("academyGroups.groupNameEn")}</Label>
                  <Input
                    id="create-group-name-en"
                    required
                    value={createNameEn}
                    onChange={(e) => setCreateNameEn(e.target.value)}
                    placeholder="e.g. U14 Alpha"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="create-group-name-ar">{t("academyGroups.groupNameAr")}</Label>
                  <Input
                    id="create-group-name-ar"
                    required
                    value={createNameAr}
                    onChange={(e) => setCreateNameAr(e.target.value)}
                    placeholder="مثال: تحت 14 ألفا"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="create-group-code">{t("academyGroups.code")}</Label>
                  <Input
                    id="create-group-code"
                    value={createCode}
                    onChange={(e) => setCreateCode(e.target.value)}
                    placeholder="U14-ALP"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="create-group-min-cap">{t("academyGroups.minCapacity")}</Label>
                  <Input
                    id="create-group-min-cap"
                    type="number"
                    min={1}
                    value={createMinCap}
                    onChange={(e) => setCreateMinCap(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="create-group-max-cap">{t("academyGroups.maxCapacity")}</Label>
                  <Input
                    id="create-group-max-cap"
                    type="number"
                    min={1}
                    value={createMaxCap}
                    onChange={(e) => setCreateMaxCap(Number(e.target.value))}
                  />
                </div>
              </div>

              <WeeklySchedulePicker onChange={setCreateSchedule} />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  {t("academyGroups.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={vm.loading}
                  disabled={
                    !selectedOfferingIsEligible ||
                    !createNameEn.trim() ||
                    !createNameAr.trim() ||
                    !createSchedule.isValid
                  }
                >
                  {t("academyGroups.save")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {editTargetGroup && (
          <EditTrainingGroupModal
            group={editTargetGroup}
            isOpen={Boolean(editTargetGroup)}
            onClose={() => setEditTargetGroup(null)}
            onSubmit={async (id, payload) => {
              await vm.updateGroup(id, payload);
            }}
            onSuccess={() => void vm.fetchGroups()}
          />
        )}

        <ConfirmationDialog
          open={confirmAction.isOpen}
          onOpenChange={(open) => {
            if (!open) confirmAction.cancel();
          }}
          title={confirmAction.options.title ?? ""}
          description={confirmAction.options.description ?? ""}
          confirmText={confirmAction.options.confirmButtonText ?? t("academyGroups.confirm")}
          variant={confirmAction.options.variant ?? "destructive"}
          isLoading={confirmAction.isPending}
          preventAutoClose
          onConfirm={confirmAction.execute}
          onCancel={confirmAction.cancel}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
