"use client";

import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Edit3,
  FolderArchive,
  History,
  Mail,
  Phone,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Skeleton } from "@core/ui/skeleton";
import { Textarea } from "@core/ui/textarea";
import { Label } from "@core/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import {
  useCandidateProfileViewModel,
  type CandidateProfileTab,
} from "../viewmodels/useCandidateProfileViewModel";
import { CandidateStatusBadge } from "../components/CandidateStatusBadges";
import { CandidateFormDialog } from "../components/CandidateFormDialog";
import { ScheduleInterviewDialog } from "../components/ScheduleInterviewDialog";
import { EvaluateInterviewDialog } from "../components/EvaluateInterviewDialog";
import { CandidateDecisionDialog } from "../components/CandidateDecisionDialog";
import { ConvertCandidateDialog } from "../components/ConvertCandidateDialog";
import { CandidateInterviewsTab } from "../components/CandidateInterviewsTab";
import { CandidateDocumentsTab } from "../components/CandidateDocumentsTab";
import { CandidateHistoryTab } from "../components/CandidateHistoryTab";

interface CandidateProfileViewProps {
  candidateId: string;
}

export function CandidateProfileView({ candidateId }: CandidateProfileViewProps) {
  const { t, language } = useI18n();
  const vm = useCandidateProfileViewModel(candidateId);

  const canUpdate = usePermission(HRMS_PERMISSIONS.CANDIDATE_UPDATE);
  const canDelete = usePermission(HRMS_PERMISSIONS.CANDIDATE_DELETE);
  const canConvert = usePermission(HRMS_PERMISSIONS.CANDIDATE_CONVERT);
  const canViewInterviews = usePermission(HRMS_PERMISSIONS.INTERVIEW_VIEW);
  const canManageInterviews = usePermission(HRMS_PERMISSIONS.INTERVIEW_MANAGE);

  useBreadcrumbOverride(
    vm.candidate ? vm.candidate.fullName : t("recruitment.profile.title")
  );

  const formatDate = (iso?: string | null) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(language === "ar" ? "ar-EG" : "en-GB", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (vm.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-36 rounded-lg" />
        <Card className="border-nx-line bg-nx-surface p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-2xl" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-52" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (vm.error || !vm.candidate) {
    return (
      <div className="space-y-6">
        <Button
          variant="outline"
          onClick={vm.backToDirectory}
          className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("recruitment.profile.backToDirectory")}
        </Button>

        <Card className="border-destructive/30 bg-destructive/10 p-6 text-nx-ink">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <div>
              <h3 className="font-semibold text-destructive">
                {t("recruitment.profile.failedToLoad")}
              </h3>
              <p className="mt-1 text-sm text-nx-ink-2">
                {vm.error || t("recruitment.profile.notFoundOrRestricted")}
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const { candidate } = vm;
  const localizedDepartment = candidate.getLocalizedDepartmentName(
    language,
    t("recruitment.unassigned")
  );
  const deletingDocument =
    candidate.documents.find((d) => d.id === vm.deletingDocId) ?? null;

  return (
    <div className="space-y-6">
      {/* 1. Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Button
          variant="ghost"
          onClick={vm.backToDirectory}
          className="self-start text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-2"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("recruitment.profile.backToDirectory")}
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {canUpdate && candidate.canAdvanceToScreening && (
            <Button
              variant="outline"
              disabled={vm.isUpdatingStatus}
              onClick={() => vm.updateStatus({ status: "Screening" })}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("recruitment.profile.advanceScreening")}
            </Button>
          )}

          {canManageInterviews && candidate.canScheduleInterview && (
            <Button
              variant="outline"
              onClick={vm.openScheduleInterview}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Calendar className="h-4 w-4" />
              {t("recruitment.profile.scheduleInterview")}
            </Button>
          )}

          {canUpdate && candidate.canMakeDecision && (
            <Button
              variant="outline"
              onClick={() => vm.openDecisionDialog("Accepted")}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <ShieldCheck className="h-4 w-4" />
              {t("recruitment.profile.makeDecision")}
            </Button>
          )}

          {canConvert && candidate.canConvert && (
            <Button
              onClick={vm.openConvertDialog}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
            >
              <UserPlus className="h-4 w-4" />
              {t("recruitment.profile.convertToEmployee")}
            </Button>
          )}

          {candidate.convertedStaffMemberId && (
            <Button
              onClick={() =>
                vm.navigateToEmployee(candidate.convertedStaffMemberId!)
              }
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
            >
              <UserCheck className="h-4 w-4" />
              {t("recruitment.profile.viewEmployeeProfile")}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" />
            </Button>
          )}

          {canUpdate && !candidate.isConverted && (
            <Button
              variant="outline"
              onClick={() => vm.setIsEditOpen(true)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-2"
            >
              <Edit3 className="h-4 w-4" />
              {t("recruitment.editCandidate")}
            </Button>
          )}

          {canDelete && candidate.canDelete && (
            <Button
              variant="outline"
              onClick={() => vm.setIsDeleteConfirmOpen(true)}
              className="border-destructive/30 text-destructive hover:bg-destructive/10 gap-2"
            >
              <Trash2 className="h-4 w-4" />
              {t("recruitment.deleteCandidate")}
            </Button>
          )}
        </div>
      </div>

      {vm.actionError && (
        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          {vm.actionError}
        </div>
      )}

      {/* 2. Candidate Summary Card */}
      <Card className="border-nx-line bg-nx-surface p-6 text-nx-ink">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-nx-line bg-nx-raised font-mono text-xl font-bold text-nx-ink">
              {candidate.initials}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center flex-wrap gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
                  {candidate.fullName}
                </h1>
                <CandidateStatusBadge status={candidate.status} />
                {candidate.isConverted && (
                  <Badge className="border-primary/20 bg-primary/10 text-primary">
                    {t("recruitment.badges.converted")}
                  </Badge>
                )}
              </div>

              <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-sm text-nx-ink-3">
                <span className="font-mono font-medium text-primary" dir="ltr">
                  {candidate.candidateCode}
                </span>
                <span>•</span>
                <span>{candidate.displayPosition}</span>
                {candidate.email && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1" dir="ltr">
                      <Mail className="h-3.5 w-3.5" />
                      {candidate.email}
                    </span>
                  </>
                )}
                {candidate.phone && (
                  <>
                    <span>•</span>
                    <span
                      className="inline-flex items-center gap-1 font-mono"
                      dir="ltr"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {candidate.phone}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-nx-line pt-4 lg:border-t-0 lg:pt-0">
            <div className="rounded-lg border border-nx-line bg-nx-raised/40 px-3.5 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("recruitment.profile.intendedPlacement")}
              </span>
              <p className="text-sm font-medium text-nx-ink flex items-center gap-1.5 mt-0.5">
                <Building2 className="h-3.5 w-3.5 text-nx-ink-3 shrink-0" />
                <span>
                  {candidate.intendedBranchName} / {localizedDepartment}
                </span>
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Single-Row Accessible Tabs */}
      <Tabs
        value={vm.activeTab}
        onValueChange={(val) => vm.setActiveTab(val as CandidateProfileTab)}
        className="space-y-5"
      >
        <div className="overflow-x-auto -mb-px">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="overview" className="gap-2">
              <UserCheck className="h-4 w-4" />
              {t("recruitment.profile.tabs.overview")}
            </TabsTrigger>
            {canViewInterviews && (
              <TabsTrigger value="interviews" className="gap-2">
                <Calendar className="h-4 w-4" />
                {t("recruitment.profile.tabs.interviews")}
                <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-[11px] px-1.5">
                  {candidate.interviews.length}
                </Badge>
              </TabsTrigger>
            )}
            <TabsTrigger value="documents" className="gap-2">
              <FolderArchive className="h-4 w-4" />
              {t("recruitment.profile.tabs.documents")}
              <Badge className="border-nx-line bg-nx-raised text-nx-ink-2 font-mono text-[11px] px-1.5">
                {candidate.documents.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <History className="h-4 w-4" />
              {t("recruitment.profile.tabs.history")}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Overview */}
        <TabsContent value="overview" className="space-y-4">
          {candidate.convertedStaffMemberId && (
            <Card className="border-success/30 bg-success/10 p-5 text-nx-ink">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-nx-ink">
                      {t("recruitment.profile.convertedBannerTitle")}
                    </h3>
                    <p className="text-sm text-nx-ink-2 mt-0.5">
                      {t("recruitment.profile.convertedBannerDesc", {
                        code:
                          candidate.convertedEmployeeCode ||
                          candidate.convertedStaffMemberId,
                      })}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() =>
                    vm.navigateToEmployee(candidate.convertedStaffMemberId!)
                  }
                  className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-1.5 shrink-0"
                >
                  {t("recruitment.profile.viewEmployeeProfile")}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Button>
              </div>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("recruitment.profile.overview.contactDetails")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.candidateCode")}
                  </span>
                  <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                    {candidate.candidateCode}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.source")}
                  </span>
                  <span className="font-medium text-nx-ink">
                    {candidate.source
                      ? t(`recruitment.source.${candidate.source}`, candidate.source)
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.email")}
                  </span>
                  <span className="font-medium text-nx-ink break-all" dir="ltr">
                    {candidate.email || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.phone")}
                  </span>
                  <span className="font-mono font-medium text-nx-ink" dir="ltr">
                    {candidate.phone || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.applicationDate")}
                  </span>
                  <span className="font-medium text-nx-ink" dir="ltr">
                    {formatDate(candidate.applicationDate)}
                  </span>
                </div>
              </div>
            </Card>

            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("recruitment.profile.overview.placementDetails")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.branch")}
                  </span>
                  <span className="font-medium text-nx-ink">
                    {candidate.intendedBranchName}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.department")}
                  </span>
                  <span className="font-medium text-nx-ink">
                    {localizedDepartment}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.position")}
                  </span>
                  <span className="font-medium text-nx-ink">
                    {candidate.jobDefinitionTitle || t("recruitment.unassigned")}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.jobTitle")}
                  </span>
                  <span className="font-medium text-nx-ink" dir="auto">
                    {candidate.appliedJobTitle || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-nx-ink-3 block">
                    {t("recruitment.profile.overview.jobGrade")}
                  </span>
                  <span className="font-medium text-nx-ink">
                    {candidate.jobGradeLabel}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3">
              {t("recruitment.profile.overview.decisionSummary")}
            </h2>
            {candidate.decisionReason && (
              <div className="text-sm">
                <span className="font-semibold text-nx-ink-2">
                  {t("recruitment.profile.overview.decisionReason")}:{" "}
                </span>
                <span className="text-nx-ink">{candidate.decisionReason}</span>
              </div>
            )}
            {candidate.decisionNotes && (
              <div className="text-sm">
                <span className="font-semibold text-nx-ink-2">
                  {t("recruitment.profile.overview.decisionNotes")}:{" "}
                </span>
                <span className="text-nx-ink">{candidate.decisionNotes}</span>
              </div>
            )}
            <div className="text-sm">
              <span className="font-semibold text-nx-ink-2">
                {t("recruitment.profile.overview.notes")}:{" "}
              </span>
              <span className="text-nx-ink-2" dir="auto">
                {candidate.notes || t("recruitment.profile.overview.noNotes")}
              </span>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 2: Interviews */}
        {canViewInterviews && (
          <TabsContent value="interviews">
            <CandidateInterviewsTab
              interviews={candidate.interviews}
              canSchedule={candidate.canScheduleInterview}
              canManageInterviews={canManageInterviews}
              onSchedule={vm.openScheduleInterview}
              onReschedule={vm.openRescheduleInterview}
              onCancel={(interview) => {
                vm.setCancelReason("");
                vm.setCancellingInterview(interview);
              }}
              onEvaluate={vm.setEvaluatingInterview}
            />
          </TabsContent>
        )}

        {/* Tab 3: CV & Documents */}
        <TabsContent value="documents">
          <CandidateDocumentsTab
            documents={candidate.documents}
            canManage={canUpdate}
            isUploading={vm.isUploadingDocument}
            onUpload={vm.uploadDocument}
            onDownload={vm.handleDownloadDocument}
            onRequestDelete={vm.setDeletingDocId}
          />
        </TabsContent>

        {/* Tab 4: History */}
        <TabsContent value="history">
          <CandidateHistoryTab activities={candidate.activities} />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CandidateFormDialog
        isOpen={vm.isEditOpen}
        onClose={() => vm.setIsEditOpen(false)}
        candidate={candidate}
        branchOptions={vm.branchOptions}
        jobDefinitionOptions={vm.jobDefinitionOptions}
        jobGradeOptions={vm.jobGradeOptions}
        onLoadDepartments={vm.loadBranchDepartments}
        onSave={vm.saveCandidate}
        isSubmitting={vm.isSavingCandidate}
      />

      <ScheduleInterviewDialog
        isOpen={vm.isScheduleOpen}
        onClose={vm.closeScheduleInterview}
        reschedulingInterview={vm.reschedulingInterview}
        interviewerOptions={vm.managerOptions}
        onSchedule={vm.scheduleInterview}
        onReschedule={vm.rescheduleInterview}
        isSubmitting={vm.isSavingInterview}
      />

      <EvaluateInterviewDialog
        interview={vm.evaluatingInterview}
        onClose={() => vm.setEvaluatingInterview(null)}
        onEvaluate={vm.evaluateInterview}
        isSubmitting={vm.isEvaluatingInterview}
      />

      <CandidateDecisionDialog
        isOpen={vm.isDecisionOpen}
        onClose={() => vm.setIsDecisionOpen(false)}
        initialStatus={vm.decisionInitialStatus}
        onSubmit={vm.updateStatus}
        isSubmitting={vm.isUpdatingStatus}
      />

      <ConvertCandidateDialog
        isOpen={vm.isConvertOpen}
        onClose={vm.closeConvertDialog}
        candidate={candidate}
        branchOptions={vm.branchOptions}
        jobDefinitionOptions={vm.jobDefinitionOptions}
        jobGradeOptions={vm.jobGradeOptions}
        managerOptions={vm.managerOptions}
        onLoadDepartments={vm.loadBranchDepartments}
        conversionSuccess={vm.conversionSuccess}
        onConvert={vm.convertToEmployee}
        onNavigateToEmployee={vm.navigateToEmployee}
        isSubmitting={vm.isConverting}
      />

      {/* Cancel Interview Confirmation */}
      <ConfirmationDialog
        open={Boolean(vm.cancellingInterview)}
        onOpenChange={(open) => {
          if (!open) {
            vm.setCancellingInterview(null);
            vm.setCancelReason("");
          }
        }}
        onConfirm={vm.confirmCancelInterview}
        title={t("recruitment.profile.interviews.cancelConfirmTitle")}
        description={t("recruitment.profile.interviews.cancelConfirmDesc", {
          round: String(vm.cancellingInterview?.roundNumber ?? 1),
        })}
        confirmText={t("recruitment.profile.interviews.confirmCancel")}
        cancelText={t("recruitment.cancelButton")}
        variant="destructive"
        isLoading={vm.isCancellingInterview}
      >
        <div className="space-y-1.5 pt-2">
          <Label className="text-xs font-medium text-nx-ink-2">
            {t("recruitment.profile.interviews.cancelReasonLabel")}
          </Label>
          <Textarea
            value={vm.cancelReason}
            onChange={(e) => vm.setCancelReason(e.target.value)}
            placeholder={t(
              "recruitment.profile.interviews.cancelReasonPlaceholder"
            )}
            rows={2}
            dir="auto"
            className="border-nx-line bg-nx-surface text-nx-ink focus:border-nx-line-hi"
          />
        </div>
      </ConfirmationDialog>

      {/* Delete Document Confirmation */}
      <ConfirmationDialog
        open={Boolean(vm.deletingDocId)}
        onOpenChange={(open) => !open && vm.setDeletingDocId(null)}
        onConfirm={vm.confirmDeleteDocument}
        title={t("recruitment.profile.documents.deleteConfirmTitle")}
        description={t("recruitment.profile.documents.deleteConfirmDesc", {
          title: deletingDocument?.title ?? "",
        })}
        confirmText={t("recruitment.profile.documents.delete")}
        cancelText={t("recruitment.cancelButton")}
        variant="destructive"
        isLoading={vm.isDeletingDocument}
      />

      {/* Delete Candidate Confirmation */}
      <ConfirmationDialog
        open={vm.isDeleteConfirmOpen}
        onOpenChange={vm.setIsDeleteConfirmOpen}
        onConfirm={vm.deleteCandidate}
        title={t("recruitment.deleteConfirmTitle")}
        description={t("recruitment.deleteConfirmPrompt", {
          name: candidate.fullName,
        })}
        confirmText={t("recruitment.deleteConfirmButton")}
        cancelText={t("recruitment.cancelButton")}
        variant="destructive"
        isLoading={vm.isDeletingCandidate}
      />
    </div>
  );
}
