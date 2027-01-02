"use client";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";

import React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Briefcase,
  Building2,
  Calendar,
  Edit3,
  FileText,
  FolderArchive,
  History,
  User,
  UserCheck,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Skeleton } from "@core/ui/skeleton";
import { usePermission } from "@core/hooks/use-permission";
import { useI18n } from "@core/providers/i18n-provider";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { CompensationTab } from "../components/CompensationTab";
import { EmployeeOverviewAndEmploymentTabs } from "../components/profile/EmployeeOverviewAndEmploymentTabs";
import { EmployeeHistoryTab } from "../components/profile/EmployeeHistoryTab";
import { EmployeeContractsTab } from "../components/profile/EmployeeContractsTab";
import { EmployeePersonalAndDocsTabs } from "../components/profile/EmployeePersonalAndDocsTabs";
import { EmployeeLeavesTab } from "../components/profile/EmployeeLeavesTab";
import { EmployeeLifecycleDialogs } from "../components/profile/EmployeeLifecycleDialogs";
import { EmployeeContractsAndPersonalDialogs } from "../components/profile/EmployeeContractsAndPersonalDialogs";
import { renderEmployeeStatusBadge } from "../components/profile/profile-types";
import { useEmployeeProfileViewModel } from "../viewmodels/useEmployeeProfileViewModel";
import { SubmitLeaveRequestModal } from "../../../../leaves/src/presentation/components/SubmitLeaveRequestModal";

interface EmployeeProfileViewProps {
  id: string;
}

