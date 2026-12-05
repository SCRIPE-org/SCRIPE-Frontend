"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import {
  CellIdentity,
  CellStatusDot,
  GenericCrudView,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type CrudStatusTabItem,
  type StatGridItem,
} from "@core/crud";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { EmptyState } from "@core/ui/empty-state";
import { PageHeader } from "@core/ui/page-header";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import { computeExactAge } from "@core/utils/date";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { AcademyAthlete, AthleteQr } from "../../domain/entities/AcademyAthlete";
import { AthleteCard } from "../components/AthleteCard";
import { useAcademyAthletesViewModel } from "../viewmodels/useAcademyAthletesViewModel";

const ALL_SPORTS = "all";
const ALL_STATUS = "all";

function uniqueParticipations(athlete: AcademyAthlete) {
  return Array.from(new Map((athlete.participations ?? []).map((p) => [p.sportId, p])).values());
}

export function AcademyAthletesView() {
  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyAthletes");
  const isRestricted = useIsFieldRestricted("academy.athlete");
  const vm = useAcademyAthletesViewModel();
  const { selectedId, open: openDetail, close: closeDetail } = useDetailSheetUrlState();

  const [selectedStatus, setSelectedStatus] = useState<string>(ALL_STATUS);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [selectedQr, setSelectedQr] = useState<AthleteQr | null>(null);

  const [showIntakeWizard, setShowIntakeWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [isAdult, setIsAdult] = useState<boolean>(false);
  const [selectedGuardianPartyId, setSelectedGuardianPartyId] = useState<string | null>(null);

  const [firstNameEn, setFirstNameEn] = useState("");
  const [lastNameEn, setLastNameEn] = useState("");
  const [firstNameAr, setFirstNameAr] = useState("");
  const [lastNameAr, setLastNameAr] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("Male");
  const [nationalId, setNationalId] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [guardianRelationship, setGuardianRelationship] = useState("Father");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [medicalClearanceSigned, setMedicalClearanceSigned] = useState(false);
  const [medicalNotes, setMedicalNotes] = useState("");
  const [guardianConsentSigned, setGuardianConsentSigned] = useState(false);
  const [initialSportId, setInitialSportId] = useState("");
  const [skillLevel, setSkillLevel] = useState("Beginner");
  const [guardianSearchQuery, setGuardianSearchQuery] = useState("");

  const [registeredAthletePass, setRegisteredAthletePass] = useState<AcademyAthlete | null>(null);

  const [showAddSportModal, setShowAddSportModal] = useState(false);
  const [addSportTargetAthlete, setAddSportTargetAthlete] = useState<AcademyAthlete | null>(null);
  const [newSportId, setNewSportId] = useState("");
  const [newSportLevel, setNewSportLevel] = useState("Beginner");

  const inspectedAthlete = useMemo(() => {
    if (!selectedId) return null;
    if (vm.selectedAthlete?.id === selectedId) return vm.selectedAthlete;
    return vm.athletes.find((a) => a.id === selectedId) ?? null;
  }, [selectedId, vm.athletes, vm.selectedAthlete]);

  const inspectedAthleteId = inspectedAthlete?.id ?? null;
  const getAthleteQr = vm.getAthleteQr;
  const athletesList = vm.athletes;

  useEffect(() => {
    let active = true;
    if (!inspectedAthleteId) {
      setSelectedQr(null);
      return;
    }
    void getAthleteQr(inspectedAthleteId)
      .then((qr) => {
        if (active) setSelectedQr(qr);
      })
      .catch(() => {
        if (active) setSelectedQr(null);
      });
    return () => {
      active = false;
    };
  }, [getAthleteQr, inspectedAthleteId]);

  const filteredAthletes = useMemo(() => {
    if (selectedStatus === ALL_STATUS) return athletesList;
    return athletesList.filter((athlete) => {
      if (selectedStatus === "cleared")
        return athlete.medicalClearanceSigned && !athlete.medicalNotes;
      if (selectedStatus === "alert") return Boolean(athlete.medicalNotes);
      if (selectedStatus === "pending") return !athlete.medicalClearanceSigned;
      return true;
    });
  }, [athletesList, selectedStatus]);

  const calculatedAge = computeExactAge(dateOfBirth);
  const isAgeConsistent =
    calculatedAge === null ? true : isAdult ? calculatedAge >= 18 : calculatedAge < 18;

  const kpiCards: StatGridItem[] = useMemo(() => {
    const total = athletesList.length;
    const cleared = athletesList.filter((a) => a.medicalClearanceSigned && !a.medicalNotes).length;
    const alerts = athletesList.filter((a) => Boolean(a.medicalNotes)).length;
    const pending = athletesList.filter((a) => !a.medicalClearanceSigned).length;
    return [
      { label: t("academyAthletes.kpiTotal"), value: total, icon: Users, featured: true },
      { label: t("academyAthletes.kpiCleared"), value: cleared, icon: CheckCircle2 },
      { label: t("academyAthletes.kpiAlert"), value: alerts, icon: AlertTriangle },
      { label: t("academyAthletes.kpiPending"), value: pending, icon: Activity },
    ];
  }, [athletesList, t]);

  const statusTabs: CrudStatusTabItem[] = useMemo(() => {
    return [
      { key: ALL_STATUS, label: t("academyAthletes.tabAll"), count: athletesList.length },
      {
        key: "cleared",
        label: t("academyAthletes.tabCleared"),
        count: athletesList.filter((a) => a.medicalClearanceSigned && !a.medicalNotes).length,
        tone: "success",
      },
      {
        key: "alert",
        label: t("academyAthletes.tabAlert"),
        count: athletesList.filter((a) => Boolean(a.medicalNotes)).length,
        tone: "danger",
      },
      {
        key: "pending",
        label: t("academyAthletes.tabPending"),
        count: athletesList.filter((a) => !a.medicalClearanceSigned).length,
        tone: "warning",
      },
    ];
  }, [athletesList, t]);

  const columns: CrudColumn<AcademyAthlete>[] = useMemo(
    () => [
      {
        key: "firstNameEn",
        label: t("academyAthletes.colAthlete"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => {
          const nameEn = `${item.firstNameEn} ${item.lastNameEn}`.trim();
          const nameAr = `${item.firstNameAr} ${item.lastNameAr}`.trim();
          return (
            <CellIdentity
              primary={<bdi>{preferredName(nameEn, nameAr, language)}</bdi>}
              secondary={<span className="font-mono">{item.membershipNumber}</span>}
            />
          );
        },
      },
      {
        key: "isMinor",
        label: t("academyAthletes.colAgeGroup"),
        sortable: true,
        priority: "secondary",
        render: (_, item) => (
          <CellStatusDot
            label={item.isMinor ? t("academyAthletes.minorBadge") : t("academyAthletes.adultBadge")}
            tone={item.isMinor ? "info" : "neutral"}
          />
        ),
      },
      {
        key: "participations",
        label: t("academyAthletes.colSports"),
        priority: "secondary",
        render: (_, item) => {
          const unique = uniqueParticipations(item);
          return unique.length ? (
            <div className="flex flex-wrap gap-1">
              {unique.map((p) => (
                <Badge key={p.id} variant="outline">
                  {preferredName(p.sportNameEn, p.sportNameAr, language)}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-xs text-nx-ink-3">{t("academyAthletes.noActiveSports")}</span>
          );
        },
      },
      {
        key: "guardianConsentSigned",
        label: t("academyAthletes.colConsent"),
        sortable: true,
        priority: "detail",
        hideOnMobile: true,
        render: (_, item) => (
          <CellStatusDot
            label={
              item.medicalClearanceSigned
                ? t("academyAthletes.statusCleared")
                : t("academyAthletes.tabPending")
            }
            tone={item.medicalClearanceSigned ? "success" : "warning"}
          />
        ),
      },
      {
        key: "status",
        label: t("academyAthletes.colStatus"),
        sortable: true,
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={item.status}
            tone={item.status === "Active" ? "success" : "neutral"}
          />
        ),
      },
    ],
    [language, t],
  );

  const crudViewModel = useMemo(
    () => ({
      items: filteredAthletes,
      loading: vm.loading,
      error: vm.error,
      selectedItems,
      setSelectedItems,
      sortBy: vm.sortBy,
      sortDirection: vm.sortDirection,
      handleSortChange: vm.handleSortChange,
      refreshItems: async () => {
        await vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery);
      },
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => setShowIntakeWizard(true),
      isEditModalOpen: false,
      closeEditModal: () => undefined,
    }),
    [filteredAthletes, selectedItems, vm],
  );

  const crudConfig: CrudConfig<AcademyAthlete> = useMemo(
    () => ({
      tableId: "academy.athletes",
      defaultSummaryCollapsed: true,
      titleKey: "academyAthletes.title",
      subtitleKey: "academyAthletes.subtitle",
      resource: "academy.athlete",
      viewModes: ["CardGrid", "Table"],
      defaultView: "CardGrid",
      viewSwitchPosition: "toolbar",
      integratedToolbar: true,
      kpiStyle: "compact",
      kpiCollapsible: true,
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      kpiCards,
      statusTabs,
      activeStatusTab: selectedStatus,
      onStatusTabChange: setSelectedStatus,
      hidePageHeader: true,
      hideActionButtons: true,
      hideAddButton: true,
      columns,
      getRowHref: (athlete) => `/academy/athletes?selected=${encodeURIComponent(athlete.id)}`,
      onRowClick: (athlete) => {
        openDetail(athlete.id);
        void vm.selectAthlete(athlete.id);
      },
      permissions: {
        canView: vm.canView,
        canCreate: vm.canCreate,
        canUpdate: vm.canUpdate,
        canDelete: false,
      },
      searchConfig: { enabled: true },
      getActions: (): CrudAction<AcademyAthlete>[] => [
        {
          label: t("academyAthletes.viewDetails"),
          icon: <Eye className="h-4 w-4" aria-hidden="true" />,
          onClick: async (item) => {
            openDetail(item.id);
            await vm.selectAthlete(item.id);
          },
        },
        {
          label: t("academyAthletes.addSport"),
          icon: <Plus className="h-4 w-4" aria-hidden="true" />,
          show: () => vm.canUpdate,
          onClick: async (item) => {
            setAddSportTargetAthlete(item);
            setNewSportId("");
            setShowAddSportModal(true);
          },
        },
      ],
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={vm.selectedSportId || ALL_SPORTS}
            onValueChange={(val) => vm.setSelectedSportId(val === ALL_SPORTS ? "" : val)}
          >
            <SelectTrigger className="w-44" aria-label={t("academyAthletes.filterBySport")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SPORTS}>{t("academyAthletes.allSports")}</SelectItem>
              {vm.sports.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {preferredName(s.nameEn, s.nameAr, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DataExchangeToolbarActions
            entityKey="academy.athlete"
            activeSearch={vm.searchQuery}
            onImportComplete={() =>
              void vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery)
            }
          />
        </div>
      ),
      renderCardGridItem: (item) => {
        const nameEn = `${item.firstNameEn} ${item.lastNameEn}`.trim();
        const nameAr = `${item.firstNameAr} ${item.lastNameAr}`.trim();
        const unique = uniqueParticipations(item);
        return (
          <Card className="border-nx-line bg-nx-raised hover:border-nx-line-hi transition-colors">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-nx-ink truncate">
                    <bdi>{preferredName(nameEn, nameAr, language)}</bdi>
                  </h3>
                  <p className="text-xs font-mono text-nx-ink-3">{item.membershipNumber}</p>
                </div>
                <Badge variant={item.isMinor ? "info" : "secondary"}>
                  {item.isMinor ? t("academyAthletes.minorBadge") : t("academyAthletes.adultBadge")}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {unique.length ? (
                  unique.map((p) => (
                    <Badge key={p.id} variant="outline">
                      {preferredName(p.sportNameEn, p.sportNameAr, language)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-nx-ink-3">
                    {t("academyAthletes.noActiveSports")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-nx-line text-xs">
                <span className="text-nx-ink-2 whitespace-nowrap">
                  {t("academyAthletes.dobLabel")}: <span dir="ltr">{item.dateOfBirth}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {vm.canUpdate && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setAddSportTargetAthlete(item);
                        setNewSportId("");
                        setShowAddSportModal(true);
                      }}
                    >
                      {t("academyAthletes.addSport")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      openDetail(item.id);
                      void vm.selectAthlete(item.id);
                    }}
                  >
                    {t("academyAthletes.viewDetails")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      },
    }),
    [columns, kpiCards, language, openDetail, selectedStatus, statusTabs, t, vm],
  );

  const resetForm = () => {
    setWizardStep(1);
    setIsAdult(false);
    setSelectedGuardianPartyId(null);
    setFirstNameEn("");
    setLastNameEn("");
    setFirstNameAr("");
    setLastNameAr("");
    setDateOfBirth("");
    setGender("Male");
    setNationalId("");
    setPhoneNumber("");
    setGuardianName("");
    setGuardianPhone("");
    setGuardianRelationship("Father");
    setEmergencyContactName("");
    setEmergencyContactPhone("");
    setMedicalClearanceSigned(false);
    setMedicalNotes("");
    setGuardianConsentSigned(false);
    setInitialSportId("");
    setSkillLevel("Beginner");
    setGuardianSearchQuery("");
  };

  const handleIntakeSubmit = async () => {
    if (!isAgeConsistent) return;
    let created: AcademyAthlete | null = null;
    if (isAdult) {
      created = await vm.registerAdult({
        firstNameEn: firstNameEn.trim(),
        lastNameEn: lastNameEn.trim(),
        firstNameAr: firstNameAr.trim(),
        lastNameAr: lastNameAr.trim(),
        dateOfBirth,
        gender,
        nationalId: nationalId.trim() || null,
        phoneNumber: phoneNumber.trim(),
        emergencyContactName: emergencyContactName.trim() || null,
        emergencyContactPhone: emergencyContactPhone.trim() || null,
        medicalClearanceSigned,
        medicalNotes: medicalNotes.trim() || null,
        initialSportId: initialSportId || null,
        initialSkillLevel: skillLevel,
      });
    } else if (selectedGuardianPartyId) {
      created = await vm.linkSibling({
        guardianPartyId: selectedGuardianPartyId,
        firstNameEn: firstNameEn.trim(),
        lastNameEn: lastNameEn.trim(),
        firstNameAr: firstNameAr.trim(),
        lastNameAr: lastNameAr.trim(),
        dateOfBirth,
        gender,
        nationalId: nationalId.trim() || null,
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        guardianRelationship,
        emergencyContactName: emergencyContactName.trim() || null,
        emergencyContactPhone: emergencyContactPhone.trim() || null,
        medicalClearanceSigned,
        medicalNotes: medicalNotes.trim() || null,
        guardianConsentSigned,
        initialSportId: initialSportId || null,
        initialSkillLevel: skillLevel,
      });
    } else {
      created = await vm.registerChild({
        firstNameEn: firstNameEn.trim(),
        lastNameEn: lastNameEn.trim(),
        firstNameAr: firstNameAr.trim(),
        lastNameAr: lastNameAr.trim(),
        dateOfBirth,
        gender,
        nationalId: nationalId.trim() || null,
        guardianName: guardianName.trim(),
        guardianPhone: guardianPhone.trim(),
        guardianRelationship,
        emergencyContactName: emergencyContactName.trim() || null,
        emergencyContactPhone: emergencyContactPhone.trim() || null,
        medicalClearanceSigned,
        medicalNotes: medicalNotes.trim() || null,
        guardianConsentSigned,
        initialSportId: initialSportId || null,
        initialSkillLevel: skillLevel,
      });
    }
    setShowIntakeWizard(false);
    resetForm();
    if (created) setRegisteredAthletePass(created);
  };

  if (!vm.canView) {
    return (
      <AcademyWorkspaceGate>
        <div dir={direction} className="p-6">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <AlertTitle>{t("academyAthletes.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyAthletes.unauthorizedDesc")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  const hasActiveFilters =
    selectedStatus !== ALL_STATUS || Boolean(vm.selectedSportId) || Boolean(vm.searchQuery.trim());

  const handleResetFilters = () => {
    setSelectedStatus(ALL_STATUS);
    vm.setSelectedSportId("");
    vm.setSearchQuery("");
  };

  const emptyStateNode =
    athletesList.length > 0 && hasActiveFilters ? (
      <EmptyState
        bare
        variant="filtered"
        icon={Users}
        title={t("academyAthletes.noFilteredAthletes")}
        action={
          <Button variant="outline" size="sm" onClick={handleResetFilters} className="text-xs">
            {t("academyAthletes.resetFilters")}
          </Button>
        }
      />
    ) : (
      <EmptyState
        bare
        icon={Users}
        title={t("academyAthletes.noAthletes")}
        description={t("academyAthletes.noAthletesDesc")}
        action={
          vm.canCreate ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowIntakeWizard(true)}
              className="gap-1.5"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{t("academyAthletes.intakeAthlete")}</span>
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <AcademyWorkspaceGate>
      <div dir={direction} className="space-y-4 p-4 md:p-6">
        <PageHeader
          compact
          icon={Users}
          title={t("academyAthletes.title")}
          description={t("academyAthletes.subtitle")}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery)}
                className="h-8 gap-1.5 text-xs"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>{t("academyAthletes.refresh")}</span>
              </Button>
              {vm.canCreate && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowIntakeWizard(true)}
                  className="h-8 gap-1.5 text-xs font-semibold"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  <span>{t("academyAthletes.intakeAthlete")}</span>
                </Button>
              )}
            </div>
          }
        />

        <GenericCrudView<AcademyAthlete>
          config={crudConfig}
          viewModel={crudViewModel}
          emptyState={emptyStateNode}
          search={{
            value: vm.searchQuery,
            onChange: vm.setSearchQuery,
            placeholder: t("academyAthletes.searchPlaceholder"),
          }}
        />

        {/* Athlete Detail Sheet */}
        <DetailSheet
          open={Boolean(inspectedAthlete)}
          onOpenChange={(open) => {
            if (!open) {
              closeDetail();
              vm.clearSelectedAthlete();
            }
          }}
          title={
            inspectedAthlete
              ? preferredName(
                  `${inspectedAthlete.firstNameEn} ${inspectedAthlete.lastNameEn}`.trim(),
                  `${inspectedAthlete.firstNameAr} ${inspectedAthlete.lastNameAr}`.trim(),
                  language,
                )
              : t("academyAthletes.viewDetails")
          }
          side="end"
          width="lg"
        >
          <DetailSheetHeader>
            <h2 className="text-base font-bold text-nx-ink">
              {inspectedAthlete
                ? preferredName(
                    `${inspectedAthlete.firstNameEn} ${inspectedAthlete.lastNameEn}`.trim(),
                    `${inspectedAthlete.firstNameAr} ${inspectedAthlete.lastNameAr}`.trim(),
                    language,
                  )
                : ""}
            </h2>
          </DetailSheetHeader>
          <DetailSheetBody className="p-5 space-y-5">
            {inspectedAthlete && (
              <>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                    <dt className="text-nx-ink-3">{t("academyAthletes.dateOfBirth")}</dt>
                    <dd className="font-semibold text-nx-ink mt-0.5">
                      {inspectedAthlete.dateOfBirth}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                    <dt className="text-nx-ink-3">{t("academyAthletes.gender")}</dt>
                    <dd className="font-semibold text-nx-ink mt-0.5">{inspectedAthlete.gender}</dd>
                  </div>
                  <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                    <dt className="text-nx-ink-3">{t("academyAthletes.guardian")}</dt>
                    <dd className="font-semibold text-nx-ink mt-0.5">
                      {vm.canViewSafeguarding && !isRestricted("guardianName")
                        ? inspectedAthlete.guardianName || "—"
                        : t("academyAthletes.safeguardingRestricted")}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                    <dt className="text-nx-ink-3">{t("academyAthletes.nationalId")}</dt>
                    <dd className="font-mono text-nx-ink mt-0.5">
                      {vm.canViewSafeguarding && !isRestricted("nationalId")
                        ? inspectedAthlete.nationalId || "—"
                        : t("academyAthletes.safeguardingRestricted")}
                    </dd>
                  </div>
                </dl>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-nx-ink-2">
                    {t("academyAthletes.digitalPassHeading")}
                  </h3>
                  <AthleteCard
                    athlete={inspectedAthlete}
                    qrData={selectedQr}
                    onRotateQr={vm.canUpdate ? vm.rotateAthleteQr : undefined}
                    showActions
                  />
                </div>
              </>
            )}
          </DetailSheetBody>
          <DetailSheetFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                closeDetail();
                vm.clearSelectedAthlete();
              }}
            >
              {t("academyAthletes.cancel")}
            </Button>
          </DetailSheetFooter>
        </DetailSheet>

        {/* 4-Step Intake Wizard Dialog */}
        <Dialog
          open={showIntakeWizard}
          onOpenChange={(open) => {
            if (!open) {
              setShowIntakeWizard(false);
              resetForm();
            }
          }}
        >
          <DialogContent
            dir={direction}
            className="max-w-2xl max-h-[90vh] overflow-y-auto bg-nx-surface border-nx-line"
          >
            <DialogHeader>
              <DialogTitle>{t("academyAthletes.wizardTitle")}</DialogTitle>
              <DialogDescription>{t("academyAthletes.wizardSubtitle")}</DialogDescription>
            </DialogHeader>

            {wizardStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAdult(false)}
                    className={`h-auto flex-col items-start p-4 rounded-xl border text-start transition-colors ${
                      !isAdult
                        ? "border-nx-accent bg-nx-accent-wash"
                        : "border-nx-line bg-nx-raised"
                    }`}
                  >
                    <Users className="h-5 w-5 text-nx-accent mb-2" aria-hidden="true" />
                    <p className="font-bold text-sm text-nx-ink">
                      {t("academyAthletes.minorPlayer")}
                    </p>
                    <p className="text-xs text-nx-ink-2 mt-1 whitespace-normal">
                      {t("academyAthletes.minorCategoryDesc")}
                    </p>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsAdult(true);
                      setSelectedGuardianPartyId(null);
                    }}
                    className={`h-auto flex-col items-start p-4 rounded-xl border text-start transition-colors ${
                      isAdult ? "border-nx-accent bg-nx-accent-wash" : "border-nx-line bg-nx-raised"
                    }`}
                  >
                    <UserCheck className="h-5 w-5 text-nx-accent mb-2" aria-hidden="true" />
                    <p className="font-bold text-sm text-nx-ink">
                      {t("academyAthletes.adultPlayer")}
                    </p>
                    <p className="text-xs text-nx-ink-2 mt-1 whitespace-normal">
                      {t("academyAthletes.adultCategoryDesc")}
                    </p>
                  </Button>
                </div>

                {!isAdult && (
                  <div className="space-y-2 rounded-xl border border-nx-line bg-nx-raised p-4">
                    <Label htmlFor="guardian-search-input">
                      {t("academyAthletes.guardianLookup")}
                    </Label>
                    <div className="flex gap-2">
                      <Input
                        id="guardian-search-input"
                        value={guardianSearchQuery}
                        onChange={(e) => setGuardianSearchQuery(e.target.value)}
                        placeholder={t("academyAthletes.guardianLookupPlaceholder")}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void vm.searchGuardians(guardianSearchQuery)}
                      >
                        {t("academyAthletes.search")}
                      </Button>
                    </div>
                    {vm.guardians.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        {vm.guardians.map((g) => (
                          <Button
                            key={g.guardianPartyId}
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setSelectedGuardianPartyId(g.guardianPartyId);
                              setGuardianName(g.guardianName);
                              setGuardianPhone(g.guardianPhone);
                              setGuardianRelationship(g.guardianRelationship);
                            }}
                            className={`w-full h-auto flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                              selectedGuardianPartyId === g.guardianPartyId
                                ? "border-nx-accent bg-nx-accent-wash"
                                : "border-nx-line bg-nx-surface"
                            }`}
                          >
                            <span className="font-semibold text-nx-ink">{g.guardianName}</span>
                            <span className="text-nx-ink-2">{g.guardianPhone}</span>
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {wizardStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-fn-en">{t("academyAthletes.firstNameEn")}</Label>
                    <Input
                      id="intake-fn-en"
                      value={firstNameEn}
                      onChange={(e) => setFirstNameEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-ln-en">{t("academyAthletes.lastNameEn")}</Label>
                    <Input
                      id="intake-ln-en"
                      value={lastNameEn}
                      onChange={(e) => setLastNameEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-fn-ar">{t("academyAthletes.firstNameAr")}</Label>
                    <Input
                      id="intake-fn-ar"
                      value={firstNameAr}
                      onChange={(e) => setFirstNameAr(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-ln-ar">{t("academyAthletes.lastNameAr")}</Label>
                    <Input
                      id="intake-ln-ar"
                      value={lastNameAr}
                      onChange={(e) => setLastNameAr(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-dob">{t("academyAthletes.dateOfBirth")}</Label>
                    <Input
                      id="intake-dob"
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-gender">{t("academyAthletes.gender")}</Label>
                    <Select value={gender} onValueChange={setGender}>
                      <SelectTrigger id="intake-gender">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">{t("academyAthletes.genderMale")}</SelectItem>
                        <SelectItem value="Female">{t("academyAthletes.genderFemale")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-nid">{t("academyAthletes.nationalId")}</Label>
                    <Input
                      id="intake-nid"
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                    />
                  </div>
                </div>

                {!isAgeConsistent && (
                  <Alert variant="destructive">
                    <AlertDescription>{t("academyAthletes.ageInconsistentError")}</AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {wizardStep === 3 && (
              <div className="space-y-4">
                {isAdult ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-phone">{t("academyAthletes.phoneNumber")}</Label>
                    <Input
                      id="intake-phone"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      required
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="intake-guardian-name">
                        {t("academyAthletes.guardianName")}
                      </Label>
                      <Input
                        id="intake-guardian-name"
                        value={guardianName}
                        onChange={(e) => setGuardianName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="intake-guardian-phone">
                        {t("academyAthletes.guardianPhone")}
                      </Label>
                      <Input
                        id="intake-guardian-phone"
                        type="tel"
                        value={guardianPhone}
                        onChange={(e) => setGuardianPhone(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="intake-guardian-rel">
                        {t("academyAthletes.relationship")}
                      </Label>
                      <Select value={guardianRelationship} onValueChange={setGuardianRelationship}>
                        <SelectTrigger id="intake-guardian-rel">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Father">{t("academyAthletes.relFather")}</SelectItem>
                          <SelectItem value="Mother">{t("academyAthletes.relMother")}</SelectItem>
                          <SelectItem value="LegalGuardian">
                            {t("academyAthletes.relLegalGuardian")}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-em-name">{t("academyAthletes.emergencyContact")}</Label>
                    <Input
                      id="intake-em-name"
                      value={emergencyContactName}
                      onChange={(e) => setEmergencyContactName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-em-phone">{t("academyAthletes.phoneNumber")}</Label>
                    <Input
                      id="intake-em-phone"
                      type="tel"
                      value={emergencyContactPhone}
                      onChange={(e) => setEmergencyContactPhone(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {wizardStep === 4 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-sport">{t("academyAthletes.initialSportLabel")}</Label>
                    <Select value={initialSportId} onValueChange={setInitialSportId}>
                      <SelectTrigger id="intake-sport">
                        <SelectValue placeholder={t("academyAthletes.selectSportPlaceholder")} />
                      </SelectTrigger>
                      <SelectContent>
                        {vm.sports.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {preferredName(s.nameEn, s.nameAr, language)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="intake-skill">{t("academyAthletes.skillLevelLabel")}</Label>
                    <Select value={skillLevel} onValueChange={setSkillLevel}>
                      <SelectTrigger id="intake-skill">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Beginner">
                          {t("academyAthletes.levelBeginner")}
                        </SelectItem>
                        <SelectItem value="Intermediate">
                          {t("academyAthletes.levelIntermediate")}
                        </SelectItem>
                        <SelectItem value="Advanced">
                          {t("academyAthletes.levelAdvanced")}
                        </SelectItem>
                        <SelectItem value="Elite">{t("academyAthletes.levelElite")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="intake-medical-clearance"
                    checked={medicalClearanceSigned}
                    onCheckedChange={(c) => setMedicalClearanceSigned(c === true)}
                  />
                  <Label htmlFor="intake-medical-clearance">
                    {t("academyAthletes.medicalClearanceLabel")}
                  </Label>
                </div>

                {!isAdult && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="intake-guardian-consent"
                      checked={guardianConsentSigned}
                      onCheckedChange={(c) => setGuardianConsentSigned(c === true)}
                    />
                    <Label htmlFor="intake-guardian-consent">
                      {t("academyAthletes.guardianConsentLabel")}
                    </Label>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="intake-med-notes">{t("academyAthletes.medicalNotesLabel")}</Label>
                  <Textarea
                    id="intake-med-notes"
                    value={medicalNotes}
                    onChange={(e) => setMedicalNotes(e.target.value)}
                    rows={2}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              {wizardStep > 1 ? (
                <Button type="button" variant="outline" onClick={() => setWizardStep((s) => s - 1)}>
                  {t("academyAthletes.back")}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowIntakeWizard(false);
                    resetForm();
                  }}
                >
                  {t("academyAthletes.cancel")}
                </Button>
              )}

              {wizardStep < 4 ? (
                <Button
                  type="button"
                  disabled={
                    wizardStep === 2 &&
                    (!firstNameEn.trim() || !lastNameEn.trim() || !dateOfBirth || !isAgeConsistent)
                  }
                  onClick={() => setWizardStep((s) => s + 1)}
                >
                  {t("academyAthletes.next")}
                </Button>
              ) : (
                <Button
                  type="button"
                  loading={vm.loading}
                  onClick={() => void handleIntakeSubmit()}
                >
                  {t("academyAthletes.saveAthlete")}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Registration Success Pass Dialog */}
        <Dialog
          open={Boolean(registeredAthletePass)}
          onOpenChange={(open) => {
            if (!open) setRegisteredAthletePass(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-xl bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyAthletes.registrationSuccessTitle")}</DialogTitle>
              <DialogDescription>{t("academyAthletes.registrationSuccessDesc")}</DialogDescription>
            </DialogHeader>
            {registeredAthletePass && (
              <AthleteCard
                athlete={registeredAthletePass}
                onRotateQr={vm.canUpdate ? vm.rotateAthleteQr : undefined}
                showActions
              />
            )}
            <DialogFooter>
              <Button type="button" onClick={() => setRegisteredAthletePass(null)}>
                {t("academyAthletes.done")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Sport Participation Dialog */}
        <Dialog
          open={showAddSportModal && Boolean(addSportTargetAthlete)}
          onOpenChange={(open) => {
            if (!open) setShowAddSportModal(false);
          }}
        >
          <DialogContent dir={direction} className="max-w-sm bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyAthletes.addSportTitle")}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="add-sport-select">{t("academyAthletes.initialSportLabel")}</Label>
                <Select value={newSportId} onValueChange={setNewSportId}>
                  <SelectTrigger id="add-sport-select">
                    <SelectValue placeholder={t("academyAthletes.selectSportPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {vm.sports.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {preferredName(s.nameEn, s.nameAr, language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="add-sport-level">{t("academyAthletes.skillLevelLabel")}</Label>
                <Select value={newSportLevel} onValueChange={setNewSportLevel}>
                  <SelectTrigger id="add-sport-level">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Beginner">{t("academyAthletes.levelBeginner")}</SelectItem>
                    <SelectItem value="Intermediate">
                      {t("academyAthletes.levelIntermediate")}
                    </SelectItem>
                    <SelectItem value="Advanced">{t("academyAthletes.levelAdvanced")}</SelectItem>
                    <SelectItem value="Elite">{t("academyAthletes.levelElite")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAddSportModal(false)}>
                {t("academyAthletes.cancel")}
              </Button>
              <Button
                type="button"
                disabled={!newSportId || vm.loading}
                loading={vm.loading}
                onClick={async () => {
                  if (!addSportTargetAthlete || !newSportId) return;
                  await vm.addSportParticipation(addSportTargetAthlete.id, {
                    sportId: newSportId,
                    skillLevel: newSportLevel,
                  });
                  setShowAddSportModal(false);
                  setAddSportTargetAthlete(null);
                  setNewSportId("");
                }}
              >
                {t("academyAthletes.addBtn")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AcademyWorkspaceGate>
  );
}
