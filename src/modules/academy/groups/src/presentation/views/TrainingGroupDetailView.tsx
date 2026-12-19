"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import {
  ArrowLeft,
  ArrowLeftRight,
  Award,
  Calendar,
  Pencil,
  Phone,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { resolveIntlLocale } from "@core/common/utils";
import {
  CellDate,
  CellIdentity,
  CellStatusDot,
  GenericSelect,
  TanStackCrudTable,
  type CrudAction,
  type CrudColumn,
  type GenericSelectOption,
} from "@core/crud";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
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
import { LoadingRegion } from "@core/ui/loading-region";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Textarea } from "@core/ui/textarea";
import {
  AcademyWorkspaceGate,
  checkGroupAgeEligibility,
  evaluateGroupCapacity,
  preferredName,
} from "@modules/academy/shared";
import type { GroupCoachRole, GroupRosterItem } from "../../domain/entities/TrainingGroup";
import { EditTrainingGroupModal } from "../components/EditTrainingGroupModal";
import { useTrainingGroupDetailViewModel } from "../viewmodels/useTrainingGroupDetailViewModel";

interface TrainingGroupDetailViewProps {
  groupId: string;
}

interface GroupRosterTableRow extends GroupRosterItem {
  id: string;
}

export function TrainingGroupDetailView({ groupId }: TrainingGroupDetailViewProps) {
  const router = useRouter();
  const { t, language, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyGroups");
  const confirmAction = useConfirmedAction();

  const {
    canView,
    canManage,
    canTransfer,
    canOverrideAge,
    group,
    roster,
    coaches,
    availableEnrollments,
    otherGroups,
    availableCoaches,
    loading,
    loadingSelectors,
    error,
    loadGroupDetails,
    loadEligibleEnrollments,
    loadTransferTargets,
    loadAvailableCoaches,
    updateGroup,
    assignAthlete,
    removeAthlete,
    transferAthlete,
    assignCoach,
    removeCoach,
  } = useTrainingGroupDetailViewModel();

  const [activeTab, setActiveTab] = useState<"roster" | "coaches">("roster");
  const [showEditModal, setShowEditModal] = useState(false);

  const [showAssignAthleteModal, setShowAssignAthleteModal] = useState(false);
  const [enrollmentIdInput, setEnrollmentIdInput] = useState("");
  const [assignStartDate, setAssignStartDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [assignAgeOverrideJustification, setAssignAgeOverrideJustification] = useState("");

  const [transferTargetItem, setTransferTargetItem] = useState<GroupRosterItem | null>(null);
  const [targetGroupIdInput, setTargetGroupIdInput] = useState("");
  const [transferReasonInput, setTransferReasonInput] = useState("");
  const [transferEffectiveDate, setTransferEffectiveDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [transferAgeOverrideJustification, setTransferAgeOverrideJustification] = useState("");

  const [removeTargetItem, setRemoveTargetItem] = useState<GroupRosterItem | null>(null);
  const [removeReasonInput, setRemoveReasonInput] = useState("");

  const [showAssignCoachModal, setShowAssignCoachModal] = useState(false);
  const [staffMemberIdInput, setStaffMemberIdInput] = useState("");
  const [coachRoleInput, setCoachRoleInput] = useState<GroupCoachRole>("HeadCoach");
  const [coachAssignedDate, setCoachAssignedDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );

  useEffect(() => {
    void loadGroupDetails(groupId);
  }, [loadGroupDetails, groupId]);

  const groupOfferingId = group?.offeringId ?? null;
  const groupSportId = group?.sportId ?? undefined;
  const groupBranchId = group?.branchId ?? undefined;

  useEffect(() => {
    if (showAssignAthleteModal && groupOfferingId) {
      void loadEligibleEnrollments(groupOfferingId);
    }
  }, [showAssignAthleteModal, groupOfferingId, loadEligibleEnrollments]);

  useEffect(() => {
    if (transferTargetItem && groupOfferingId) {
      void loadTransferTargets(groupOfferingId, groupId);
    }
  }, [transferTargetItem, groupOfferingId, groupId, loadTransferTargets]);

  useEffect(() => {
    if (showAssignCoachModal) {
      void loadAvailableCoaches(groupSportId, groupBranchId);
    }
  }, [showAssignCoachModal, groupSportId, groupBranchId, loadAvailableCoaches]);

  const selectedEnrollment = availableEnrollments.find((e) => e.id === enrollmentIdInput);
  const assignAgeCheck = checkGroupAgeEligibility(
    selectedEnrollment?.athleteDateOfBirth,
    group?.minAge,
    group?.maxAge,
    group?.seasonReferenceYear,
  );

  const selectedTargetGroup = otherGroups.find((g) => g.id === targetGroupIdInput);
  const transferAgeCheck = checkGroupAgeEligibility(
    transferTargetItem?.dateOfBirth,
    selectedTargetGroup?.minAge,
    selectedTargetGroup?.maxAge,
    selectedTargetGroup?.seasonReferenceYear,
  );

  const enrollmentOptions: GenericSelectOption[] = useMemo(
    () =>
      availableEnrollments.map((e) => {
        const ageCheck = checkGroupAgeEligibility(
          e.athleteDateOfBirth,
          group?.minAge,
          group?.maxAge,
          group?.seasonReferenceYear,
        );
        const disabled = ageCheck.isOverAge || (ageCheck.isUnderAge && !canOverrideAge);
        const ageTag = ageCheck.isOverAge
          ? ` · ${t("academyGroups.overAgeProhibited")}`
          : ageCheck.isUnderAge
            ? ` · ${t("academyGroups.underAgeOverride")}`
            : "";
        return {
          value: e.id,
          label: preferredName(e.athleteNameEn, e.athleteNameAr, language) || e.athleteId,
          disabled,
          description: `${e.status} · ${e.billingStatus}${ageTag}`,
        };
      }),
    [
      availableEnrollments,
      canOverrideAge,
      group?.maxAge,
      group?.minAge,
      group?.seasonReferenceYear,
      language,
      t,
    ],
  );

  const groupOptions: GenericSelectOption[] = useMemo(
    () =>
      otherGroups.map((g) => {
        const ageCheck = checkGroupAgeEligibility(
          transferTargetItem?.dateOfBirth,
          g.minAge,
          g.maxAge,
          g.seasonReferenceYear,
        );
        const disabled = ageCheck.isOverAge || (ageCheck.isUnderAge && !canOverrideAge);
        const ageTag = ageCheck.isOverAge
          ? ` · ${t("academyGroups.overAgeProhibited")}`
          : ageCheck.isUnderAge
            ? ` · ${t("academyGroups.underAgeOverride")}`
            : "";
        return {
          value: g.id,
          label: preferredName(g.nameEn, g.nameAr, language),
          disabled,
          description: `${t("academyGroups.capacity")}: ${g.activeMemberCount}/${g.maxCapacity}${ageTag}`,
        };
      }),
    [canOverrideAge, language, otherGroups, t, transferTargetItem?.dateOfBirth],
  );

  const coachOptions: GenericSelectOption[] = useMemo(
    () =>
      availableCoaches.map((c) => ({
        value: c.staffMemberId,
        label: c.fullName,
        description: `${preferredName(c.sportNameEn, c.sportNameAr, language)} · ${c.qualificationLevel}`,
      })),
    [availableCoaches, language],
  );

  const rosterRows: GroupRosterTableRow[] = useMemo(
    () => roster.map((r) => ({ ...r, id: r.membershipId })),
    [roster],
  );

  const rosterColumns: CrudColumn<GroupRosterTableRow>[] = useMemo(
    () => [
      {
        key: "athleteNameEn",
        label: t("academyGroups.athleteName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => (
          <CellIdentity
            primary={
              <bdi>{preferredName(item.athleteNameEn, item.athleteNameAr, language) || "—"}</bdi>
            }
          />
        ),
      },
      {
        key: "dateOfBirth",
        label: t("academyGroups.dobGender"),
        priority: "detail",
        hideOnMobile: true,
        render: (_, item) => (
          <span className="text-xs text-nx-ink-2">
            {item.dateOfBirth || "—"} {item.gender ? `· ${item.gender}` : ""}
          </span>
        ),
      },
      {
        key: "enrollmentStatus",
        label: t("academyGroups.enrollmentStatus"),
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={item.enrollmentStatus}
            tone={item.enrollmentStatus === "Active" ? "success" : "neutral"}
          />
        ),
      },
      {
        key: "startDate",
        label: t("academyGroups.joinedDate"),
        priority: "secondary",
        render: (_, item) => (
          <CellDate
            value={item.startDate}
            format="medium"
            locale={resolveIntlLocale(language)}
            muted
          />
        ),
      },
      {
        key: "emergencyPhone",
        label: t("academyGroups.emergencyContact"),
        priority: "secondary",
        render: (_, item) => (
          <div className="text-xs space-y-0.5">
            {(item.guardianNameEn || item.emergencyContactName) && (
              <p className="font-medium text-nx-ink">
                <bdi>{item.guardianNameEn || item.emergencyContactName}</bdi>
              </p>
            )}
            {(item.emergencyContactPhone || item.emergencyPhone) && (
              <p className="flex items-center gap-1 text-nx-ink-2">
                <Phone className="h-3 w-3" aria-hidden="true" />
                <span>{item.emergencyContactPhone || item.emergencyPhone}</span>
              </p>
            )}
          </div>
        ),
      },
    ],
    [language, t],
  );

  const rosterActions: CrudAction<GroupRosterTableRow>[] = useMemo(() => {
    const list: CrudAction<GroupRosterTableRow>[] = [];
    if (canManage && canTransfer) {
      list.push({
        label: t("academyGroups.transferAthlete"),
        icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: async (row) => setTransferTargetItem(row),
      });
    }
    if (canManage) {
      list.push({
        label: t("academyGroups.removeAthlete"),
        icon: <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />,
        variant: "destructive",
        onClick: async (row) => setRemoveTargetItem(row),
      });
    }
    return list;
  }, [canManage, canTransfer, t]);

  const handleAssignAthleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollmentIdInput) return;
    if (assignAgeCheck.isOverAge) return;
    if (assignAgeCheck.isUnderAge && (!canOverrideAge || !assignAgeOverrideJustification.trim()))
      return;

    await assignAthlete(groupId, {
      enrollmentId: enrollmentIdInput.trim(),
      startDate: assignStartDate,
      ageOverrideJustification: assignAgeCheck.isUnderAge
        ? assignAgeOverrideJustification.trim()
        : null,
    });
    setShowAssignAthleteModal(false);
    setEnrollmentIdInput("");
    setAssignAgeOverrideJustification("");
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTargetItem || !targetGroupIdInput || !transferReasonInput.trim()) return;
    if (transferAgeCheck.isOverAge) return;
    if (
      transferAgeCheck.isUnderAge &&
      (!canOverrideAge || !transferAgeOverrideJustification.trim())
    )
      return;

    await transferAthlete(groupId, transferTargetItem.membershipId, {
      targetGroupId: targetGroupIdInput.trim(),
      reason: transferReasonInput.trim(),
      effectiveDate: transferEffectiveDate,
      ageOverrideJustification: transferAgeCheck.isUnderAge
        ? transferAgeOverrideJustification.trim()
        : null,
    });
    setTransferTargetItem(null);
    setTargetGroupIdInput("");
    setTransferReasonInput("");
    setTransferAgeOverrideJustification("");
  };

  const handleRemoveAthleteConfirm = () => {
    if (!removeTargetItem) return;
    const membershipId = removeTargetItem.membershipId;
    const reason = removeReasonInput.trim() || undefined;
    confirmAction.requestConfirmation(
      async () => {
        await removeAthlete(groupId, membershipId, reason);
        setRemoveTargetItem(null);
        setRemoveReasonInput("");
      },
      {
        title: t("academyGroups.removeAthleteConfirmTitle"),
        description: t("academyGroups.removeAthleteConfirmDesc"),
        variant: "destructive",
        confirmButtonText: t("academyGroups.confirm"),
      },
    );
  };

  const handleAssignCoachSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffMemberIdInput) return;
    await assignCoach(groupId, {
      staffMemberId: staffMemberIdInput.trim(),
      role: coachRoleInput,
      assignedDate: coachAssignedDate,
    });
    setShowAssignCoachModal(false);
    setStaffMemberIdInput("");
  };

  const handleRemoveCoach = (coachId: string) => {
    confirmAction.requestConfirmation(
      async () => {
        await removeCoach(groupId, coachId);
      },
      {
        title: t("academyGroups.removeCoachConfirmTitle"),
        description: t("academyGroups.removeCoachConfirmDesc"),
        variant: "destructive",
        confirmButtonText: t("academyGroups.confirm"),
      },
    );
  };

  const handleBack = () => router.push("/academy/groups");

  if (!canView) {
    return (
      <AcademyWorkspaceGate>
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle>{t("academyGroups.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyGroups.unauthorizedDesc")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  if (loading && !group) {
    return (
      <AcademyWorkspaceGate>
        <LoadingRegion loading={true} className="p-4 sm:p-6">
          <DetailPageSkeleton />
        </LoadingRegion>
      </AcademyWorkspaceGate>
    );
  }

  if (!group) {
    return (
      <AcademyWorkspaceGate>
        <div className="mx-auto max-w-xl p-6 text-center space-y-4" dir={direction}>
          <p className="text-nx-ink-2">{t("academyGroups.groupNotFound")}</p>
          <Button onClick={handleBack} variant="outline" className="gap-2">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("academyGroups.backToGroups")}</span>
          </Button>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  const capacity = evaluateGroupCapacity(group.activeMemberCount, group.maxCapacity);
  const isFull = capacity.isFull;
  const capacityVariant = capacity.isFull
    ? "destructive"
    : capacity.isNearFull
      ? "warning"
      : "success";

  return (
    <AcademyWorkspaceGate>
      <div className="mx-auto max-w-[1400px] space-y-6 p-6" dir={direction}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-nx-line pb-4">
          <div className="flex items-start gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              aria-label={t("academyGroups.backToGroups")}
            >
              <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-nx-ink">
                  <bdi>{preferredName(group.nameEn, group.nameAr, language)}</bdi>
                </h1>
                {group.code && (
                  <Badge variant="outline" className="font-mono">
                    {group.code}
                  </Badge>
                )}
                <Badge variant={group.status === "Active" ? "success" : "secondary"}>
                  {group.status}
                </Badge>
                {(capacity.isFull ||
                  capacity.isNearFull ||
                  capacity.badgeLabelEn.toLowerCase() !== group.status.toLowerCase()) && (
                  <Badge variant={capacityVariant}>
                    {preferredName(capacity.badgeLabelEn, capacity.badgeLabelAr, language)}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-nx-ink-2 mt-0.5">
                <bdi>{preferredName(group.offeringNameEn, group.offeringNameAr, language)}</bdi>
              </p>
              {(group.scheduleDescriptionEn || group.scheduleDescriptionAr) && (
                <div className="flex items-center gap-1.5 text-xs text-nx-ink-2 mt-1">
                  <Calendar className="size-3.5 text-nx-accent" aria-hidden="true" />
                  <span>
                    {preferredName(
                      group.scheduleDescriptionEn,
                      group.scheduleDescriptionAr,
                      language,
                    )}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canManage && group.status !== "Archived" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowEditModal(true)}
                className="gap-1.5"
              >
                <Pencil className="size-3.5" aria-hidden="true" />
                <span>{t("academyGroups.editGroup")}</span>
              </Button>
            )}
            {(group.minAge != null || group.maxAge != null) && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nx-line bg-nx-raised text-xs">
                <Award className="size-4 text-nx-accent" aria-hidden="true" />
                <span className="text-nx-ink-2">{t("academyGroups.ageBracket")}:</span>
                <span className="font-bold text-nx-ink">
                  {group.minAge ?? 0}–{group.maxAge ?? "∞"} {t("academyGroups.yearsShort")}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-nx-line bg-nx-raised text-xs">
              <Users className="size-4 text-nx-accent" aria-hidden="true" />
              <span className="text-nx-ink-2">{t("academyGroups.capacity")}:</span>
              <span className="font-bold text-nx-ink">
                {group.activeMemberCount} / {group.maxCapacity}
              </span>
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>{t("academyGroups.errorTitle")}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex border-b border-nx-line gap-2">
          <Button
            type="button"
            variant={activeTab === "roster" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("roster")}
            className="gap-2"
          >
            <Users className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.roster")}</span>
            <Badge variant="outline">{roster.length}</Badge>
          </Button>
          <Button
            type="button"
            variant={activeTab === "coaches" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("coaches")}
            className="gap-2"
          >
            <UserCheck className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.coaches")}</span>
            <Badge variant="outline">{coaches.length}</Badge>
          </Button>
        </div>

        {activeTab === "roster" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-nx-ink-2">{t("academyGroups.activeRoster")}</p>
              {canManage && (
                <Button
                  size="sm"
                  disabled={isFull}
                  onClick={() => setShowAssignAthleteModal(true)}
                  className="gap-2"
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  <span>{t("academyGroups.assignAthlete")}</span>
                </Button>
              )}
            </div>

            {isFull && (
              <Alert variant="destructive">
                <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>{t("academyGroups.capacityFullBanner", { max: group.maxCapacity })}</span>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/academy/enrollments">{t("academyGroups.waitlist")}</Link>
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            <TanStackCrudTable<GroupRosterTableRow>
              tableId="academy.group-roster"
              data={rosterRows}
              columns={rosterColumns}
              actions={rosterActions}
              loading={loading}
              emptyLabel={t("academyGroups.emptyRoster")}
              enableResponsiveColumns
              enableDensityToggle
              hidePagination
            />
          </div>
        )}

        {activeTab === "coaches" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-nx-ink-2">{t("academyGroups.coachEligibilityHint")}</p>
              {canManage && (
                <Button size="sm" onClick={() => setShowAssignCoachModal(true)} className="gap-2">
                  <UserCheck className="size-4" aria-hidden="true" />
                  <span>{t("academyGroups.assignCoach")}</span>
                </Button>
              )}
            </div>

            {coaches.length === 0 ? (
              <Card className="border-nx-line bg-nx-raised p-10 text-center">
                <CardContent className="space-y-3">
                  <Award className="mx-auto size-10 text-nx-ink-3" aria-hidden="true" />
                  <p className="text-sm text-nx-ink-2">{t("academyGroups.noCoachesAssigned")}</p>
                  {canManage && (
                    <Button
                      size="sm"
                      onClick={() => setShowAssignCoachModal(true)}
                      className="gap-2"
                    >
                      <UserCheck className="size-4" aria-hidden="true" />
                      <span>{t("academyGroups.assignHeadCoach")}</span>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {coaches.map((coach) => (
                  <Card
                    key={coach.id}
                    className="border-nx-line bg-nx-raised p-4 flex items-center justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-nx-ink">
                          <bdi>{coach.staffFullName}</bdi>
                        </span>
                        <Badge variant={coach.role === "HeadCoach" ? "info" : "outline"}>
                          {coach.role}
                        </Badge>
                      </div>
                      {coach.staffEmail && (
                        <p className="text-xs text-nx-ink-2">{coach.staffEmail}</p>
                      )}
                      <p className="text-xs text-nx-ink-2 flex items-center gap-1 pt-1">
                        <Calendar className="size-3" aria-hidden="true" />
                        <span>
                          {t("academyGroups.assignedDate")}: {coach.assignedDate}
                        </span>
                      </p>
                    </div>
                    {canManage && (
                      <Button size="sm" variant="ghost" onClick={() => handleRemoveCoach(coach.id)}>
                        {t("academyGroups.unassign")}
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Assign Athlete Dialog */}
        <Dialog open={showAssignAthleteModal} onOpenChange={setShowAssignAthleteModal}>
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyGroups.modalAssignAthleteTitle")}</DialogTitle>
              <DialogDescription>{t("academyGroups.eligibleEnrollmentsHint")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAssignAthleteSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyGroups.selectEnrollment")}</Label>
                <GenericSelect
                  searchable
                  options={enrollmentOptions}
                  value={enrollmentIdInput}
                  onValueChange={(val: string) => setEnrollmentIdInput(val)}
                  placeholder={t("academyGroups.selectEnrollment")}
                  loading={loadingSelectors}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-assign-start">{t("academyGroups.effectiveDate")}</Label>
                <Input
                  id="detail-assign-start"
                  type="date"
                  value={assignStartDate}
                  onChange={(e) => setAssignStartDate(e.target.value)}
                />
              </div>

              {enrollmentIdInput && assignAgeCheck.isOverAge && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {preferredName(assignAgeCheck.reasonEn, assignAgeCheck.reasonAr, language)}
                  </AlertDescription>
                </Alert>
              )}

              {enrollmentIdInput && assignAgeCheck.isUnderAge && (
                <div className="space-y-2">
                  <Alert>
                    <AlertDescription>
                      {canOverrideAge
                        ? preferredName(assignAgeCheck.reasonEn, assignAgeCheck.reasonAr, language)
                        : t("academyGroups.underAgeNoPermission")}
                    </AlertDescription>
                  </Alert>
                  {canOverrideAge && (
                    <div className="space-y-1.5">
                      <Label htmlFor="detail-assign-override">
                        {t("academyGroups.playingUpLabel")}
                      </Label>
                      <Textarea
                        id="detail-assign-override"
                        required
                        rows={2}
                        value={assignAgeOverrideJustification}
                        onChange={(e) => setAssignAgeOverrideJustification(e.target.value)}
                        placeholder={t("academyGroups.playingUpPlaceholder")}
                      />
                    </div>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAssignAthleteModal(false)}
                >
                  {t("academyGroups.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={loading}
                  disabled={
                    loading ||
                    !enrollmentIdInput ||
                    assignAgeCheck.isOverAge ||
                    (assignAgeCheck.isUnderAge &&
                      (!canOverrideAge || !assignAgeOverrideJustification.trim()))
                  }
                >
                  {t("academyGroups.assignAthlete")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Transfer Athlete Dialog */}
        <Dialog
          open={Boolean(transferTargetItem)}
          onOpenChange={(open) => {
            if (!open) setTransferTargetItem(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-lg bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyGroups.modalTransferTitle")}</DialogTitle>
              <DialogDescription>{t("academyGroups.transferTargetHint")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyGroups.selectTargetGroup")}</Label>
                <GenericSelect
                  searchable
                  options={groupOptions}
                  value={targetGroupIdInput}
                  onValueChange={(val: string) => setTargetGroupIdInput(val)}
                  placeholder={t("academyGroups.selectTargetGroup")}
                  loading={loadingSelectors}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-transfer-reason">{t("academyGroups.transferReason")}</Label>
                <Textarea
                  id="detail-transfer-reason"
                  required
                  rows={3}
                  value={transferReasonInput}
                  onChange={(e) => setTransferReasonInput(e.target.value)}
                  placeholder={t("academyGroups.transferReasonPlaceholder")}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-transfer-date">{t("academyGroups.effectiveDate")}</Label>
                <Input
                  id="detail-transfer-date"
                  type="date"
                  value={transferEffectiveDate}
                  onChange={(e) => setTransferEffectiveDate(e.target.value)}
                />
              </div>

              {targetGroupIdInput && transferAgeCheck.isOverAge && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {preferredName(transferAgeCheck.reasonEn, transferAgeCheck.reasonAr, language)}
                  </AlertDescription>
                </Alert>
              )}

              {targetGroupIdInput && transferAgeCheck.isUnderAge && (
                <div className="space-y-2">
                  <Alert>
                    <AlertDescription>
                      {canOverrideAge
                        ? preferredName(
                            transferAgeCheck.reasonEn,
                            transferAgeCheck.reasonAr,
                            language,
                          )
                        : t("academyGroups.underAgeNoPermission")}
                    </AlertDescription>
                  </Alert>
                  {canOverrideAge && (
                    <div className="space-y-1.5">
                      <Label htmlFor="detail-transfer-override">
                        {t("academyGroups.playingUpLabel")}
                      </Label>
                      <Textarea
                        id="detail-transfer-override"
                        required
                        rows={2}
                        value={transferAgeOverrideJustification}
                        onChange={(e) => setTransferAgeOverrideJustification(e.target.value)}
                        placeholder={t("academyGroups.playingUpPlaceholder")}
                      />
                    </div>
                  )}
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setTransferTargetItem(null)}>
                  {t("academyGroups.cancel")}
                </Button>
                <Button
                  type="submit"
                  loading={loading}
                  disabled={
                    loading ||
                    !targetGroupIdInput ||
                    !transferReasonInput.trim() ||
                    transferAgeCheck.isOverAge ||
                    (transferAgeCheck.isUnderAge &&
                      (!canOverrideAge || !transferAgeOverrideJustification.trim()))
                  }
                >
                  {t("academyGroups.transfer")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Remove Athlete Dialog */}
        <Dialog
          open={Boolean(removeTargetItem)}
          onOpenChange={(open) => {
            if (!open) setRemoveTargetItem(null);
          }}
        >
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyGroups.removeAthleteConfirmTitle")}</DialogTitle>
              <DialogDescription>{t("academyGroups.removeAthleteConfirmDesc")}</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="detail-remove-reason">{t("academyGroups.removalReason")}</Label>
              <Input
                id="detail-remove-reason"
                value={removeReasonInput}
                onChange={(e) => setRemoveReasonInput(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRemoveTargetItem(null)}>
                {t("academyGroups.cancel")}
              </Button>
              <Button type="button" variant="destructive" onClick={handleRemoveAthleteConfirm}>
                {t("academyGroups.confirmRemoval")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Assign Coach Dialog */}
        <Dialog open={showAssignCoachModal} onOpenChange={setShowAssignCoachModal}>
          <DialogContent dir={direction} className="max-w-md bg-nx-surface border-nx-line">
            <DialogHeader>
              <DialogTitle>{t("academyGroups.modalAssignCoachTitle")}</DialogTitle>
              <DialogDescription>{t("academyGroups.coachEligibilityHint")}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAssignCoachSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t("academyGroups.selectStaffMember")}</Label>
                <GenericSelect
                  searchable
                  options={coachOptions}
                  value={staffMemberIdInput}
                  onValueChange={(val: string) => setStaffMemberIdInput(val)}
                  placeholder={t("academyGroups.selectStaffMember")}
                  loading={loadingSelectors}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-coach-role">{t("academyGroups.role")}</Label>
                <Select
                  value={coachRoleInput}
                  onValueChange={(v) => setCoachRoleInput(v as GroupCoachRole)}
                >
                  <SelectTrigger id="detail-coach-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HeadCoach">{t("academyGroups.headCoach")}</SelectItem>
                    <SelectItem value="AssistantCoach">
                      {t("academyGroups.assistantCoach")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="detail-coach-date">{t("academyGroups.assignedDate")}</Label>
                <Input
                  id="detail-coach-date"
                  type="date"
                  value={coachAssignedDate}
                  onChange={(e) => setCoachAssignedDate(e.target.value)}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAssignCoachModal(false)}
                >
                  {t("academyGroups.cancel")}
                </Button>
                <Button type="submit" loading={loading} disabled={loading || !staffMemberIdInput}>
                  {t("academyGroups.assignCoach")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {showEditModal && group && (
          <EditTrainingGroupModal
            group={group}
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            onSubmit={async (id, payload) => {
              await updateGroup(id, payload);
            }}
            onSuccess={() => void loadGroupDetails(groupId)}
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
