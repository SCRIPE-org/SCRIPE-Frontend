"use client";

import React from "react";
import {
  ArrowLeft,
  Edit3,
  Building2,
  Briefcase,
  Calendar,
  Mail,
  Phone,
  UserCheck,
  ShieldCheck,
  History,
  AlertCircle,
  ArrowRightLeft,
  Award,
  Clock,
  UserX,
  UserPlus,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Plus,
  RefreshCw,
  Lock,
  XCircle,
  User,
  FolderArchive,
  Upload,
  Download,
  Trash2,
  HeartPulse,
  CreditCard,
  ShieldAlert,
  Banknote,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { isEgyptianNationality } from "../../../../shared/validation/egyptValidation";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@core/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@core/ui/select";
import { Checkbox } from "@core/ui/checkbox";
import { Skeleton } from "@core/ui/skeleton";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { CompensationTab } from "../components/CompensationTab";
import { useEmployeeProfileViewModel } from "../viewmodels/useEmployeeProfileViewModel";
import { SubmitLeaveRequestModal } from "../../../../leaves/src/presentation/components/SubmitLeaveRequestModal";

interface EmployeeProfileViewProps {
  id: string;
}

export function EmployeeProfileView({ id }: EmployeeProfileViewProps) {
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const dateLocale = language === "ar" ? "ar-EG" : "en-GB";
  const vm = useEmployeeProfileViewModel(id);

  const officialJobPositionTitle =
    vm.jobDefinitions.find((j) => j.id === vm.employee?.jobDefinitionId)?.name ||
    t("staffMember.profile.unassigned", "Unassigned");

  const getLocalizedDepartmentFromMeta = (
    meta: Record<string, string | null> | null | undefined,
    prefix: "previous" | "new"
  ) => {
    if (!meta) return undefined;
    const ar = meta[`${prefix}DepartmentNameAr`];
    const en = meta[`${prefix}DepartmentNameEn`];
    if (language === "ar") return ar || en || undefined;
    return en || ar || undefined;
  };

  const localizeLifecycleReason = (reason?: string | null) => {
    if (!reason) return "";
    if (reason === "New hire onboarding") {
      return t("staffMember.profile.newHireOnboarding", "New hire onboarding");
    }
    const candidateMatch = reason.match(/^Converted from recruitment candidate\s+(.+)$/i);
    if (candidateMatch) {
      return t(
        "staffMember.profile.convertedFromCandidate",
        "Converted from recruitment candidate {number}"
      ).replace("{number}", candidateMatch[1].trim());
    }
    return reason;
  };

  const localizeLifecycleNotes = (notes?: string | null) => {
    if (!notes) return "";
    const convMatch = notes.match(
      /^Converted from recruitment candidate\s+([^\s]+)\s+into employee\s+([^\s]+)\s*\((.+)\)\.?$/i
    );
    if (convMatch) {
      const titleText =
        convMatch[3].trim() === "Unassigned"
          ? t("staffMember.profile.unassigned", "Unassigned")
          : convMatch[3].trim();
      return t(
        "staffMember.profile.convertedToEmployeeNotes",
        "Converted from recruitment candidate {number} into employee {code} ({title})."
      )
        .replace("{number}", convMatch[1].trim())
        .replace("{code}", convMatch[2].trim())
        .replace("{title}", titleText);
    }
    return notes;
  };

  const localizeLifecycleSummary = (
    item: (typeof vm.history)[number],
    side: "prev" | "new"
  ) => {
    const raw = side === "prev" ? item.previousSummary : item.newSummary;
    if (!raw) return "";
    const meta = item.metadata;
    const prefix = side === "prev" ? "previous" : "new";
    const unassigned = t("staffMember.profile.unassigned", "Unassigned");

    if (raw === "Hired as Unassigned") {
      return t("staffMember.profile.hiredAsUnassigned", "Hired as Unassigned");
    }

    if (meta && item.changeType === "Hire" && side === "new") {
      const jobTitle = meta.jobTitle || meta.newJobTitle;
      const branch = meta.newBranchName;
      const dept = getLocalizedDepartmentFromMeta(meta, "new");
      if (jobTitle && !branch && !dept && raw.startsWith("Hired as ")) {
        return t("staffMember.profile.hiredAsSummary", "Hired as {title}").replace(
          "{title}",
          jobTitle === "Unassigned" ? unassigned : jobTitle
        );
      }
      if (branch || dept) {
        const hiredPrefix = t("staffMember.profile.hiredAsSummary", "Hired as {title}").replace(
          "{title}",
          jobTitle && jobTitle !== "Unassigned" ? jobTitle : unassigned
        );
        const branchDept = t(
          "staffMember.profile.branchDeptSummary",
          "Branch: {branch}, Dept: {dept}"
        )
          .replace("{branch}", branch || unassigned)
          .replace("{dept}", dept || unassigned);
        return `${hiredPrefix} | ${branchDept}`;
      }
    }

    const hiredWithBranchMatch = raw.match(
      /^Hired as (.+?)\s*\|\s*Branch:\s*(.+?),\s*Dept:\s*(.+)$/i
    );
    if (hiredWithBranchMatch) {
      const roleVal =
        hiredWithBranchMatch[1].trim() === "Unassigned"
          ? unassigned
          : hiredWithBranchMatch[1].trim();
      const branchVal =
        meta?.newBranchName ||
        (hiredWithBranchMatch[2].trim() === "Unassigned"
          ? unassigned
          : hiredWithBranchMatch[2].trim());
      const deptVal =
        getLocalizedDepartmentFromMeta(meta, "new") ||
        (hiredWithBranchMatch[3].trim() === "Unassigned"
          ? unassigned
          : hiredWithBranchMatch[3].trim());
      return `${t("staffMember.profile.hiredAsSummary", "Hired as {title}").replace(
        "{title}",
        roleVal
      )} | ${t("staffMember.profile.branchDeptSummary", "Branch: {branch}, Dept: {dept}")
        .replace("{branch}", branchVal)
        .replace("{dept}", deptVal)}`;
    }

    const hiredAsOnlyMatch = raw.match(/^Hired as (.+)$/i);
    if (hiredAsOnlyMatch) {
      const val =
        hiredAsOnlyMatch[1].trim() === "Unassigned"
          ? unassigned
          : hiredAsOnlyMatch[1].trim();
      return t("staffMember.profile.hiredAsSummary", "Hired as {title}").replace(
        "{title}",
        val
      );
    }

    const branchDeptMatch = raw.match(/^Branch:\s*(.+?),\s*Dept:\s*(.+)$/i);
    if (branchDeptMatch) {
      const branchVal =
        meta?.[`${prefix}BranchName`] ||
        (branchDeptMatch[1].trim() === "Unassigned"
          ? unassigned
          : branchDeptMatch[1].trim());
      const deptVal =
        getLocalizedDepartmentFromMeta(meta, prefix) ||
        (branchDeptMatch[2].trim() === "Unassigned"
          ? unassigned
          : branchDeptMatch[2].trim());
      return t("staffMember.profile.branchDeptSummary", "Branch: {branch}, Dept: {dept}")
        .replace("{branch}", branchVal)
        .replace("{dept}", deptVal);
    }

    const titleGradeMatch = raw.match(/^Title:\s*(.+?),\s*Grade:\s*(.+)$/i);
    if (titleGradeMatch) {
      const titleVal =
        meta?.[`${prefix}JobTitle`] ||
        (titleGradeMatch[1].trim() === "Unassigned"
          ? unassigned
          : titleGradeMatch[1].trim());
      const gradeVal =
        meta?.[`${prefix}JobGrade`] ||
        (titleGradeMatch[2].trim() === "Unassigned"
          ? unassigned
          : titleGradeMatch[2].trim());
      return t("staffMember.profile.titleGradeSummary", "Title: {title}, Grade: {grade}")
        .replace("{title}", titleVal)
        .replace("{grade}", gradeVal);
    }

    const mgrMatch = raw.match(/^Manager:\s*(.+)$/i);
    if (mgrMatch) {
      const mgrVal =
        meta?.[`${prefix}ManagerName`] ||
        (mgrMatch[1].trim() === "Unassigned" ? unassigned : mgrMatch[1].trim());
      return t("staffMember.profile.managerSummary", "Manager: {name}").replace(
        "{name}",
        mgrVal
      );
    }

    const outcomeMatch = raw.match(/^Outcome:\s*(.+?),\s*End:\s*(.+)$/i);
    if (outcomeMatch) {
      const rawOut = outcomeMatch[1].trim();
      const outLocalized =
        rawOut === "Passed"
          ? t("staffMember.profile.probationPassed", "Passed")
          : rawOut === "Extended"
          ? t("staffMember.profile.probationExtended", "Extended")
          : rawOut === "Failed"
          ? t("staffMember.profile.probationFailed", "Failed")
          : rawOut === "Pending"
          ? t("staffMember.profile.probationPending", "Pending Evaluation")
          : rawOut === "None"
          ? unassigned
          : rawOut;
      const endVal = outcomeMatch[2].trim() === "None" ? unassigned : outcomeMatch[2].trim();
      return t(
        "staffMember.profile.outcomeEndSummary",
        "Outcome: {outcome}, End: {endDate}"
      )
        .replace("{outcome}", outLocalized)
        .replace("{endDate}", endVal);
    }

    const terminatedMatch = raw.match(/^Terminated:\s*(.+?),\s*End:\s*(.+)$/i);
    if (terminatedMatch) {
      return t(
        "staffMember.profile.terminatedEndSummary",
        "Terminated: {reason}, End: {endDate}"
      )
        .replace("{reason}", terminatedMatch[1].trim())
        .replace("{endDate}", terminatedMatch[2].trim());
    }

    return raw;
  };
  const canViewCompensation = usePermission(HRMS_PERMISSIONS.COMPENSATION_VIEW);
  const canManageCompensation = usePermission(HRMS_PERMISSIONS.COMPENSATION_MANAGE);
  const canManageComponents = usePermission(HRMS_PERMISSIONS.COMPENSATION_COMPONENT_MANAGE);

  useBreadcrumbOverride(
    vm.employee ? vm.employee.displayName : t("staffMember.profile.employeeDetails", "Employee Details")
  );

  const profileTabs = [
    { id: "overview", labelKey: "staffMember.tabs.overview", defaultLabel: "Overview", icon: UserCheck },
    { id: "employment", labelKey: "staffMember.tabs.employment", defaultLabel: "Employment", icon: Briefcase },
    { id: "history", labelKey: "staffMember.tabs.history", defaultLabel: "History", icon: History },
    { id: "contracts", labelKey: "staffMember.tabs.contracts", defaultLabel: "Contracts", icon: FileText },
    { id: "personal", labelKey: "staffMember.tabs.personal", defaultLabel: "Personal Details", icon: User },
    { id: "documents", labelKey: "staffMember.tabs.documents", defaultLabel: "Documents", icon: FolderArchive },
    { id: "leaves", labelKey: "staffMember.tabs.leaves", defaultLabel: "Leaves", icon: Calendar },
    ...(canViewCompensation
      ? [{ id: "compensation", labelKey: "staffMember.tabs.compensation", defaultLabel: "Compensation", icon: Banknote }]
      : []),
  ];

  const tabRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = isRtl ? "ArrowLeft" : "ArrowRight";
    const backward = isRtl ? "ArrowRight" : "ArrowLeft";

    let nextIndex = -1;
    if (event.key === forward) {
      event.preventDefault();
      nextIndex = (index + 1) % profileTabs.length;
    } else if (event.key === backward) {
      event.preventDefault();
      nextIndex = (index - 1 + profileTabs.length) % profileTabs.length;
    } else if (event.key === "Home") {
      event.preventDefault();
      nextIndex = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      nextIndex = profileTabs.length - 1;
    }

    if (nextIndex >= 0) {
      const nextTab = profileTabs[nextIndex];
      if (nextTab) {
        vm.setActiveTab(nextTab.id as any);
        tabRefs.current[nextTab.id]?.focus();
      }
    }
  };

  React.useEffect(() => {
    if (vm.activeTab && tabRefs.current[vm.activeTab]) {
      tabRefs.current[vm.activeTab]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [vm.activeTab]);

  if (vm.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-24 rounded-lg bg-nx-raised" />
        </div>
        <Card className="border-nx-line bg-nx-surface p-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full bg-nx-raised" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48 bg-nx-raised" />
              <Skeleton className="h-4 w-32 bg-nx-raised" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (vm.error || !vm.employee) {
    return (
      <div className="space-y-6">
        <Button
          variant="outline"
          onClick={vm.backToDirectory}
          className="border-nx-line text-nx-ink hover:border-nx-line-hi"
        >
          <ArrowLeft className={`h-4 w-4 ${isRtl ? "ml-2 rotate-180" : "mr-2"}`} />
          {t("staffMember.profile.backToEmployees")}
        </Button>
        <Card className="border-destructive/30 bg-destructive/10 p-6 text-nx-ink">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <div>
              <h3 className="font-semibold text-destructive">
                {t("staffMember.profile.failedToLoad")}
              </h3>
              <p className="mt-1 text-sm text-nx-ink-2">
                {vm.error || t("staffMember.profile.notFoundOrRestricted")}
              </p>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const { employee } = vm;

  const localizedPrimaryDepartment =
    employee.primaryDepartmentId ||
    (employee.primaryDepartmentName && employee.primaryDepartmentName !== "—")
      ? employee.getPrimaryDepartmentDisplayName(
          language,
          t("staffMember.profile.unassigned", "Unassigned")
        )
      : t("staffMember.profile.unassigned", "Unassigned");

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return (
          <Badge className="border-success/20 bg-success/10 text-success">
            {t("staffMember.status.active")}
          </Badge>
        );
      case "pendingstart":
        return (
          <Badge className="border-info/20 bg-info/10 text-info">
            {t("staffMember.status.pendingStart")}
          </Badge>
        );
      case "ended":
      case "terminated":
        return (
          <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
            {t("staffMember.status.ended")}
          </Badge>
        );
      case "onleave":
        return (
          <Badge className="border-warning/20 bg-warning/10 text-warning">
            {t("staffMember.status.onLeave")}
          </Badge>
        );
      default:
        return (
          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
            {t("staffMember.status.inactive")}
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Navigation & Breadcrumb Back */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={vm.backToDirectory}
          className="text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-2"
        >
          <ArrowLeft className={`h-4 w-4 ${isRtl ? "ml-2 rotate-180" : "mr-2"}`} />
          {t("staffMember.profile.backToEmployees")}
        </Button>

        <Button
          onClick={vm.openEditModal}
          className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
        >
          <Edit3 className="h-4 w-4" />
          {t("staffMember.profile.editProfile")}
        </Button>
      </div>

      {/* 2. Unified Employee Header Card */}
      <Card className="border-nx-line bg-nx-surface p-6 text-nx-ink">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-nx-line bg-nx-raised font-mono text-xl font-bold text-nx-ink">
              {employee.initials}
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-nx-ink sm:text-3xl">
                  {employee.displayName}
                </h1>
                {getStatusBadge(employee.status)}
              </div>
              <div className="mt-1 flex items-center gap-2 flex-wrap text-sm text-nx-ink-3">
                <span className="font-mono font-medium text-primary" dir="ltr">
                  {employee.employeeCode}
                </span>
                <span>•</span>
                <span>{employee.jobTitle || t("staffMember.fields.jobPosition", "No Position Assigned")}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {employee.homeBranchName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-nx-line pt-4 sm:border-t-0 sm:pt-0">
            <div className="rounded-lg border border-nx-line bg-nx-raised/40 px-3 py-2 text-right rtl:text-left">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.fields.primaryDepartment", "Primary Department")}
              </span>
              <p className="font-medium text-nx-ink text-sm">
                {localizedPrimaryDepartment}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 3. Tab Navigation */}
      <div
        role="tablist"
        aria-orientation="horizontal"
        className="flex items-center border-b border-nx-line gap-1 sm:gap-1.5 overflow-x-auto overflow-y-hidden scrollbar-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden py-0 -mb-px"
      >
        {profileTabs.map((tab, idx) => {
          const isActive = vm.activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <Button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              variant="ghost"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => vm.setActiveTab(tab.id as any)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`h-10 px-2.5 sm:px-3 text-xs sm:text-sm font-medium transition-colors border-b-2 rounded-none -mb-px flex items-center gap-1.5 shrink-0 whitespace-nowrap hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isActive
                  ? "border-primary text-primary hover:text-primary"
                  : "border-transparent text-nx-ink-3 hover:text-nx-ink hover:border-nx-line-hi"
              }`}
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>{t(tab.labelKey, tab.defaultLabel)}</span>
            </Button>
          );
        })}
      </div>

      {/* 4. Tab Contents */}

      {/* TAB 1: OVERVIEW */}
      {vm.activeTab === "overview" && (
        <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card A: Identification & Contact */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
              {t("staffMember.profile.workIdentification", "Work Identification & Contact")}
            </h2>
            <div className="space-y-4 divide-y divide-nx-line text-sm">
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.employeeCode", "Employee Code")}</span>
                <span className="font-mono font-medium text-nx-ink" dir="ltr">
                  {employee.employeeCode}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.email", "Work Email")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5" dir="ltr">
                  <Mail className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.email || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.phone", "Contact Phone")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5 font-mono" dir="ltr">
                  <Phone className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.phone || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.identityUserId", "Identity User Account")}</span>
                <span className="font-medium text-nx-ink">
                  {employee.identityUserId ? (
                    <Badge className="border-info/20 bg-info/10 text-info">
                      {t("staffMember.profile.linked", "Linked")}
                    </Badge>
                  ) : (
                    <span className="text-nx-ink-3">{t("staffMember.profile.unlinked", "Unlinked")}</span>
                  )}
                </span>
              </div>
            </div>
          </Card>

          {/* Card B: Organization Location */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
              {t("staffMember.profile.organizationTopology", "Organization Topology")}
            </h2>
            <div className="space-y-4 divide-y divide-nx-line text-sm">
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.homeBranch", "Home Branch")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.homeBranchName}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.primaryDepartment", "Primary Department")}</span>
                <span className="font-medium text-nx-ink">
                  {localizedPrimaryDepartment}
                </span>
              </div>
              <div className="py-2">
                <span className="text-nx-ink-3 block mb-2">{t("staffMember.profile.supportingDepartments", "Supporting Departments")}</span>
                {employee.additionalDepartmentNames.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {employee.additionalDepartmentNames.map((name, idx) => (
                      <Badge
                        key={idx}
                        className="border-nx-line bg-nx-raised text-nx-ink-2"
                      >
                        {name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-nx-ink-3 text-xs italic">
                    {t("staffMember.profile.noneAssigned", "None assigned within home branch")}
                  </span>
                )}
              </div>
            </div>
          </Card>

          {/* Card C: Soft Delete Retention Policy Guard Notice */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink md:col-span-2">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-nx-ink text-sm">
                  {t("staffMember.profile.retentionPolicyTitle", "Organizational Record Retention Policy")}
                </h3>
                <p className="mt-1 text-xs text-nx-ink-2 leading-relaxed">
                  {t("staffMember.profile.retentionPolicyDesc", "Staff records and employment history are permanently preserved in accordance with organizational governance, legal compliance, and statutory audit standards.")}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-nx-ink-3">
                  <span dir="ltr">
                    {t("staffMember.profile.recordCreated", "Record Created")}: {new Date(employee.createdAt).toLocaleDateString(dateLocale)}
                  </span>
                  {employee.modifiedAt && (
                    <span dir="ltr">
                      {t("staffMember.profile.lastUpdated", "Last Updated")}: {new Date(employee.modifiedAt).toLocaleDateString(dateLocale)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 2: EMPLOYMENT */}
      {vm.activeTab === "employment" && (
        <div role="tabpanel" id="panel-employment" aria-labelledby="tab-employment" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Position & Reporting Line */}
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
                {t("staffMember.profile.positionReporting", "Position & Reporting Line")}
              </h2>
              <div className="space-y-4 divide-y divide-nx-line text-sm">
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.officialJobPosition", "Official Job Position")}</span>
                  <span className="font-medium text-nx-ink">{officialJobPositionTitle}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.jobTitle", "Job Title")}</span>
                  <span className="font-medium text-nx-ink">{employee.jobTitle || "—"}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.jobGrade", "Job Grade")}</span>
                  <span className="font-medium text-nx-ink">
                    {employee.jobGradeLabel !== "—" ? (
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink">
                        {employee.jobGradeLabel}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.directManager", "Direct Manager")}</span>
                  <span className="font-medium text-nx-ink flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-nx-ink-3" />
                    {employee.directManagerName}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.reportingLineRule", "Reporting Line Rule")}</span>
                  <span className="text-xs text-nx-ink-3">
                    {t("staffMember.profile.reportingLineRuleDesc", "Verified organizational reporting hierarchy")}
                  </span>
                </div>
              </div>
            </Card>

            {/* Tenure & Probation Status */}
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
                {t("staffMember.profile.tenureProbation", "Tenure & Probation Status")}
              </h2>
              <div className="space-y-4 divide-y divide-nx-line text-sm">
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.hireDate", "Hire Date")}</span>
                  <span className="font-medium text-nx-ink flex items-center gap-1.5" dir="ltr">
                    <Calendar className="h-3.5 w-3.5 text-nx-ink-3" />
                    {employee.hireDate ? new Date(employee.hireDate).toLocaleDateString(dateLocale) : "—"}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.employmentStatus", "Employment Status")}</span>
                  <div>{getStatusBadge(employee.status)}</div>
                </div>

                {/* Probation Period */}
                <div className="py-2 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-nx-ink-3">{t("staffMember.profile.probationPeriod", "Probation Period")}</span>
                    {Boolean(employee.probationStartDate || employee.probationEndDate || employee.probationOutcome) ? (
                      <Badge
                        className={
                          employee.probationOutcome === "Passed"
                            ? "border-success/20 bg-success/10 text-success"
                            : employee.probationOutcome === "Extended"
                            ? "border-warning/20 bg-warning/10 text-warning"
                            : employee.probationOutcome === "Failed"
                            ? "border-destructive/20 bg-destructive/10 text-destructive"
                            : "border-info/20 bg-info/10 text-info"
                        }
                      >
                        {employee.probationOutcome === "Passed"
                          ? t("staffMember.profile.probationPassed", "Passed")
                          : employee.probationOutcome === "Extended"
                          ? t("staffMember.profile.probationExtended", "Extended")
                          : employee.probationOutcome === "Failed"
                          ? t("staffMember.profile.probationFailed", "Failed")
                          : employee.probationOutcome === "Pending"
                          ? t("staffMember.profile.probationPending", "Pending Evaluation")
                          : employee.probationOutcome || t("staffMember.profile.inProgress", "In Progress")}
                      </Badge>
                    ) : (
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                        {t("staffMember.profile.probationNotConfigured", "Not Configured")}
                      </Badge>
                    )}
                  </div>
                  {(employee.probationStartDate || employee.probationEndDate) && (
                    <div className="text-xs text-nx-ink-2 flex items-center gap-2 mt-1" dir="ltr">
                      <span>{employee.probationStartDate ? new Date(employee.probationStartDate).toLocaleDateString(dateLocale) : t("staffMember.profile.probationStartFallback", "Start")}</span>
                      <span>→</span>
                      <span>{employee.probationEndDate ? new Date(employee.probationEndDate).toLocaleDateString(dateLocale) : t("staffMember.profile.probationEndFallback", "End")}</span>
                    </div>
                  )}
                  {employee.probationNotes && (
                    <p className="text-xs text-nx-ink-3 italic mt-1">{employee.probationNotes}</p>
                  )}
                </div>

                {/* End / Termination Details if applicable */}
                {employee.endDate && (
                  <div className="py-2 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-nx-ink-3">{t("staffMember.profile.terminationDate", "Termination Date")}</span>
                      <span className="font-medium text-destructive" dir="ltr">
                        {new Date(employee.endDate).toLocaleDateString(dateLocale)}
                      </span>
                    </div>
                    {employee.terminationReason && (
                      <p className="text-xs text-nx-ink-2">
                        {t("staffMember.profile.reason", "Reason")}: <span className="font-medium">{employee.terminationReason}</span>
                      </p>
                    )}
                    {employee.terminationNotes && (
                      <p className="text-xs text-nx-ink-3 italic">{employee.terminationNotes}</p>
                    )}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Card: Lifecycle & HR Actions */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-2">
              {t("staffMember.profile.hrLifecycleActions", "HR Lifecycle Actions")}
            </h2>
            <p className="text-xs text-nx-ink-3 mb-4">
              {t(
                "staffMember.profile.lifecycleDescription",
                "Controlled HR transitions record auditable provenance events and enforce multi-tenant domain constraints."
              )}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Button
                variant="outline"
                onClick={vm.openTransferModal}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised flex items-center gap-2 justify-center"
              >
                <ArrowRightLeft className="h-4 w-4 text-primary" />
                {t("staffMember.profile.actionTransfer", "Transfer Branch")}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  vm.setActionError(null);
                  vm.setIsJobChangeOpen(true);
                }}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised flex items-center gap-2 justify-center"
              >
                <Award className="h-4 w-4 text-primary" />
                {t("staffMember.profile.actionJobChange", "Change Job / Role")}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  vm.setActionError(null);
                  vm.setIsManagerChangeOpen(true);
                }}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised flex items-center gap-2 justify-center"
              >
                <UserCheck className="h-4 w-4 text-primary" />
                {t("staffMember.profile.actionManagerChange", "Change Manager")}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  vm.setActionError(null);
                  vm.setIsProbationOpen(true);
                }}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised flex items-center gap-2 justify-center"
              >
                <Clock className="h-4 w-4 text-primary" />
                {t("staffMember.profile.actionProbation", "Evaluate Probation")}
              </Button>

              <Button
                variant="outline"
                onClick={() => {
                  vm.setActionError(null);
                  vm.setIsTerminateOpen(true);
                }}
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive flex items-center gap-2 justify-center"
              >
                <UserX className="h-4 w-4" />
                {t("staffMember.profile.actionTerminate", "Terminate")}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* TAB 3: HISTORY */}
      {vm.activeTab === "history" && (
        <Card
          role="tabpanel"
          id="panel-history"
          aria-labelledby="tab-history"
          className="border-nx-line bg-nx-surface p-6 text-nx-ink"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <History className="h-5 w-5 text-primary" />
              <div>
                <h2 className="text-base font-semibold text-nx-ink">
                  {t("staffMember.profile.historyTitle", "Employment Provenance & Lifecycle Timeline")}
                </h2>
                <p className="text-xs text-nx-ink-3">
                  {t(
                    "staffMember.profile.historySubtitle",
                    "Chronological record of official employment actions, promotions, transfers, and evaluations."
                  )}
                </p>
              </div>
            </div>
            <Badge className="border-nx-line bg-nx-raised text-nx-ink-2">
              {vm.history.length}{" "}
              {vm.history.length === 1
                ? t("staffMember.profile.event", "Event")
                : t("staffMember.profile.events", "Events")}
            </Badge>
          </div>

          {vm.isLoadingHistory ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-12 w-full bg-nx-raised" />
              <Skeleton className="h-12 w-full bg-nx-raised" />
              <Skeleton className="h-12 w-full bg-nx-raised" />
            </div>
          ) : vm.history.length === 0 ? (
            <div className="py-8 text-center text-sm text-nx-ink-3">
              {t("staffMember.profile.noHistory", "No historical lifecycle changes recorded yet.")}
            </div>
          ) : (
            <div className="border-s-2 border-nx-line ps-5 space-y-6 ms-3">
              {vm.history.map((item) => {
                const getEventBadge = (type: string) => {
                  switch (type) {
                    case "Hire":
                      return <Badge className="border-success/20 bg-success/10 text-success">{t("staffMember.profile.hire", "Hire")}</Badge>;
                    case "Promotion":
                      return <Badge className="border-primary/20 bg-primary/10 text-primary">{t("staffMember.profile.promotion", "Promotion")}</Badge>;
                    case "Transfer":
                      return <Badge className="border-info/20 bg-info/10 text-info">{t("staffMember.profile.transfer", "Transfer")}</Badge>;
                    case "JobChange":
                      return <Badge className="border-nx-line bg-nx-raised text-nx-ink">{t("staffMember.profile.jobChange", "Job Change")}</Badge>;
                    case "DepartmentChange":
                      return <Badge className="border-primary/20 bg-primary/10 text-primary">{t("staffMember.profile.departmentChange", "Department Change")}</Badge>;
                    case "ManagerChange":
                      return <Badge className="border-warning/20 bg-warning/10 text-warning">{t("staffMember.profile.managerChange", "Manager Change")}</Badge>;
                    case "ProbationEvaluation":
                      return <Badge className="border-info/20 bg-info/10 text-info">{t("staffMember.profile.probation", "Probation")}</Badge>;
                    case "Termination":
                      return <Badge className="border-destructive/20 bg-destructive/10 text-destructive">{t("staffMember.profile.termination", "Termination")}</Badge>;
                    default:
                      return <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">{type}</Badge>;
                  }
                };

                return (
                  <div key={item.id} className="relative">
                    <div className="absolute -start-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-nx-surface bg-primary" />
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      {getEventBadge(item.changeType)}
                      <span className="text-xs font-semibold text-nx-ink-3" dir="ltr">
                        {t("staffMember.profile.effective", "Effective")}: {new Date(item.effectiveDate).toLocaleDateString(dateLocale)}
                      </span>
                      <span className="text-xs text-nx-ink-3 ms-auto" dir="ltr">
                        {t("staffMember.profile.recorded", "Recorded")}: {new Date(item.createdAt).toLocaleDateString(dateLocale)}
                      </span>
                    </div>

                    {item.reason && (
                      <p className="text-sm font-medium text-nx-ink mt-1">
                        {localizeLifecycleReason(item.reason)}
                      </p>
                    )}

                    {item.notes && (
                      <p className="text-xs text-nx-ink-2 mt-0.5">{localizeLifecycleNotes(item.notes)}</p>
                    )}

                    {(item.previousSummary || item.newSummary) && (
                      <div className="mt-2 rounded border border-nx-line bg-nx-raised/40 p-2.5 text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {item.previousSummary && (
                          <div>
                            <span className="text-nx-ink-3 font-semibold uppercase block text-[10px]">
                              {t("staffMember.profile.previous", "Previous")}
                            </span>
                            <span className="text-nx-ink-2">{localizeLifecycleSummary(item, "prev")}</span>
                          </div>
                        )}
                        {item.newSummary && (
                          <div>
                            <span className="text-nx-ink-3 font-semibold uppercase block text-[10px]">
                              {t("staffMember.profile.updatedTo", "Updated To")}
                            </span>
                            <span className="text-nx-ink font-medium">
                              {localizeLifecycleSummary(item, "new")}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* TAB 4: CONTRACTS */}
      {vm.activeTab === "contracts" && (
        <div
          role="tabpanel"
          id="panel-contracts"
          aria-labelledby="tab-contracts"
          className="space-y-6"
        >
          {/* Contracts Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-nx-ink flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                {t("staffMember.contracts.title", "Employment Contracts & Agreements")}
              </h2>
              <p className="text-xs text-nx-ink-3">
                {t(
                  "staffMember.contracts.subtitle",
                  "Legally binding employment agreements, renewal terms, amendments, and compensation records."
                )}
              </p>
            </div>
            <Button
              onClick={vm.openCreateContract}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2 shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              {t("staffMember.contracts.newContract", "New Contract")}
            </Button>
          </div>

          {vm.isLoadingContracts ? (
            <div className="space-y-4">
              <Skeleton className="h-44 w-full rounded-xl bg-nx-surface border border-nx-line" />
              <Skeleton className="h-64 w-full rounded-xl bg-nx-surface border border-nx-line" />
            </div>
          ) : vm.contractsError ? (
            <Card className="border-destructive/30 bg-destructive/10 p-5 text-nx-ink">
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                <div className="flex-1">
                  <h3 className="font-semibold text-destructive text-sm">
                    {t("staffMember.contracts.failedToLoad", "Failed to Load Contracts")}
                  </h3>
                  <p className="text-xs text-nx-ink-2 mt-0.5">{vm.contractsError}</p>
                </div>
                <Button
                  variant="outline"
                  onClick={vm.loadContracts}
                  className="border-nx-line text-xs"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  {t("staffMember.leavesSection.refresh", "Retry")}
                </Button>
              </div>
            </Card>
          ) : (
            <>
              {/* Active Contract Hero Card */}
              {(() => {
                const activeContract = vm.contracts.find((c) => c.isActive);

                const getContractTypeLabel = (type: string) => {
                  switch (type) {
                    case "FixedTerm":
                      return t("staffMember.contracts.types.fixedTerm", "Fixed Term");
                    case "IndefiniteTerm":
                      return t("staffMember.contracts.types.indefiniteTerm", "Indefinite Term");
                    case "Probationary":
                      return t("staffMember.contracts.types.probationary", "Probationary");
                    case "Temporary":
                      return t("staffMember.contracts.types.temporary", "Temporary");
                    case "Consultancy":
                      return t("staffMember.contracts.types.consultancy", "Consultancy");
                    case "Internship":
                      return t("staffMember.contracts.types.internship", "Internship");
                    default:
                      return type;
                  }
                };

                if (!activeContract) {
                  return (
                    <Card className="border-nx-line bg-nx-surface p-6 text-center text-nx-ink">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised">
                        <FileText className="h-6 w-6 text-nx-ink-3" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-nx-ink">
                        {t("staffMember.contracts.noActiveContract", "No Active Employment Contract")}
                      </h3>
                      <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
                        {t(
                          "staffMember.contracts.noActiveContractDesc",
                          "This employee does not currently have an active binding contract. Create an initial contract to establish terms."
                        )}
                      </p>
                      <Button
                        onClick={vm.openCreateContract}
                        className="mt-4 bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        {t("staffMember.contracts.createInitial", "Create Initial Contract")}
                      </Button>
                    </Card>
                  );
                }

                return (
                  <Card className="border-nx-line bg-nx-surface p-6 text-nx-ink">
                    {/* Hero Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-nx-line">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-base font-bold text-nx-ink">
                              {activeContract.contractNumber}
                            </span>
                            <Badge className="border-primary/20 bg-primary/10 text-primary">
                              {getContractTypeLabel(activeContract.contractType)}
                            </Badge>
                            <Badge className="border-success/20 bg-success/10 text-success">
                              {t("staffMember.contracts.statuses.active", "Active")}
                            </Badge>
                          </div>
                          <p className="text-xs text-nx-ink-3 mt-0.5">
                            {activeContract.legalEmployerName || t("staffMember.contracts.primaryEmployer", "Primary Employer")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          onClick={() => vm.openRenewContract(activeContract)}
                          className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised gap-1.5 text-xs"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-primary" />
                          {t("staffMember.contracts.renewAmend", "Renew / Amend")}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => vm.openTerminateContract(activeContract)}
                          className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive gap-1.5 text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t("staffMember.contracts.terminate", "Terminate")}
                        </Button>
                      </div>
                    </div>

                    {/* Expiry Alert Warning if Expiring Soon */}
                    {activeContract.expiringSoon && (
                      <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-warning/20 bg-warning/10 p-3 text-xs text-warning">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span className="font-medium">
                          {t("staffMember.contracts.expiringSoonPrefix", "Expiring Soon: This contract is scheduled to end on")}{" "}
                          {activeContract.endDate
                            ? new Date(activeContract.endDate).toLocaleDateString()
                            : "—"}{" "}
                          {t("staffMember.contracts.expiringSoonSuffix", "(within 30 days). Consider drafting a renewal or amendment.")}
                        </span>
                      </div>
                    )}

                    {activeContract.isExpired && (
                      <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span className="font-medium">
                          {t("staffMember.contracts.expiredPrefix", "Expired: Contract end date (")}
                          {activeContract.endDate
                            ? new Date(activeContract.endDate).toLocaleDateString()
                            : "—"}
                          {t("staffMember.contracts.expiredSuffix", ") has passed.")}
                        </span>
                      </div>
                    )}

                    {/* Contract Terms Key Grid */}
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                      <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.effectivePeriod", "Effective Period")}
                        </span>
                        <span className="font-medium text-nx-ink text-sm">
                          {new Date(activeContract.startDate).toLocaleDateString()}
                          {" → "}
                          {activeContract.endDate
                            ? new Date(activeContract.endDate).toLocaleDateString()
                            : t("staffMember.contracts.indefinite", "Indefinite")}
                        </span>
                        {activeContract.signedDate && (
                          <span className="block text-[11px] text-nx-ink-3 mt-1">
                            {t("staffMember.contracts.signed", "Signed")}: {new Date(activeContract.signedDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.workingTerms", "Working Terms")}
                        </span>
                        <span className="font-medium text-nx-ink text-sm">
                          {activeContract.workingHoursPerWeek ?? 40} {t("staffMember.contracts.hrsPerWeek", "{count} hrs / week").replace("{count}", "").trim()}
                        </span>
                        <span className="block text-[11px] text-nx-ink-3 mt-1">
                          {t("staffMember.contracts.noticeDays", "Notice: {days} days").replace("{days}", String(activeContract.noticePeriodDays ?? 30))}
                        </span>
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.baseCompensation", "Base Compensation")}
                        </span>
                        {activeContract.baseSalary !== null && activeContract.baseSalary !== undefined ? (
                          <span className="font-mono font-medium text-nx-ink text-sm">
                            {Number(activeContract.baseSalary).toLocaleString()}{" "}
                            {activeContract.currency || "EGP"}
                          </span>
                        ) : (
                          <span className="font-medium text-nx-ink-3 flex items-center gap-1.5 text-xs">
                            <Lock className="h-3 w-3 text-nx-ink-3" />
                            {t("staffMember.contracts.confidentialRestricted", "Confidential / Restricted")}
                          </span>
                        )}
                        <span className="block text-[11px] text-nx-ink-3 mt-1">
                          {t("staffMember.contracts.role", "Role")}: {activeContract.jobTitle || "—"}
                        </span>
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.attachmentAndNotes", "Attachment & Notes")}
                        </span>
                        {activeContract.documentFileName ? (
                          <span className="font-medium text-primary flex items-center gap-1 truncate">
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            {activeContract.documentFileName}
                          </span>
                        ) : (
                          <span className="text-nx-ink-3 italic">{t("staffMember.contracts.noFileAttached", "No file attached")}</span>
                        )}
                        {activeContract.notes && (
                          <span className="block text-[11px] text-nx-ink-3 mt-1 truncate">
                            {activeContract.notes}
                          </span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })()}

              {/* All Contracts & Amendment History */}
              <Card className="border-nx-line bg-nx-surface p-6 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3">
                      {t("staffMember.contracts.contractChain", "Contract Chain & Amendment History")}
                    </h3>
                    <p className="text-xs text-nx-ink-3">
                      {t(
                        "staffMember.contracts.contractChainSubtitle",
                        "Complete contractual provenance and chronological terms for this employee."
                      )}
                    </p>
                  </div>
                  <Badge className="border-nx-line bg-nx-raised text-nx-ink font-mono text-xs">
                    {vm.contracts.length}{" "}
                    {vm.contracts.length === 1
                      ? t("staffMember.contracts.record", "Record")
                      : t("staffMember.contracts.records", "Records")}
                  </Badge>
                </div>

                {vm.contracts.length === 0 ? (
                  <p className="text-xs text-nx-ink-3 italic py-4 text-center">
                    {t("staffMember.contracts.noRecords", "No contract records found.")}
                  </p>
                ) : (
                  <div className="divide-y divide-nx-line text-xs">
                    {vm.contracts.map((c) => {
                      const getContractStatusBadge = () => {
                        switch (c.status) {
                          case "Active":
                            return (
                              <Badge className="border-success/20 bg-success/10 text-success">
                                {t("staffMember.contracts.statuses.active", "Active")}
                              </Badge>
                            );
                          case "Renewed":
                            return (
                              <Badge className="border-info/20 bg-info/10 text-info">
                                {t("staffMember.contracts.statuses.renewed", "Renewed")}
                              </Badge>
                            );
                          case "Terminated":
                            return (
                              <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                                {t("staffMember.contracts.statuses.terminated", "Terminated")}
                              </Badge>
                            );
                          case "Expired":
                            return (
                              <Badge className="border-warning/20 bg-warning/10 text-warning">
                                {t("staffMember.contracts.statuses.expired", "Expired")}
                              </Badge>
                            );
                          default:
                            return (
                              <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                                {c.status}
                              </Badge>
                            );
                        }
                      };

                      const getContractTypeLabel = (type: string) => {
                        switch (type) {
                          case "FixedTerm":
                            return t("staffMember.contracts.types.fixedTerm", "Fixed Term");
                          case "IndefiniteTerm":
                            return t("staffMember.contracts.types.indefiniteTerm", "Indefinite Term");
                          case "Probationary":
                            return t("staffMember.contracts.types.probationary", "Probationary");
                          case "Temporary":
                            return t("staffMember.contracts.types.temporary", "Temporary");
                          case "Consultancy":
                            return t("staffMember.contracts.types.consultancy", "Consultancy");
                          case "Internship":
                            return t("staffMember.contracts.types.internship", "Internship");
                          default:
                            return type;
                        }
                      };

                      return (
                        <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-nx-ink">
                                {c.contractNumber}
                              </span>
                              <Badge className="border-nx-line bg-nx-raised text-nx-ink">
                                {getContractTypeLabel(c.contractType)}
                              </Badge>
                              {getContractStatusBadge()}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-nx-ink-3">
                              <span>
                                {t("staffMember.contracts.period", "Period")}: {new Date(c.startDate).toLocaleDateString()} →{" "}
                                {c.endDate ? new Date(c.endDate).toLocaleDateString() : t("staffMember.contracts.indefinite", "Indefinite")}
                              </span>
                              {c.legalEmployerName && (
                                <span>• {t("staffMember.contracts.employer", "Employer")}: {c.legalEmployerName}</span>
                              )}
                              {c.jobTitle && (
                                <span>• {t("staffMember.contracts.role", "Role")}: {c.jobTitle}</span>
                              )}
                            </div>
                            {c.amendmentReason && (
                              <p className="text-nx-ink font-medium mt-1">
                                {t("staffMember.contracts.amendmentReason", "Amendment Reason")}: <span className="text-nx-ink-2 font-normal">{c.amendmentReason}</span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-right">
                              {c.baseSalary !== null && c.baseSalary !== undefined ? (
                                <span className="font-mono font-semibold text-nx-ink block">
                                  {Number(c.baseSalary).toLocaleString()} {c.currency || "EGP"}
                                </span>
                              ) : (
                                <span className="text-nx-ink-3 italic block">
                                  {t("staffMember.contracts.restricted", "Restricted")}
                                </span>
                              )}
                              <span className="text-[10px] text-nx-ink-3">
                                {t("staffMember.contracts.recorded", "Recorded")} {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                            </div>

                            {c.isActive && (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => vm.openRenewContract(c)}
                                  className="h-8 px-2 text-primary hover:bg-nx-raised"
                                  title={t("staffMember.contracts.renewAmend", "Renew or Amend")}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => vm.openTerminateContract(c)}
                                  className="h-8 px-2 text-destructive hover:bg-nx-raised"
                                  title={t("staffMember.contracts.terminate", "Terminate")}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* TAB 5: PERSONAL / PRIVATE DETAILS (Sprint 03) */}
      {vm.activeTab === "personal" && (
        <div
          role="tabpanel"
          id="panel-personal"
          aria-labelledby="tab-personal"
          className="space-y-6"
        >
          {/* Header Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-nx-ink flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                {t("staffMember.profile.personalTitle", "Personal & Statutory Records")}
              </h2>
              <p className="text-xs text-nx-ink-3">
                {t(
                  "staffMember.profile.personalSubtitle",
                  "Confidential personnel data, statutory Egyptian identifiers, family summary, banking coordinates, and occupational fitness."
                )}
              </p>
            </div>
            <Button
              onClick={vm.openEditPersonal}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2 shrink-0"
            >
              <Edit3 className="h-4 w-4" />
              {t("staffMember.profile.editPersonalButton", "Edit Personal Details")}
            </Button>
          </div>

          {vm.personalError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {vm.personalError}
            </div>
          )}

          {vm.isLoadingPersonal ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl bg-nx-raised" />
              <Skeleton className="h-32 w-full rounded-xl bg-nx-raised" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Demographics & Identification */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.demographicsTitle", "Demographics & Identification")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.dateOfBirth", "Date of Birth")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.dateOfBirth ? new Date(vm.personalRecord.dateOfBirth).toLocaleDateString() : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.gender", "Gender")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.gender
                        ? t(`staffMember.profile.genderOptions.${vm.personalRecord.gender}`, vm.personalRecord.gender)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.nationality", "Nationality")}</span>
                    <span className="font-medium text-nx-ink">{vm.personalRecord?.nationality || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.maritalStatus", "Marital Status")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.maritalStatus
                        ? t(`staffMember.profile.marital.${vm.personalRecord.maritalStatus}`, vm.personalRecord.maritalStatus)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.militaryStatus", "Military Status")}</span>
                    <Badge className="border-nx-line bg-nx-raised text-nx-ink">
                      {vm.personalRecord?.militaryStatus
                        ? t(`staffMember.profile.military.${vm.personalRecord.militaryStatus}`, vm.personalRecord.militaryStatus)
                        : t("staffMember.profile.military.NotApplicable", "Not Applicable")}
                    </Badge>
                  </div>
                </div>
              </Card>

              {/* Card 2: Statutory & Government Identifiers */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.statutoryTitle", "Government & Statutory Identifiers")}
                  </h3>
                  {vm.personalRecord?.isMasked && (
                    <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {t("staffMember.profile.maskedPii", "Masked PII")}
                    </Badge>
                  )}
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.nationalId", "National ID (14 digits)")}</span>
                    <span className="font-mono font-bold text-nx-ink">
                      {vm.personalRecord?.nationalId || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.socialInsuranceNumber", "Social Insurance No.")}</span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.socialInsuranceNumber || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.taxNumber", "Tax Identification Number")}</span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.taxId || "—"}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Card 3: Banking & Disbursement */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.bankingTitle", "Banking & Disbursement Coordinates")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.bankName", "Bank Name")}</span>
                    <span className="font-medium text-nx-ink">{vm.personalRecord?.bankName || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.accountNumber", "Bank Account Number")}</span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.bankAccountNumber || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.iban", "IBAN")}</span>
                    <span className="font-mono font-medium text-nx-ink">{vm.personalRecord?.iban || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.swift", "SWIFT / BIC Code")}</span>
                    <span className="font-mono text-nx-ink">{vm.personalRecord?.swiftCode || "—"}</span>
                  </div>
                </div>
              </Card>

              {/* Card 4: Emergency Contacts & Family */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.emergencyTitle", "Emergency Contact & Family Summary")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.contactName", "Contact Name")}</span>
                    <span className="font-medium text-nx-ink">{vm.personalRecord?.emergencyContactName || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.relationship", "Relationship")}</span>
                    <span className="font-medium text-nx-ink">{vm.personalRecord?.emergencyContactRelationship || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.contactPhone", "Emergency Phone")}</span>
                    <span className="font-mono text-nx-ink">{vm.personalRecord?.emergencyContactPhone || "—"}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.dependentsCount", "Dependents Count")}</span>
                    <span className="font-bold text-nx-ink">{vm.personalRecord?.dependentsCount ?? 0}</span>
                  </div>
                </div>
              </Card>

              {/* Card 5: Occupational Fitness (Full width) */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink md:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                      <HeartPulse className="h-4 w-4 text-primary" />
                      {t("staffMember.profile.occupationalTitle", "Occupational Fitness for Work")}
                    </h3>
                    <p className="text-[11px] text-nx-ink-3 mt-0.5">
                      {t("staffMember.profile.occupationalDesc", "Work readiness status only. Clinical diagnoses or medical history notes are strictly excluded.")}
                    </p>
                  </div>
                  {(() => {
                    const status = vm.personalRecord?.medicalFitnessStatus;
                    switch (status) {
                      case "Fit":
                        return <Badge className="border-success/20 bg-success/10 text-success">{t("staffMember.profile.fitnessStatusOptions.Fit", "Fit for Duty")}</Badge>;
                      case "FitWithRestrictions":
                        return <Badge className="border-warning/20 bg-warning/10 text-warning">{t("staffMember.profile.fitnessStatusOptions.FitWithRestrictions", "Fit with Restrictions")}</Badge>;
                      case "Unfit":
                        return <Badge className="border-destructive/20 bg-destructive/10 text-destructive">{t("staffMember.profile.fitnessStatusOptions.Unfit", "Unfit for Duty")}</Badge>;
                      case "UnderReview":
                        return <Badge className="border-info/20 bg-info/10 text-info">{t("staffMember.profile.fitnessStatusOptions.UnderReview", "Under Review")}</Badge>;
                      default:
                        return <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">{t("staffMember.profile.fitnessStatusOptions.NotSpecified", "Not Specified")}</Badge>;
                    }
                  })()}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-nx-line">
                  <div>
                    <span className="text-nx-ink-3 block mb-1">
                      {t("staffMember.profile.fitnessCertExpiry", "Fitness Certificate Expiry Date")}
                    </span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.medicalCertificateExpiryDate
                        ? new Date(vm.personalRecord.medicalCertificateExpiryDate).toLocaleDateString()
                        : t("staffMember.profile.noCertRecorded", "No Certificate Recorded")}
                    </span>
                  </div>
                  <div>
                    <span className="text-nx-ink-3 block mb-1">
                      {t("staffMember.profile.occupationalRestrictions", "Occupational Restrictions")}
                    </span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.medicalRestrictions || t("staffMember.profile.noneRecorded", "None recorded")}
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: EMPLOYEE DOCUMENTS (Sprint 03) */}
      {vm.activeTab === "documents" && (
        <div
          role="tabpanel"
          id="panel-documents"
          aria-labelledby="tab-documents"
          className="space-y-6"
        >
          {/* Header Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-nx-ink flex items-center gap-2">
                <FolderArchive className="h-5 w-5 text-primary" />
                {t("staffMember.documentsSection.title", "Employee Documents & Attachments")}
              </h2>
              <p className="text-xs text-nx-ink-3">
                {t(
                  "staffMember.documentsSection.subtitle",
                  "Classified personnel files, verification certificates, and statutory records."
                )}
              </p>
            </div>
            <Button
              onClick={vm.openUploadDoc}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2 shrink-0"
            >
              <Upload className="h-4 w-4" />
              {t("staffMember.documentsSection.uploadDocument", "Upload Document")}
            </Button>
          </div>

          {vm.documentsError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {vm.documentsError}
            </div>
          )}

          {vm.isLoadingDocuments ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full rounded-xl bg-nx-raised" />
              <Skeleton className="h-24 w-full rounded-xl bg-nx-raised" />
            </div>
          ) : vm.documents.length === 0 ? (
            <Card className="border-nx-line bg-nx-surface p-8 text-center text-nx-ink">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised">
                <FolderArchive className="h-6 w-6 text-nx-ink-3" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-nx-ink">
                {t("staffMember.documentsSection.noDocuments", "No Documents Attached")}
              </h3>
              <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
                {t(
                  "staffMember.documentsSection.noDocumentsDesc",
                  "No classified records or credentials have been uploaded for this employee yet."
                )}
              </p>
              <Button
                onClick={vm.openUploadDoc}
                className="mt-4 bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2"
              >
                <Upload className="h-4 w-4" />
                {t("staffMember.documentsSection.uploadFirst", "Upload First Document")}
              </Button>
            </Card>
          ) : (
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <div className="divide-y divide-nx-line text-xs">
                {vm.documents.map((doc) => (
                  <div key={doc.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-nx-ink">{doc.title}</span>
                        <Badge className="border-primary/20 bg-primary/10 text-primary">
                          {doc.documentType}
                        </Badge>
                        {doc.isConfidential && (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px] flex items-center gap-1">
                            <Lock className="h-2.5 w-2.5" /> {t("staffMember.documentsSection.confidential", "Confidential")}
                          </Badge>
                        )}
                        {doc.isExpired && (
                          <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                            {t("staffMember.documentsSection.expired", "Expired")}
                          </Badge>
                        )}
                        {doc.expiringSoon && !doc.isExpired && (
                          <Badge className="border-warning/20 bg-warning/10 text-warning">
                            {t("staffMember.documentsSection.expiringSoon", "Expiring Soon")}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-nx-ink-3 text-[11px]">
                        <span>{t("staffMember.documentsSection.fileLabel", "File")}: {doc.fileName}</span>
                        {doc.fileSize && <span>• {(doc.fileSize / 1024).toFixed(0)} KB</span>}
                        {doc.issueDate && <span>• {t("staffMember.documentsSection.issuedLabel", "Issued")}: {new Date(doc.issueDate).toLocaleDateString()}</span>}
                        {doc.expiryDate && <span>• {t("staffMember.documentsSection.expiresLabel", "Expires")}: {new Date(doc.expiryDate).toLocaleDateString()}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => vm.handleDownloadDocument(doc)}
                        className="h-8 px-2 text-primary hover:bg-nx-raised gap-1"
                        title={t("staffMember.documentsSection.download", "Download")}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t("staffMember.documentsSection.download", "Download")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => vm.handleDeleteDocument(doc.id)}
                        className="h-8 px-2 text-destructive hover:bg-nx-raised"
                        title={t("staffMember.documentsSection.delete", "Delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 7: LEAVES & TIME OFF (Phase 04 Sprint 02) */}
      {vm.activeTab === "leaves" && (
        <div
          role="tabpanel"
          id="panel-leaves"
          aria-labelledby="tab-leaves"
          className="space-y-6"
        >
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-nx-ink">
                {t("staffMember.leavesSection.title", "Leave Entitlement & Requests")}
              </h2>
              <p className="text-xs text-nx-ink-3">
                {t("staffMember.leavesSection.subtitle", "Monitor annual leave balance, tracked usage, and request lifecycle.")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={vm.loadLeaves}
                disabled={vm.isLoadingLeaves}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-1.5"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${vm.isLoadingLeaves ? "animate-spin" : ""}`} />
                {t("staffMember.leavesSection.refresh", "Refresh")}
              </Button>
              <Button
                size="sm"
                onClick={() => vm.setIsSubmitLeaveOpen(true)}
                className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-1.5"
              >
                <Plus className="h-4 w-4" />
                {t("staffMember.leavesSection.requestLeave", "Request Leave")}
              </Button>
            </div>
          </div>

          {vm.leaveError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.leaveError}</span>
            </div>
          )}

          {/* Balance Summary Cards */}
          {vm.leaveBalance ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("staffMember.leavesSection.year", "Year")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">{vm.leaveBalance.year}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.calendarPeriod", "Calendar Period")}
                </span>
              </Card>
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("staffMember.leavesSection.entitled", "Entitled")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">{vm.leaveBalance.entitledDays} {t("staffMember.leavesSection.daysCount", "d")}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.annualQuota", "Annual Quota")}
                </span>
              </Card>
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("staffMember.leavesSection.carriedOver", "Carried Over")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">{vm.leaveBalance.carriedOverDays} {t("staffMember.leavesSection.daysCount", "d")}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.priorYearRoll", "Prior Year Roll")}
                </span>
              </Card>
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("staffMember.leavesSection.adjusted", "Adjusted")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-nx-ink">{vm.leaveBalance.adjustedDays} {t("staffMember.leavesSection.daysCount", "d")}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.manualAdjustments", "Manual Adjustments")}
                </span>
              </Card>
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
                  {t("staffMember.leavesSection.taken", "Taken")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-warning">{vm.leaveBalance.usedDays} {t("staffMember.leavesSection.daysCount", "d")}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.approvedAndDeducted", "Approved & Deducted")}
                </span>
              </Card>
              <Card className="border-nx-line bg-nx-surface p-4 text-nx-ink border-primary/30">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  {t("staffMember.leavesSection.remaining", "Remaining")}
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-primary">{vm.leaveBalance.remainingDays} {t("staffMember.leavesSection.daysCount", "d")}</p>
                <span className="text-[10px] text-nx-ink-3">
                  {t("staffMember.leavesSection.availableBalance", "Available Balance")}
                </span>
              </Card>
            </div>
          ) : (
            <Card className="border-nx-line bg-nx-surface p-6 text-center text-nx-ink">
              <Calendar className="h-8 w-8 text-nx-ink-3 mx-auto mb-2" />
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("staffMember.leavesSection.noBalanceTitle", "No Active Leave Balance Recorded")}
              </h3>
              <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
                {t("staffMember.leavesSection.noBalanceDesc", "No leave balance has been initialized for this employee for {year}. Balances can be initialized in the Leave Management module.").replace("{year}", String(new Date().getFullYear()))}
              </p>
            </Card>
          )}

          {/* Leave Requests Table */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
              {t("staffMember.leavesSection.leaveRequests", "Leave Requests")}
            </h3>

            {vm.leaveRequests.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-xs text-nx-ink-3">
                  {t("staffMember.leavesSection.noLeaveRequests", "No leave requests submitted for this employee yet.")}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-nx-line text-nx-ink-3 uppercase text-[10px]">
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colType", "Type")}</th>
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colPeriod", "Period")}</th>
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colDays", "Days")}</th>
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colStatus", "Status")}</th>
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colReason", "Reason")}</th>
                      <th className="py-2.5 px-3">{t("staffMember.leavesSection.colSubmitted", "Submitted")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-nx-line">
                    {vm.leaveRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-nx-raised/40 transition-colors">
                        <td className="py-2.5 px-3 font-medium text-nx-ink">
                          {req.leaveTypeName}
                        </td>
                        <td className="py-2.5 px-3 text-nx-ink font-mono text-[11px]">
                          {new Date(req.startDate).toLocaleDateString()} → {new Date(req.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-nx-ink">
                          {req.totalDays} {t("staffMember.leavesSection.daysCount", "d")}
                        </td>
                        <td className="py-2.5 px-3">
                          {req.isPending && (
                            <Badge className="border-warning/20 bg-warning/10 text-warning">
                              {t("staffMember.leavesSection.statusPending", "Pending")}
                            </Badge>
                          )}
                          {req.isApproved && (
                            <Badge className="border-success/20 bg-success/10 text-success">
                              {t("staffMember.leavesSection.statusApproved", "Approved")}
                            </Badge>
                          )}
                          {req.isRejected && (
                            <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                              {t("staffMember.leavesSection.statusRejected", "Rejected")}
                            </Badge>
                          )}
                          {req.isCancelled && (
                            <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                              {t("staffMember.leavesSection.statusCancelled", "Cancelled")}
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-nx-ink-2 max-w-xs truncate" title={req.reason}>
                          {req.reason || "—"}
                        </td>
                        <td className="py-2.5 px-3 text-nx-ink-3 font-mono text-[11px]">
                          {new Date(req.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* TAB 8: COMPENSATION (Phase 05 Sprint 01 & 02) */}
      {vm.activeTab === "compensation" && (
        <div
          role="tabpanel"
          id="panel-compensation"
          aria-labelledby="tab-compensation"
        >
          <CompensationTab
            summary={vm.compensationSummary}
            componentsSummary={vm.compensationComponentsSummary}
            isLoading={vm.isLoadingCompensation || vm.isLoadingComponents}
            canManage={canManageCompensation}
            canViewSalary={true}
            canManageComponents={canManageComponents}
            staffMemberId={id}
            contracts={vm.contracts.map((c) => ({ id: c.id, contractNumber: c.contractNumber }))}
            onRegisterRate={vm.registerCompensationRate}
            onCreateComponent={vm.createCompensationComponent}
            onUpdateComponent={vm.updateCompensationComponent}
            onReviseComponent={vm.reviseCompensationComponent}
            onCancelComponent={vm.cancelCompensationComponent}
            onRefresh={async () => {
              await Promise.all([vm.loadCompensation(), vm.loadCompensationComponents()]);
            }}
          />
        </div>
      )}

      {/* 5. Edit Employee Modal */}
      <Dialog open={vm.isEditOpen} onOpenChange={vm.setIsEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink">
              {t("staffMember.profile.editProfileModalTitle", "Edit Employee Profile")}
            </DialogTitle>
          </DialogHeader>

          {vm.saveError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.saveError}</span>
            </div>
          )}

          <form onSubmit={vm.handleSave} className="space-y-4">
            <div>
              <Label htmlFor="edit-full-name" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.fullLegalNameLabel", "Full Legal Name")} *
              </Label>
              <Input
                id="edit-full-name"
                value={vm.formData.fullName}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, fullName: e.target.value }))
                }
                placeholder="e.g. أحمد محمد عبد الرحمن السيد / Layla Haddad"
                required
                dir="auto"
                maxLength={300}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-email" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.workEmail", "Work Email")}
                </Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={vm.formData.email}
                  onChange={(e) =>
                    vm.setFormData((prev) => ({ ...prev, email: e.target.value }))
                  }
                  placeholder="name@company.com"
                  dir="ltr"
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink text-left"
                />
              </div>
              <div>
                <Label htmlFor="edit-phone" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.phone", "Phone Number")}
                </Label>
                <div className="mt-1">
                  <PhoneInput
                    id="edit-phone"
                    defaultCountry="EG"
                    value={vm.formData.phone}
                    onChange={(val) =>
                      vm.setFormData((prev) => ({ ...prev, phone: val }))
                    }
                    placeholder="+20 100 000 0000"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="edit-hire-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.hireDate", "Hire Date")}
              </Label>
              <Input
                id="edit-hire-date"
                type="date"
                value={vm.formData.hireDate}
                onChange={(e) =>
                  vm.setFormData((prev) => ({ ...prev, hireDate: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.homeBranchLabel", "Home Branch")}
                </Label>
                <Select
                  value={vm.formData.homeBranchId}
                  onValueChange={vm.handleBranchChange}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectBranch", "Select Branch")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.primaryDepartmentLabel", "Primary Department")}
                </Label>
                <Select
                  value={vm.formData.homeBranchId ? vm.formData.primaryDepartmentId || "__none__" : ""}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({
                      ...prev,
                      primaryDepartmentId: val === "__none__" ? "" : val,
                      additionalDepartmentIds:
                        val === "__none__"
                          ? prev.additionalDepartmentIds
                          : prev.additionalDepartmentIds.filter((deptId) => deptId !== val),
                    }))
                  }
                  disabled={!vm.formData.homeBranchId}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue
                      placeholder={
                        vm.formData.homeBranchId
                          ? t("staffMember.profile.selectDepartment", "Select Department")
                          : t("staffMember.profile.selectBranchFirst", "Select Branch first")
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="__none__">
                      {t("staffMember.profile.noneUnassigned", "None / Unassigned")}
                    </SelectItem>
                    {vm.departments.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {language === "ar"
                          ? d.nameAr || d.nameEn || d.name
                          : d.nameEn || d.name || d.nameAr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Additional Supporting Departments */}
            {vm.departments.length > 0 && (
              <div>
                <Label className="text-xs font-medium text-nx-ink-2 block mb-1">
                  {t("staffMember.profile.additionalDepartmentsLabel", "Additional Departments in Home Branch")}
                </Label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 rounded-lg border border-nx-line p-2">
                  {vm.departments
                    .filter((d) => d.id !== vm.formData.primaryDepartmentId)
                    .map((dept) => {
                      const checked = vm.formData.additionalDepartmentIds.includes(dept.id);
                      return (
                        <div
                          key={dept.id}
                          className="flex items-center gap-2 text-xs text-nx-ink hover:bg-nx-raised/40 p-1 rounded"
                        >
                          <Checkbox
                            id={`dept-${dept.id}`}
                            checked={checked}
                            onCheckedChange={() =>
                              vm.handleAdditionalDepartmentToggle(dept.id)
                            }
                          />
                          <Label htmlFor={`dept-${dept.id}`} className="cursor-pointer font-normal text-nx-ink">
                            {language === "ar"
                              ? dept.nameAr || dept.nameEn || dept.name
                              : dept.nameEn || dept.name || dept.nameAr}
                          </Label>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobPositionLabel", "Job Position")}
                </Label>
                <Select
                  value={vm.formData.jobDefinitionId}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, jobDefinitionId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectPosition", "Select Position")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobDefinitions.map((j) => (
                      <SelectItem key={j.id} value={j.id}>
                        {j.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.jobGradeLabel", "Job Grade")}
                </Label>
                <Select
                  value={vm.formData.jobGradeId}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, jobGradeId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectGrade", "Select Grade")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobGrades.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.directManagerLabel", "Direct Manager")}
                </Label>
                <Select
                  value={vm.formData.directManagerId}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, directManagerId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectManager", "Select Manager")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.managers.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.status", "Status")}
                </Label>
                <Select
                  value={vm.formData.status}
                  onValueChange={(val) =>
                    vm.setFormData((prev) => ({ ...prev, status: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.status", "Status")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Active">{t("staffMember.status.active", "Active")}</SelectItem>
                    <SelectItem value="OnLeave">{t("staffMember.status.onLeave", "On Leave")}</SelectItem>
                    <SelectItem value="Inactive">{t("staffMember.status.inactive", "Inactive")}</SelectItem>
                    <SelectItem value="Terminated">{t("staffMember.status.terminated", "Terminated")}</SelectItem>
                    {vm.formData.status === "Ended" && (
                      <SelectItem value="Ended" disabled>
                        {t("staffMember.status.ended", "Ended")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => vm.setIsEditOpen(false)}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi"
              >
                {t("staffMember.profile.cancel", "Cancel")}
              </Button>
              <Button
                type="submit"
                disabled={vm.isSaving}
                className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
              >
                {vm.isSaving
                  ? t("staffMember.profile.saving", "Saving...")
                  : t("staffMember.profile.saveChanges", "Save Changes")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* 6. Transfer Employee Modal */}
      <Dialog open={vm.isTransferOpen} onOpenChange={vm.setIsTransferOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              {t("staffMember.profile.transferModalTitle", "Transfer Employee Branch & Departments")}
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.targetHomeBranch", "Target Home Branch")} *
              </Label>
              <Select
                value={vm.transferForm.newHomeBranchId}
                onValueChange={(val) =>
                  vm.setTransferForm((prev) => ({
                    ...prev,
                    newHomeBranchId: val,
                    newPrimaryDepartmentId: "",
                    newAdditionalDepartmentIds: [],
                  }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue
                    placeholder={t(
                      "staffMember.profile.selectDestinationBranch",
                      "Select Destination Branch"
                    )}
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {vm.branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.targetPrimaryDepartment", "Target Primary Department")}
              </Label>
              <Select
                value={
                  vm.transferForm.newHomeBranchId
                    ? vm.transferForm.newPrimaryDepartmentId || "__none__"
                    : ""
                }
                onValueChange={(val) =>
                  vm.setTransferForm((prev) => ({
                    ...prev,
                    newPrimaryDepartmentId: val === "__none__" ? "" : val,
                    newAdditionalDepartmentIds:
                      val === "__none__"
                        ? prev.newAdditionalDepartmentIds
                        : prev.newAdditionalDepartmentIds.filter((deptId) => deptId !== val),
                  }))
                }
                disabled={!vm.transferForm.newHomeBranchId}
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue
                    placeholder={
                      vm.transferForm.newHomeBranchId
                        ? t(
                            "staffMember.profile.selectPrimaryDepartment",
                            "Select Primary Department"
                          )
                        : t("staffMember.profile.selectBranchFirst", "Select Branch first")
                    }
                  />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="__none__">
                    {t("staffMember.profile.noneUnassigned", "None / Unassigned")}
                  </SelectItem>
                  {vm.transferDepartments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {language === "ar"
                        ? d.nameAr || d.nameEn || d.name
                        : d.nameEn || d.name || d.nameAr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {vm.transferDepartments.length > 0 && (
              <div>
                <Label className="text-xs font-medium text-nx-ink-2 block mb-1">
                  {t(
                    "staffMember.profile.transferSupportingDepartments",
                    "Target Supporting Departments"
                  )}
                </Label>
                <div className="max-h-32 overflow-y-auto space-y-1.5 rounded-lg border border-nx-line p-2">
                  {vm.transferDepartments
                    .filter((d) => d.id !== vm.transferForm.newPrimaryDepartmentId)
                    .map((dept) => {
                      const checked = vm.transferForm.newAdditionalDepartmentIds.includes(dept.id);
                      return (
                        <div
                          key={dept.id}
                          className="flex items-center gap-2 text-xs text-nx-ink hover:bg-nx-raised/40 p-1 rounded"
                        >
                          <Checkbox
                            id={`transfer-dept-${dept.id}`}
                            checked={checked}
                            onCheckedChange={() =>
                              vm.handleTransferAdditionalDepartmentToggle(dept.id)
                            }
                          />
                          <Label
                            htmlFor={`transfer-dept-${dept.id}`}
                            className="cursor-pointer font-normal text-nx-ink"
                          >
                            {language === "ar"
                              ? dept.nameAr || dept.nameEn || dept.name
                              : dept.nameEn || dept.name || dept.nameAr}
                          </Label>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="transfer-effective-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.transferEffectiveDate", "Effective Date")} *
                </Label>
                <Input
                  id="transfer-effective-date"
                  type="date"
                  value={vm.transferForm.effectiveDate}
                  onChange={(e) =>
                    vm.setTransferForm((prev) => ({ ...prev, effectiveDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="transfer-reason" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.profile.reason", "Reason")}
                </Label>
                <Input
                  id="transfer-reason"
                  placeholder={t(
                    "staffMember.profile.transferReasonPlaceholder",
                    "e.g. Operational Relocation"
                  )}
                  value={vm.transferForm.reason}
                  onChange={(e) =>
                    vm.setTransferForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="transfer-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.transferNotes", "Administrative Notes")}
              </Label>
              <Input
                id="transfer-notes"
                placeholder={t(
                  "staffMember.profile.transferNotesPlaceholder",
                  "Additional details..."
                )}
                value={vm.transferForm.notes}
                onChange={(e) =>
                  vm.setTransferForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTransferOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.profile.cancel", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction || !vm.transferForm.newHomeBranchId}
              onClick={vm.handleExecuteTransfer}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingAction
                ? t("staffMember.profile.transferProcessing", "Processing...")
                : t("staffMember.profile.confirmTransfer", "Confirm Transfer")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 7. Change Job / Role Modal */}
      <Dialog open={vm.isJobChangeOpen} onOpenChange={vm.setIsJobChangeOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Award className="h-5 w-5 text-primary" />
              Change Job Definition, Grade, or Title
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="job-change-title" className="text-xs font-medium text-nx-ink-2">New Job Title</Label>
              <Input
                id="job-change-title"
                placeholder={employee.jobTitle || "Job Title"}
                value={vm.jobChangeForm.newJobTitle}
                onChange={(e) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, newJobTitle: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-nx-ink-2">Job Definition</Label>
                <Select
                  value={vm.jobChangeForm.newJobDefinitionId}
                  onValueChange={(val) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, newJobDefinitionId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder="Select Job" />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobDefinitions.map((j) => (
                      <SelectItem key={j.id} value={j.id}>
                        {j.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-medium text-nx-ink-2">Job Grade</Label>
                <Select
                  value={vm.jobChangeForm.newJobGradeId}
                  onValueChange={(val) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, newJobGradeId: val }))
                  }
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder="Select Grade" />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    {vm.jobGrades.map((g) => (
                      <SelectItem key={g.id} value={g.id}>
                        {g.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-2 py-1">
              <Checkbox
                id="is-promotion"
                checked={vm.jobChangeForm.isPromotion}
                onCheckedChange={(checked) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, isPromotion: !!checked }))
                }
              />
              <Label htmlFor="is-promotion" className="text-xs font-medium text-nx-ink cursor-pointer">
                Classify as Official Promotion Event
              </Label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="job-effective-date" className="text-xs font-medium text-nx-ink-2">Effective Date *</Label>
                <Input
                  id="job-effective-date"
                  type="date"
                  value={vm.jobChangeForm.effectiveDate}
                  onChange={(e) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, effectiveDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="job-change-reason" className="text-xs font-medium text-nx-ink-2">Reason</Label>
                <Input
                  id="job-change-reason"
                  placeholder="e.g. Annual Appraisal / Promotion"
                  value={vm.jobChangeForm.reason}
                  onChange={(e) =>
                    vm.setJobChangeForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="job-change-notes" className="text-xs font-medium text-nx-ink-2">Notes</Label>
              <Input
                id="job-change-notes"
                placeholder="Details..."
                value={vm.jobChangeForm.notes}
                onChange={(e) =>
                  vm.setJobChangeForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsJobChangeOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteJobChange}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingAction ? "Processing..." : "Update Position"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 8. Change Manager Modal */}
      <Dialog open={vm.isManagerChangeOpen} onOpenChange={vm.setIsManagerChangeOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              Change Direct Manager
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">New Direct Manager</Label>
              <Select
                value={vm.managerChangeForm.newDirectManagerId}
                onValueChange={(val) =>
                  vm.setManagerChangeForm((prev) => ({ ...prev, newDirectManagerId: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder="Select Manager (or None)" />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  {vm.managers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="mgr-effective-date" className="text-xs font-medium text-nx-ink-2">Effective Date *</Label>
                <Input
                  id="mgr-effective-date"
                  type="date"
                  value={vm.managerChangeForm.effectiveDate}
                  onChange={(e) =>
                    vm.setManagerChangeForm((prev) => ({ ...prev, effectiveDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="mgr-change-reason" className="text-xs font-medium text-nx-ink-2">Reason</Label>
                <Input
                  id="mgr-change-reason"
                  placeholder="e.g. Reorganization"
                  value={vm.managerChangeForm.reason}
                  onChange={(e) =>
                    vm.setManagerChangeForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="mgr-change-notes" className="text-xs font-medium text-nx-ink-2">Notes</Label>
              <Input
                id="mgr-change-notes"
                placeholder="Details..."
                value={vm.managerChangeForm.notes}
                onChange={(e) =>
                  vm.setManagerChangeForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsManagerChangeOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteManagerChange}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingAction ? "Processing..." : "Assign Manager"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 9. Evaluate Probation Modal */}
      <Dialog open={vm.isProbationOpen} onOpenChange={vm.setIsProbationOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Evaluate Probation Outcome
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-nx-ink-2">Evaluation Outcome *</Label>
              <Select
                value={vm.probationForm.outcome}
                onValueChange={(val: "Passed" | "Extended" | "Failed") =>
                  vm.setProbationForm((prev) => ({ ...prev, outcome: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder="Select Outcome" />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Passed">Passed (Confirmed Employment)</SelectItem>
                  <SelectItem value="Extended">Extended (Extend Evaluation Window)</SelectItem>
                  <SelectItem value="Failed">Failed (Probation Ended)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {vm.probationForm.outcome === "Extended" && (
              <div>
                <Label htmlFor="probation-extended-date" className="text-xs font-medium text-nx-ink-2">New Probation End Date *</Label>
                <Input
                  id="probation-extended-date"
                  type="date"
                  value={vm.probationForm.newProbationEndDate}
                  onChange={(e) =>
                    vm.setProbationForm((prev) => ({ ...prev, newProbationEndDate: e.target.value }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            )}

            <div>
              <Label htmlFor="probation-notes" className="text-xs font-medium text-nx-ink-2">Evaluation Notes & Justification</Label>
              <Input
                id="probation-notes"
                placeholder="Review summary..."
                value={vm.probationForm.notes}
                onChange={(e) =>
                  vm.setProbationForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsProbationOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction}
              onClick={vm.handleExecuteProbation}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingAction ? "Processing..." : "Save Evaluation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 10. Terminate Employment Modal */}
      <Dialog open={vm.isTerminateOpen} onOpenChange={vm.setIsTerminateOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
              <UserX className="h-5 w-5 text-destructive" />
              Terminate Employment
            </DialogTitle>
          </DialogHeader>

          {vm.actionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.actionError}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <Label htmlFor="terminate-date" className="text-xs font-medium text-nx-ink-2">Termination Date *</Label>
              <Input
                id="terminate-date"
                type="date"
                value={vm.terminateForm.endDate}
                onChange={(e) =>
                  vm.setTerminateForm((prev) => ({ ...prev, endDate: e.target.value }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label className="text-xs font-medium text-nx-ink-2">Termination Reason *</Label>
              <Select
                value={vm.terminateForm.terminationReason}
                onValueChange={(val) =>
                  vm.setTerminateForm((prev) => ({ ...prev, terminationReason: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder="Select Reason" />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Resignation">Resignation</SelectItem>
                  <SelectItem value="End of Contract">End of Contract</SelectItem>
                  <SelectItem value="Mutual Agreement">Mutual Agreement</SelectItem>
                  <SelectItem value="Dismissal">Dismissal</SelectItem>
                  <SelectItem value="Probation Failure">Probation Failure</SelectItem>
                  <SelectItem value="Retirement">Retirement</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="terminate-notes" className="text-xs font-medium text-nx-ink-2">Termination Notes</Label>
              <Input
                id="terminate-notes"
                placeholder="Exit documentation, handover notes..."
                value={vm.terminateForm.terminationNotes}
                onChange={(e) =>
                  vm.setTerminateForm((prev) => ({ ...prev, terminationNotes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTerminateOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingAction || !vm.terminateForm.endDate}
              onClick={vm.handleExecuteTerminate}
              className="bg-destructive text-white hover:bg-destructive/90 font-medium"
            >
              {vm.isSubmittingAction ? "Processing..." : "Confirm Termination"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── CONTRACT ACTION DIALOGS ────────────────────────────── */}

      {/* 1. Create Contract Modal */}
      <Dialog open={vm.isCreateContractOpen} onOpenChange={vm.setIsCreateContractOpen}>
        <DialogContent className="max-w-2xl border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              {t("staffMember.contracts.createTitle", "Create Employment Contract")}
            </DialogTitle>
          </DialogHeader>

          {vm.contractActionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.contractActionError}</span>
            </div>
          )}

          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contract-type" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.contractType", "Contract Type")} *
                </Label>
                <Select
                  value={vm.createContractForm.contractType}
                  onValueChange={(val: any) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, contractType: val }))
                  }
                >
                  <SelectTrigger id="contract-type" className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="FixedTerm">{t("staffMember.contracts.types.fixedTerm", "Fixed Term")}</SelectItem>
                    <SelectItem value="IndefiniteTerm">{t("staffMember.contracts.types.indefiniteTerm", "Indefinite Term")}</SelectItem>
                    <SelectItem value="Probationary">{t("staffMember.contracts.types.probationary", "Probationary")}</SelectItem>
                    <SelectItem value="Temporary">{t("staffMember.contracts.types.temporary", "Temporary")}</SelectItem>
                    <SelectItem value="Consultancy">{t("staffMember.contracts.types.consultancy", "Consultancy")}</SelectItem>
                    <SelectItem value="Internship">{t("staffMember.contracts.types.internship", "Internship")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="contract-number" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.newContractNumberOptional", "Contract Number (Optional)")}
                </Label>
                <Input
                  id="contract-number"
                  placeholder="Auto-generated if left blank"
                  value={vm.createContractForm.contractNumber}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, contractNumber: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="contract-start" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.startDate", "Start Date")} *
                </Label>
                <Input
                  id="contract-start"
                  type="date"
                  value={vm.createContractForm.startDate}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-end" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.endDate", "End Date")} {vm.createContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
                </Label>
                <Input
                  id="contract-end"
                  type="date"
                  value={vm.createContractForm.endDate}
                  disabled={vm.createContractForm.contractType === "IndefiniteTerm"}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-signed" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.signedDate", "Signed Date")}
                </Label>
                <Input
                  id="contract-signed"
                  type="date"
                  value={vm.createContractForm.signedDate}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, signedDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contract-employer" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.legalEmployer", "Legal Employer Entity")}
                </Label>
                <Input
                  id="contract-employer"
                  placeholder="e.g. SCRIPE Sports Academy LLC"
                  value={vm.createContractForm.legalEmployerName}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, legalEmployerName: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-role" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.jobTitle", "Contractual Job Title")}
                </Label>
                <Input
                  id="contract-role"
                  placeholder="e.g. Senior Football Coach"
                  value={vm.createContractForm.jobTitle}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, jobTitle: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="contract-hours" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.workingHours", "Working Hours / Wk")}
                </Label>
                <Input
                  id="contract-hours"
                  type="number"
                  min={1}
                  max={80}
                  value={vm.createContractForm.workingHoursPerWeek}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({
                      ...prev,
                      workingHoursPerWeek: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-notice" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.noticePeriod", "Notice Period (Days)")}
                </Label>
                <Input
                  id="contract-notice"
                  type="number"
                  min={0}
                  value={vm.createContractForm.noticePeriodDays}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({
                      ...prev,
                      noticePeriodDays: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-salary" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.baseSalary", "Base Salary")}
                </Label>
                <Input
                  id="contract-salary"
                  type="number"
                  step="0.01"
                  min={0.01}
                  dir="ltr"
                  placeholder="e.g. 25000"
                  value={vm.createContractForm.baseSalary}
                  onChange={(e) =>
                    vm.setCreateContractForm((prev) => ({
                      ...prev,
                      baseSalary: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="contract-currency" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.currency", "Currency")}
                </Label>
                <Select
                  value={vm.createContractForm.currency}
                  onValueChange={(val) =>
                    vm.setCreateContractForm((prev) => ({ ...prev, currency: val }))
                  }
                >
                  <SelectTrigger id="contract-currency" className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="EGP">EGP</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="SAR">SAR</SelectItem>
                    <SelectItem value="AED">AED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="contract-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.notes", "Special Conditions & Notes")}
              </Label>
              <Input
                id="contract-notes"
                placeholder="Discretionary benefits, travel stipends, or IP terms..."
                value={vm.createContractForm.notes}
                onChange={(e) =>
                  vm.setCreateContractForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsCreateContractOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingContract || !vm.createContractForm.startDate}
              onClick={vm.handleCreateContract}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingContract ? "..." : t("staffMember.contracts.newContract", "Create Contract")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2. Renew / Amend Contract Modal */}
      <Dialog open={vm.isRenewContractOpen} onOpenChange={vm.setIsRenewContractOpen}>
        <DialogContent className="max-w-2xl border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <RefreshCw className="h-5 w-5 text-primary" />
              {t("staffMember.contracts.renewTitle", "Renew / Amend Employment Contract")}
            </DialogTitle>
          </DialogHeader>

          {vm.contractActionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.contractActionError}</span>
            </div>
          )}

          {vm.selectedContract && (
            <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3 text-xs space-y-1">
              <span className="font-semibold text-nx-ink block">{t("staffMember.contracts.priorAgreement", "Prior Agreement Being Renewed:")}</span>
              <div className="flex flex-wrap gap-x-4 text-nx-ink-2">
                <span>{t("staffMember.contracts.fields.contractNumber", "Contract")}: <strong className="text-nx-ink">{vm.selectedContract.contractNumber}</strong></span>
                <span>{t("staffMember.contracts.fields.contractType", "Type")}: {vm.selectedContract.contractType}</span>
                <span>{t("staffMember.contracts.priorEnd", "Prior End")}: {vm.selectedContract.endDate ? new Date(vm.selectedContract.endDate).toLocaleDateString() : t("staffMember.contracts.indefinite", "Indefinite")}</span>
              </div>
            </div>
          )}

          <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
            <div>
              <Label htmlFor="renew-reason" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.amendmentReason", "Amendment / Renewal Reason")} *
              </Label>
              <Input
                id="renew-reason"
                placeholder="e.g. Annual contract extension with merit compensation adjustment"
                value={vm.renewContractForm.amendmentReason}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({ ...prev, amendmentReason: e.target.value }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="renew-type" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.contractType", "Contract Type")} *
                </Label>
                <Select
                  value={vm.renewContractForm.contractType}
                  onValueChange={(val: any) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, contractType: val }))
                  }
                >
                  <SelectTrigger id="renew-type" className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="FixedTerm">{t("staffMember.contracts.types.fixedTerm", "Fixed Term")}</SelectItem>
                    <SelectItem value="IndefiniteTerm">{t("staffMember.contracts.types.indefiniteTerm", "Indefinite Term")}</SelectItem>
                    <SelectItem value="Probationary">{t("staffMember.contracts.types.probationary", "Probationary")}</SelectItem>
                    <SelectItem value="Temporary">{t("staffMember.contracts.types.temporary", "Temporary")}</SelectItem>
                    <SelectItem value="Consultancy">{t("staffMember.contracts.types.consultancy", "Consultancy")}</SelectItem>
                    <SelectItem value="Internship">{t("staffMember.contracts.types.internship", "Internship")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="renew-number" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.newContractNumberOptional", "New Contract Number (Optional)")}
                </Label>
                <Input
                  id="renew-number"
                  placeholder="Auto-generated if left blank"
                  value={vm.renewContractForm.contractNumber}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, contractNumber: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="renew-start" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.startDate", "New Start Date")} *
                </Label>
                <Input
                  id="renew-start"
                  type="date"
                  value={vm.renewContractForm.startDate}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, startDate: e.target.value }))
                  }
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-end" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.endDate", "New End Date")} {vm.renewContractForm.contractType === "IndefiniteTerm" ? "(N/A)" : "*"}
                </Label>
                <Input
                  id="renew-end"
                  type="date"
                  value={vm.renewContractForm.endDate}
                  disabled={vm.renewContractForm.contractType === "IndefiniteTerm"}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-signed" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.signedDate", "Signed Date")}
                </Label>
                <Input
                  id="renew-signed"
                  type="date"
                  value={vm.renewContractForm.signedDate}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, signedDate: e.target.value }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="renew-salary" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.baseSalary", "Updated Base Salary")}
                </Label>
                <Input
                  id="renew-salary"
                  type="number"
                  step="0.01"
                  min={0.01}
                  dir="ltr"
                  placeholder="e.g. 28000"
                  value={vm.renewContractForm.baseSalary}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({
                      ...prev,
                      baseSalary: e.target.value === "" ? "" : Number(e.target.value),
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-currency" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.currency", "Currency")}
                </Label>
                <Select
                  value={vm.renewContractForm.currency}
                  onValueChange={(val) =>
                    vm.setRenewContractForm((prev) => ({ ...prev, currency: val }))
                  }
                >
                  <SelectTrigger id="renew-currency" className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="EGP">EGP</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="SAR">SAR</SelectItem>
                    <SelectItem value="AED">AED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="renew-hours" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.workingHours", "Working Hours / Wk")}
                </Label>
                <Input
                  id="renew-hours"
                  type="number"
                  min={1}
                  max={80}
                  value={vm.renewContractForm.workingHoursPerWeek}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({
                      ...prev,
                      workingHoursPerWeek: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>

              <div>
                <Label htmlFor="renew-notice" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.contracts.fields.noticePeriod", "Notice Period (Days)")}
                </Label>
                <Input
                  id="renew-notice"
                  type="number"
                  min={0}
                  value={vm.renewContractForm.noticePeriodDays}
                  onChange={(e) =>
                    vm.setRenewContractForm((prev) => ({
                      ...prev,
                      noticePeriodDays: Number(e.target.value) || 0,
                    }))
                  }
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="renew-notes" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.notes", "Renewal Notes")}
              </Label>
              <Input
                id="renew-notes"
                placeholder="Additional stipulations or performance references..."
                value={vm.renewContractForm.notes}
                onChange={(e) =>
                  vm.setRenewContractForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsRenewContractOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={
                vm.isSubmittingContract ||
                !vm.renewContractForm.startDate ||
                !vm.renewContractForm.amendmentReason.trim()
              }
              onClick={vm.handleRenewContract}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingContract ? "..." : t("staffMember.contracts.renewAmend", "Submit Renewal")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 3. Terminate Contract Modal */}
      <Dialog open={vm.isTerminateContractOpen} onOpenChange={vm.setIsTerminateContractOpen}>
        <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-destructive flex items-center gap-2">
              <XCircle className="h-5 w-5" />
              {t("staffMember.contracts.terminateTitle", "Terminate Employment Contract")}
            </DialogTitle>
          </DialogHeader>

          {vm.contractActionError && (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.contractActionError}</span>
            </div>
          )}

          {vm.selectedContract && (
            <p className="text-xs text-nx-ink-3">
              {t("staffMember.contracts.terminatePrompt", "Terminating contract {number}. This contract will be deactivated and marked as terminated.").replace("{number}", vm.selectedContract.contractNumber)}
            </p>
          )}

          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="contract-term-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.terminationDate", "Termination Date")} *
              </Label>
              <Input
                id="contract-term-date"
                type="date"
                value={vm.terminateContractForm.terminationDate}
                onChange={(e) =>
                  vm.setTerminateContractForm((prev) => ({
                    ...prev,
                    terminationDate: e.target.value,
                  }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div>
              <Label htmlFor="contract-term-reason" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.contracts.fields.terminationReason", "Termination Reason")} *
              </Label>
              <Input
                id="contract-term-reason"
                placeholder="e.g. Mutual contract termination agreement, probation cessation"
                value={vm.terminateContractForm.reason}
                onChange={(e) =>
                  vm.setTerminateContractForm((prev) => ({
                    ...prev,
                    reason: e.target.value,
                  }))
                }
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsTerminateContractOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={
                vm.isSubmittingContract ||
                !vm.terminateContractForm.terminationDate ||
                !vm.terminateContractForm.reason.trim()
              }
              onClick={vm.handleTerminateContract}
              className="bg-destructive text-white hover:bg-destructive/90 font-medium"
            >
              {vm.isSubmittingContract ? "..." : t("staffMember.contracts.terminate", "Confirm Termination")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 9. Edit Personal & Statutory Records Dialog (Sprint 03) */}
      <Dialog open={vm.isEditPersonalOpen} onOpenChange={vm.setIsEditPersonalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <User className="h-5 w-5 text-primary" />
              {t("staffMember.profile.editPersonalButton", "Edit Personal Details")}
            </DialogTitle>
          </DialogHeader>

          {vm.personalSaveError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.personalSaveError}</span>
            </div>
          )}

          <div className="space-y-4 mt-2">
            {/* Section A: Demographics */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pb-1 border-b border-nx-line">
              {t("staffMember.profile.demographicsTitle", "Demographics & Identification")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-dob" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.dateOfBirth", "Date of Birth")}</Label>
                <Input
                  id="pers-dob"
                  type="date"
                  value={vm.editPersonalForm.dateOfBirth}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-gender" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.gender", "Gender")}</Label>
                <Select
                  value={vm.editPersonalForm.gender}
                  onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, gender: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectGender", "Select Gender")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Male">{t("staffMember.profile.genderOptions.Male", "Male")}</SelectItem>
                    <SelectItem value="Female">{t("staffMember.profile.genderOptions.Female", "Female")}</SelectItem>
                    <SelectItem value="Other">{t("staffMember.profile.genderOptions.Other", "Other")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="pers-nationality" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.nationality", "Nationality")}</Label>
                <Input
                  id="pers-nationality"
                  value={vm.editPersonalForm.nationality}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, nationality: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-marital" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.maritalStatus", "Marital Status")}</Label>
                <Select
                  value={vm.editPersonalForm.maritalStatus}
                  onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, maritalStatus: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectMaritalStatus", "Select Marital Status")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Single">{t("staffMember.profile.marital.Single", "Single")}</SelectItem>
                    <SelectItem value="Married">{t("staffMember.profile.marital.Married", "Married")}</SelectItem>
                    <SelectItem value="Divorced">{t("staffMember.profile.marital.Divorced", "Divorced")}</SelectItem>
                    <SelectItem value="Widowed">{t("staffMember.profile.marital.Widowed", "Widowed")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="pers-military" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.militaryStatus", "Military Status (Egypt)")}</Label>
                <Select
                  value={vm.editPersonalForm.militaryStatus}
                  onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, militaryStatus: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectMilitaryStatus", "Select Military Status")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="NotApplicable">{t("staffMember.profile.military.NotApplicable", "Not Applicable")}</SelectItem>
                    <SelectItem value="Completed">{t("staffMember.profile.military.Completed", "Completed")}</SelectItem>
                    <SelectItem value="Exempt">{t("staffMember.profile.military.Exempt", "Exempt")}</SelectItem>
                    <SelectItem value="Postponed">{t("staffMember.profile.military.Postponed", "Postponed")}</SelectItem>
                    <SelectItem value="CurrentlyServing">{t("staffMember.profile.military.CurrentlyServing", "Currently Serving")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Section B: Government Identifiers */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.statutoryTitle", "Government & Statutory Identifiers")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="pers-nid" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.nationalId", "National ID (14 digits)")}</Label>
                <Input
                  id="pers-nid"
                  maxLength={isEgyptianNationality(vm.editPersonalForm.nationality) ? 14 : 50}
                  dir="ltr"
                  placeholder={vm.personalRecord?.isMasked && vm.personalRecord.nationalId ? vm.personalRecord.nationalId : "2900101..."}
                  value={vm.editPersonalForm.nationalId}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, nationalId: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-left"
                />
                {vm.personalRecord?.isMasked && vm.personalRecord.nationalId && (
                  <p className="mt-1 text-[11px] text-nx-ink-3">
                    {t("staffMember.profile.leaveBlankToKeep", "Leave blank to keep current masked value.")}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="pers-soc-ins" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.socialInsuranceNumber", "Social Insurance No.")}</Label>
                <Input
                  id="pers-soc-ins"
                  placeholder={vm.personalRecord?.isMasked && vm.personalRecord.socialInsuranceNumber ? vm.personalRecord.socialInsuranceNumber : "e.g. 12345678"}
                  value={vm.editPersonalForm.socialInsuranceNumber}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, socialInsuranceNumber: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-tax-id" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.taxNumber", "Tax ID")}</Label>
                <Input
                  id="pers-tax-id"
                  placeholder={vm.personalRecord?.isMasked && vm.personalRecord.taxId ? vm.personalRecord.taxId : "e.g. 98765432"}
                  value={vm.editPersonalForm.taxId}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, taxId: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section C: Banking Coordinates */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.bankingTitle", "Banking & Disbursement Coordinates")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-bank" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.bankName", "Bank Name")}</Label>
                <Input
                  id="pers-bank"
                  placeholder="e.g. National Bank of Egypt (NBE)"
                  value={vm.editPersonalForm.bankName}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, bankName: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-acct" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.accountNumber", "Bank Account Number")}</Label>
                <Input
                  id="pers-acct"
                  placeholder={vm.personalRecord?.isMasked && vm.personalRecord.bankAccountNumber ? vm.personalRecord.bankAccountNumber : "e.g. 12345678901234"}
                  value={vm.editPersonalForm.bankAccountNumber}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-iban" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.iban", "IBAN")}</Label>
                <Input
                  id="pers-iban"
                  placeholder={vm.personalRecord?.isMasked && vm.personalRecord.iban ? vm.personalRecord.iban : "e.g. EG120000..."}
                  value={vm.editPersonalForm.iban}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, iban: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
              <div>
                <Label htmlFor="pers-swift" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.swift", "SWIFT Code")}</Label>
                <Input
                  id="pers-swift"
                  placeholder="e.g. NBEGEGCX"
                  value={vm.editPersonalForm.swiftCode}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, swiftCode: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section D: Emergency Contacts & Family */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.emergencyTitle", "Emergency Contact & Family Summary")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-emg-name" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.contactName", "Contact Name")}</Label>
                <Input
                  id="pers-emg-name"
                  value={vm.editPersonalForm.emergencyContactName}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, emergencyContactName: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-emg-rel" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.relationship", "Relationship")}</Label>
                <Input
                  id="pers-emg-rel"
                  placeholder="e.g. Spouse, Parent, Sibling"
                  value={vm.editPersonalForm.emergencyContactRelationship}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, emergencyContactRelationship: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="pers-emg-phone" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.contactPhone", "Emergency Phone")}</Label>
                <div className="mt-1">
                  <PhoneInput
                    id="pers-emg-phone"
                    defaultCountry="EG"
                    value={vm.editPersonalForm.emergencyContactPhone}
                    onChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, emergencyContactPhone: val }))}
                    placeholder="+20 100 123 4567"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="pers-dependents" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.dependentsCount", "Dependents Count")}</Label>
                <Input
                  id="pers-dependents"
                  type="number"
                  min={0}
                  value={vm.editPersonalForm.dependentsCount}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, dependentsCount: Number(e.target.value) }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
                />
              </div>
            </div>

            {/* Section E: Occupational Fitness */}
            <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
              {t("staffMember.profile.occupationalTitle", "Occupational Fitness for Work")}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="pers-fitness-status" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.fitnessStatus", "Fitness Status")}</Label>
                <Select
                  value={vm.editPersonalForm.medicalFitnessStatus}
                  onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, medicalFitnessStatus: val }))}
                >
                  <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                    <SelectValue placeholder={t("staffMember.profile.selectFitnessStatus", "Select Fitness Status")} />
                  </SelectTrigger>
                  <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                    <SelectItem value="Fit">{t("staffMember.profile.fitnessStatusOptions.Fit", "Fit for Duty")}</SelectItem>
                    <SelectItem value="FitWithRestrictions">{t("staffMember.profile.fitnessStatusOptions.FitWithRestrictions", "Fit with Restrictions")}</SelectItem>
                    <SelectItem value="Unfit">{t("staffMember.profile.fitnessStatusOptions.Unfit", "Unfit for Duty")}</SelectItem>
                    <SelectItem value="UnderReview">{t("staffMember.profile.fitnessStatusOptions.UnderReview", "Under Review")}</SelectItem>
                    <SelectItem value="NotSpecified">{t("staffMember.profile.fitnessStatusOptions.NotSpecified", "Not Specified")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="pers-cert-exp" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.fitnessCertExpiry", "Certificate Expiry Date")}</Label>
                <Input
                  id="pers-cert-exp"
                  type="date"
                  value={vm.editPersonalForm.medicalCertificateExpiryDate}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, medicalCertificateExpiryDate: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="pers-restrictions" className="text-xs font-medium text-nx-ink-2">{t("staffMember.profile.occupationalRestrictions", "Occupational Restrictions")}</Label>
                <Input
                  id="pers-restrictions"
                  placeholder="e.g. No heavy lifting > 15kg, indoor duties only"
                  value={vm.editPersonalForm.medicalRestrictions}
                  onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, medicalRestrictions: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsEditPersonalOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.directory.cancelButton", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSavingPersonal}
              onClick={vm.handleSavePersonal}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSavingPersonal ? "..." : t("staffMember.profile.savePersonalButton", "Save Personal Details")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 10. Upload Employee Document Dialog (Sprint 03) */}
      <Dialog open={vm.isUploadDocOpen} onOpenChange={vm.setIsUploadDocOpen}>
        <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              {t("staffMember.documentsSection.uploadModalTitle", "Upload Classified Employee Document")}
            </DialogTitle>
          </DialogHeader>

          {vm.docSubmitError && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{vm.docSubmitError}</span>
            </div>
          )}

          <div className="space-y-4 mt-2">
            <div>
              <Label htmlFor="doc-type" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.documentTypeLabel", "Document Type *")}
              </Label>
              <Select
                value={vm.uploadDocForm.documentType}
                onValueChange={(val) => vm.setUploadDocForm((p) => ({ ...p, documentType: val }))}
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.documentsSection.selectDocumentType", "Select Document Type")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="NationalId">{t("staffMember.documentsSection.types.NationalId", "National ID Scan")}</SelectItem>
                  <SelectItem value="Passport">{t("staffMember.documentsSection.types.Passport", "Passport Copy")}</SelectItem>
                  <SelectItem value="EducationalDegree">{t("staffMember.documentsSection.types.EducationalDegree", "Educational Degree / Diploma")}</SelectItem>
                  <SelectItem value="Contract">{t("staffMember.documentsSection.types.Contract", "Signed Employment Contract")}</SelectItem>
                  <SelectItem value="WorkPermit">{t("staffMember.documentsSection.types.WorkPermit", "Work Permit")}</SelectItem>
                  <SelectItem value="MedicalFitness">{t("staffMember.documentsSection.types.MedicalFitness", "Medical Fitness Certificate")}</SelectItem>
                  <SelectItem value="CriminalRecordCheck">{t("staffMember.documentsSection.types.CriminalRecordCheck", "Criminal Record Certificate")}</SelectItem>
                  <SelectItem value="SocialInsuranceForm">{t("staffMember.documentsSection.types.SocialInsuranceForm", "Social Insurance Form")}</SelectItem>
                  <SelectItem value="TaxDocument">{t("staffMember.documentsSection.types.TaxDocument", "Tax Card / Document")}</SelectItem>
                  <SelectItem value="Other">{t("staffMember.documentsSection.types.Other", "Other Document")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="doc-title" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.documentTitleLabel", "Document Title *")}
              </Label>
              <Input
                id="doc-title"
                dir="auto"
                placeholder={t("staffMember.documentsSection.documentTitlePlaceholder", "e.g. 2026 National ID Card Renewal")}
                value={vm.uploadDocForm.title}
                onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, title: e.target.value }))}
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="doc-file-name" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.fileNameLabel", "File Name *")}
                </Label>
                <Input
                  id="doc-file-name"
                  dir="ltr"
                  placeholder={t("staffMember.documentsSection.fileNamePlaceholder", "e.g. nid_scan.pdf")}
                  value={vm.uploadDocForm.fileName}
                  onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, fileName: e.target.value }))}
                  required
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink text-left"
                />
              </div>
              <div>
                <Label htmlFor="doc-media-id" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.mediaIdLabel", "Media File Reference")}
                </Label>
                <Input
                  id="doc-media-id"
                  dir="ltr"
                  placeholder="doc-..."
                  value={vm.uploadDocForm.documentMediaId}
                  onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, documentMediaId: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-left"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="doc-issue-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.issueDateLabel", "Issue Date")}
                </Label>
                <Input
                  id="doc-issue-date"
                  type="date"
                  value={vm.uploadDocForm.issueDate}
                  onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, issueDate: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
              <div>
                <Label htmlFor="doc-expiry-date" className="text-xs font-medium text-nx-ink-2">
                  {t("staffMember.documentsSection.expiryDateLabel", "Expiry Date")}
                </Label>
                <Input
                  id="doc-expiry-date"
                  type="date"
                  value={vm.uploadDocForm.expiryDate}
                  onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, expiryDate: e.target.value }))}
                  className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="doc-confidential"
                checked={vm.uploadDocForm.isConfidential}
                onCheckedChange={(checked) =>
                  vm.setUploadDocForm((p) => ({ ...p, isConfidential: Boolean(checked) }))
                }
              />
              <Label htmlFor="doc-confidential" className="text-xs font-medium text-nx-ink cursor-pointer">
                {t("staffMember.documentsSection.confidentialDesc", "Mark as confidential document (restricted access)")}
              </Label>
            </div>
          </div>

          <DialogFooter className="mt-6 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => vm.setIsUploadDocOpen(false)}
              className="border-nx-line text-nx-ink hover:border-nx-line-hi"
            >
              {t("staffMember.documentsSection.cancelButton", "Cancel")}
            </Button>
            <Button
              type="button"
              disabled={vm.isSubmittingDoc || !vm.uploadDocForm.title.trim() || !vm.uploadDocForm.fileName.trim()}
              onClick={vm.handleCreateDocument}
              className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium"
            >
              {vm.isSubmittingDoc
                ? t("staffMember.documentsSection.uploading", "Uploading...")
                : t("staffMember.documentsSection.attachButton", "Attach Document")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 11. Submit Leave Request Modal */}
      {employee && (
        <SubmitLeaveRequestModal
          isOpen={vm.isSubmitLeaveOpen}
          onClose={() => vm.setIsSubmitLeaveOpen(false)}
          onSubmit={vm.handleSubmitLeave}
          isLoading={vm.isSubmittingLeave}
          leaveTypes={vm.leaveTypes}
          initialStaffMemberId={id}
          staffList={[{ id: employee.id, employeeCode: employee.employeeCode, fullName: employee.displayName }]}
          onCalculateWorkingDays={vm.calculateWorkingDays}
        />
      )}
    </div>
  );
}
