"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRightLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Edit3,
  FileText,
  FolderArchive,
  HeartPulse,
  Lock,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  UserX,
  XCircle,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { isEgyptianNationality } from "@core/common/egypt-validation";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { formatHrmsDate } from "../../../../../shared/utils/hrmsDateFormat";
import { renderEmployeeStatusBadge, type EmployeeProfileVm } from "./profile-types";

interface Props {
  vm: EmployeeProfileVm;
  dateLocale: string;
  localizedPrimaryDepartment: string;
  officialJobPositionTitle: string;
}

export function EmployeeOverviewAndEmploymentTabs({
  vm,
  dateLocale: _dateLocale,
  localizedPrimaryDepartment,
  officialJobPositionTitle,
}: Props) {
  const { t, language } = useI18n();
  const canUpdateStaff = usePermission(HRMS_PERMISSIONS.STAFF_MEMBER_UPDATE);
  const { employee } = vm;
  if (!employee) return null;
  const getStatusBadge = (status: string) => renderEmployeeStatusBadge(status, t);

  return (
    <>
      {vm.activeTab === "overview" && (
        <div
          role="tabpanel"
          id="panel-overview"
          aria-labelledby="tab-overview"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Card A: Identification & Contact */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
              {t("staffMember.profile.workIdentification")}
            </h2>
            <div className="space-y-4 divide-y divide-nx-line text-sm">
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.employeeCode")}</span>
                <span className="font-mono font-medium text-nx-ink" dir="ltr">
                  {employee.employeeCode}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.email")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5" dir="ltr">
                  <Mail className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.email || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.phone")}</span>
                <span
                  className="font-medium text-nx-ink flex items-center gap-1.5 font-mono"
                  dir="ltr"
                >
                  <Phone className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.phone || "—"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.identityUserId")}</span>
                <span className="font-medium text-nx-ink">
                  {employee.identityUserId ? (
                    <Badge className="border-info/20 bg-info/10 text-info">
                      {t("staffMember.profile.linked")}
                    </Badge>
                  ) : (
                    <span className="text-nx-ink-3">{t("staffMember.profile.unlinked")}</span>
                  )}
                </span>
              </div>
            </div>
          </Card>

          {/* Card B: Organization Location */}
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
              {t("staffMember.profile.organizationTopology")}
            </h2>
            <div className="space-y-4 divide-y divide-nx-line text-sm">
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.homeBranch")}</span>
                <span className="font-medium text-nx-ink flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-nx-ink-3" />
                  {employee.homeBranchName}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-nx-ink-3">{t("staffMember.fields.primaryDepartment")}</span>
                <span className="font-medium text-nx-ink">{localizedPrimaryDepartment}</span>
              </div>
              <div className="py-2">
                <span className="text-nx-ink-3 block mb-2">
                  {t("staffMember.profile.supportingDepartments")}
                </span>
                {employee.additionalDepartmentNames.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {employee.additionalDepartmentNames.map((name, idx) => (
                      <Badge key={idx} className="border-nx-line bg-nx-raised text-nx-ink-2">
                        {name}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <span className="text-nx-ink-3 text-xs italic">
                    {t("staffMember.profile.noneAssigned")}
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
                  {t("staffMember.profile.retentionPolicyTitle")}
                </h3>
                <p className="mt-1 text-xs text-nx-ink-2 leading-relaxed">
                  {t("staffMember.profile.retentionPolicyDesc")}
                </p>
                <div className="mt-3 flex flex-wrap gap-4 text-xs text-nx-ink-3">
                  <span dir="ltr">
                    {t("staffMember.profile.recordCreated")}:{" "}
                    {formatHrmsDate(employee.createdAt, language)}
                  </span>
                  {employee.modifiedAt && (
                    <span dir="ltr">
                      {t("staffMember.profile.lastUpdated")}:{" "}
                      {formatHrmsDate(employee.modifiedAt, language)}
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
        <div
          role="tabpanel"
          id="panel-employment"
          aria-labelledby="tab-employment"
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Position & Reporting Line */}
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
                {t("staffMember.profile.positionReporting")}
              </h2>
              <div className="space-y-4 divide-y divide-nx-line text-sm">
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">
                    {t("staffMember.profile.officialJobPosition")}
                  </span>
                  <span className="font-medium text-nx-ink">{officialJobPositionTitle}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.jobTitle")}</span>
                  <span className="font-medium text-nx-ink">{employee.jobTitle || "—"}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.jobGrade")}</span>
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
                  <span className="text-nx-ink-3">{t("staffMember.profile.directManager")}</span>
                  <span className="font-medium text-nx-ink flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-nx-ink-3" />
                    {employee.directManagerName}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">
                    {t("staffMember.profile.reportingLineRule")}
                  </span>
                  <span className="text-xs text-nx-ink-3">
                    {t("staffMember.profile.reportingLineRuleDesc")}
                  </span>
                </div>
              </div>
            </Card>

            {/* Tenure & Probation Status */}
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-4">
                {t("staffMember.profile.tenureProbation")}
              </h2>
              <div className="space-y-4 divide-y divide-nx-line text-sm">
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.hireDate")}</span>
                  <span className="font-medium text-nx-ink flex items-center gap-1.5" dir="ltr">
                    <Calendar className="h-3.5 w-3.5 text-nx-ink-3" />
                    {formatHrmsDate(employee.hireDate, language)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-nx-ink-3">{t("staffMember.profile.employmentStatus")}</span>
                  <div>{getStatusBadge(employee.status)}</div>
                </div>

                {/* Probation Period */}
                <div className="py-2 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-nx-ink-3">
                      {t("staffMember.profile.probationPeriod")}
                    </span>
                    {employee.probationStartDate ||
                    employee.probationEndDate ||
                    employee.probationOutcome ? (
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
                          ? t("staffMember.profile.probationPassed")
                          : employee.probationOutcome === "Extended"
                            ? t("staffMember.profile.probationExtended")
                            : employee.probationOutcome === "Failed"
                              ? t("staffMember.profile.probationFailed")
                              : employee.probationOutcome === "Pending"
                                ? t("staffMember.profile.probationPending")
                                : employee.probationOutcome || t("staffMember.profile.inProgress")}
                      </Badge>
                    ) : (
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                        {t("staffMember.profile.probationNotConfigured")}
                      </Badge>
                    )}
                  </div>
                  {(employee.probationStartDate || employee.probationEndDate) && (
                    <div className="text-xs text-nx-ink-2 flex items-center gap-2 mt-1" dir="ltr">
                      <span>
                        {employee.probationStartDate
                          ? formatHrmsDate(employee.probationStartDate, language)
                          : t("staffMember.profile.probationStartFallback")}
                      </span>
                      <span>→</span>
                      <span>
                        {employee.probationEndDate
                          ? formatHrmsDate(employee.probationEndDate, language)
                          : t("staffMember.profile.probationEndFallback")}
                      </span>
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
                      <span className="text-nx-ink-3">
                        {t("staffMember.profile.terminationDate")}
                      </span>
                      <span className="font-medium text-destructive" dir="ltr">
                        {formatHrmsDate(employee.endDate, language)}
                      </span>
                    </div>
                    {employee.terminationReason && (
                      <p className="text-xs text-nx-ink-2">
                        {t("staffMember.profile.reason")}:{" "}
                        <span className="font-medium">{employee.terminationReason}</span>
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
          {canUpdateStaff && (
          <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-nx-ink-3 mb-2">
              {t("staffMember.profile.hrLifecycleActions")}
            </h2>
            <p className="text-xs text-nx-ink-3 mb-4">
              {t("staffMember.profile.lifecycleDescription")}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Button
                variant="outline"
                onClick={vm.openTransferModal}
                className="border-nx-line text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised flex items-center gap-2 justify-center"
              >
                <ArrowRightLeft className="h-4 w-4 text-primary" />
                {t("staffMember.profile.actionTransfer")}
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
                {t("staffMember.profile.actionJobChange")}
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
                {t("staffMember.profile.actionManagerChange")}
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
                {t("staffMember.profile.actionProbation")}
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
                {t("staffMember.profile.actionTerminate")}
              </Button>
            </div>
          </Card>
          )}
        </div>
      )}
    </>
  );
}