export function EmployeeProfileView({ id }: EmployeeProfileViewProps) {
  const tenantId = useCurrentTenantId();
  // Reset every draft, tab and pending dialog before rendering another employee or tenant.
  return <EmployeeProfileContent key={JSON.stringify([tenantId, id])} id={id} />;
}
function EmployeeProfileContent({ id }: EmployeeProfileViewProps) {
  const { t, language, direction } = useI18n();
  const isRtl = direction === "rtl";
  const dateLocale = language === "ar" ? "ar-EG" : "en-GB";
  const vm = useEmployeeProfileViewModel(id);

  const officialJobPositionTitle =
    vm.jobDefinitions.find((j) => j.id === vm.employee?.jobDefinitionId)?.name ||
    vm.employee?.jobTitle ||
    t("staffMember.profile.unassigned");

  const canUpdateStaff = usePermission(HRMS_PERMISSIONS.STAFF_MEMBER_UPDATE);
  const canViewCompensation = usePermission(HRMS_PERMISSIONS.COMPENSATION_VIEW);
  const canManageCompensation = usePermission(HRMS_PERMISSIONS.COMPENSATION_MANAGE);
  const canManageComponents = usePermission(HRMS_PERMISSIONS.COMPENSATION_COMPONENT_MANAGE);

  useBreadcrumbOverride(
    vm.employee ? vm.employee.displayName : t("staffMember.profile.employeeDetails"),
  );

  const profileTabs = [
    {
      id: "overview",
      labelKey: "staffMember.tabs.overview",
      defaultLabel: "Overview",
      icon: UserCheck,
    },
    {
      id: "employment",
      labelKey: "staffMember.tabs.employment",
      defaultLabel: "Employment",
      icon: Briefcase,
    },
    { id: "history", labelKey: "staffMember.tabs.history", defaultLabel: "History", icon: History },
    {
      id: "contracts",
      labelKey: "staffMember.tabs.contracts",
      defaultLabel: "Contracts",
      icon: FileText,
    },
    {
      id: "personal",
      labelKey: "staffMember.tabs.personal",
      defaultLabel: "Personal Details",
      icon: User,
    },
    {
      id: "documents",
      labelKey: "staffMember.tabs.documents",
      defaultLabel: "Documents",
      icon: FolderArchive,
    },
    { id: "leaves", labelKey: "staffMember.tabs.leaves", defaultLabel: "Leaves", icon: Calendar },
    ...(canViewCompensation
      ? [
          {
            id: "compensation",
            labelKey: "staffMember.tabs.compensation",
            defaultLabel: "Compensation",
            icon: Banknote,
          },
        ]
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
        vm.setActiveTab(nextTab.id as typeof vm.activeTab);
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
          <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" />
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
      ? employee.getPrimaryDepartmentDisplayName(language, t("staffMember.profile.unassigned"))
      : t("staffMember.profile.unassigned");

  return (
    <div dir={direction} className="space-y-6">
      {/* 1. Navigation & Breadcrumb Back */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={vm.backToDirectory}
          className="text-nx-ink-2 hover:text-nx-ink hover:bg-nx-raised gap-2"
        >
          <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" />
          {t("staffMember.profile.backToEmployees")}
        </Button>

        {canUpdateStaff && (
          <Button onClick={vm.openEditModal} className="font-medium gap-2">
            <Edit3 className="h-4 w-4" />
            {t("staffMember.profile.editProfile")}
          </Button>
        )}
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
                {renderEmployeeStatusBadge(employee.status, t)}
              </div>
              <div className="mt-1 flex items-center gap-2 flex-wrap text-sm text-nx-ink-3">
                <span className="font-mono font-medium text-primary" dir="ltr">
                  {employee.employeeCode}
                </span>
                <span>•</span>
                <span>{employee.jobTitle || t("staffMember.fields.jobPosition")}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" />
                  {employee.homeBranchName}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-nx-line pt-4 sm:border-t-0 sm:pt-0">
            <div className="rounded-lg border border-nx-line bg-nx-raised px-3 py-2 text-end">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-nx-ink-3">
                {t("staffMember.fields.primaryDepartment")}
              </span>
              <p className="font-medium text-nx-ink text-sm">{localizedPrimaryDepartment}</p>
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
              onClick={() => vm.setActiveTab(tab.id as typeof vm.activeTab)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`h-10 px-2.5 sm:px-3 text-xs sm:text-sm font-medium transition-colors border-b-2 rounded-none -mb-px flex items-center gap-1.5 shrink-0 whitespace-nowrap hover:bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                isActive
                  ? "border-primary text-primary hover:text-primary"
                  : "border-transparent text-nx-ink-3 hover:text-nx-ink hover:border-nx-line-hi"
              }`}
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span>{t(tab.labelKey)}</span>
            </Button>
          );
        })}
      </div>

      {/* 4. Tab Contents */}
      <EmployeeOverviewAndEmploymentTabs
        vm={vm}
        dateLocale={dateLocale}
        localizedPrimaryDepartment={localizedPrimaryDepartment}
        officialJobPositionTitle={officialJobPositionTitle}
      />

      {vm.activeTab === "history" && <EmployeeHistoryTab vm={vm} dateLocale={dateLocale} />}

      <EmployeeContractsTab vm={vm} />
      <EmployeePersonalAndDocsTabs vm={vm} />

      {vm.activeTab === "leaves" && <EmployeeLeavesTab vm={vm} />}

      {vm.activeTab === "compensation" && canViewCompensation && (
        <div role="tabpanel" id="panel-compensation" aria-labelledby="tab-compensation">
          <CompensationTab
            summary={vm.compensationSummary}
            componentsSummary={vm.compensationComponentsSummary}
            isLoading={vm.isLoadingCompensation || vm.isLoadingComponents}
            canManage={canManageCompensation}
            canViewSalary={true}
            canManageComponents={canManageComponents}
            staffMemberId={id}
            contracts={vm.contracts.map((c) => ({
              id: c.id,
              contractNumber: c.contractNumber,
            }))}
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

      {/* 5. Profile Lifecycle, Contract, Personal, Document, and Leave Dialogs */}
      <EmployeeLifecycleDialogs vm={vm} />
      <EmployeeContractsAndPersonalDialogs vm={vm} />

      <SubmitLeaveRequestModal
        isOpen={vm.isSubmitLeaveOpen}
        onClose={() => vm.setIsSubmitLeaveOpen(false)}
        onSubmit={vm.handleSubmitLeave}
        isLoading={vm.isSubmittingLeave}
        leaveTypes={vm.leaveTypes}
        initialStaffMemberId={id}
        staffList={[
          {
            id: employee.id,
            employeeCode: employee.employeeCode,
            fullName: employee.displayName,
          },
        ]}
        onCalculateWorkingDays={vm.calculateWorkingDays}
      />
    </div>
  );
}
