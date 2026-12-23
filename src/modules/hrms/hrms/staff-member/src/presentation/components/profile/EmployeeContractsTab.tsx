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
import { Skeleton } from "@core/ui/skeleton";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { isEgyptianNationality } from "@core/common/egypt-validation";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../../shared/utils/hrmsDateFormat";
import { renderEmployeeStatusBadge, type EmployeeProfileVm } from "./profile-types";

interface Props {
  vm: EmployeeProfileVm;
}

export function EmployeeContractsTab({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <>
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
                {t("staffMember.contracts.title")}
              </h2>
              <p className="text-xs text-nx-ink-3">{t("staffMember.contracts.subtitle")}</p>
            </div>
            <Button
              onClick={vm.openCreateContract}
              className="font-medium gap-2 shrink-0 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              {t("staffMember.contracts.newContract")}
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
                    {t("staffMember.contracts.failedToLoad")}
                  </h3>
                  <p className="text-xs text-nx-ink-2 mt-0.5">{vm.contractsError}</p>
                </div>
                <Button
                  variant="outline"
                  onClick={vm.loadContracts}
                  className="border-nx-line text-xs"
                >
                  <RefreshCw className="me-1.5 h-3.5 w-3.5" />
                  {t("staffMember.leavesSection.refresh")}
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
                      return t("staffMember.contracts.types.fixedTerm");
                    case "IndefiniteTerm":
                      return t("staffMember.contracts.types.indefiniteTerm");
                    case "Probationary":
                      return t("staffMember.contracts.types.probationary");
                    case "Temporary":
                      return t("staffMember.contracts.types.temporary");
                    case "Consultancy":
                      return t("staffMember.contracts.types.consultancy");
                    case "Internship":
                      return t("staffMember.contracts.types.internship");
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
                        {t("staffMember.contracts.noActiveContract")}
                      </h3>
                      <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
                        {t("staffMember.contracts.noActiveContractDesc")}
                      </p>
                      <Button onClick={vm.openCreateContract} className="mt-4 font-medium gap-2">
                        <Plus className="h-4 w-4" />
                        {t("staffMember.contracts.createInitial")}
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
                              {t("staffMember.contracts.statuses.active")}
                            </Badge>
                          </div>
                          <p className="text-xs text-nx-ink-3 mt-0.5">
                            {activeContract.legalEmployerName ||
                              t("staffMember.contracts.primaryEmployer")}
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
                          {t("staffMember.contracts.renewAmend")}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => vm.openTerminateContract(activeContract)}
                          className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive gap-1.5 text-xs"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t("staffMember.contracts.terminate")}
                        </Button>
                      </div>
                    </div>

                    {/* Expiry Alert Warning if Expiring Soon */}
                    {activeContract.expiringSoon && (
                      <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-warning/20 bg-warning/10 p-3 text-xs text-warning">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span className="font-medium">
                          {t("staffMember.contracts.expiringSoonPrefix")}{" "}
                          {activeContract.endDate
                            ? formatHrmsDate(activeContract.endDate, language)
                            : "—"}{" "}
                          {t("staffMember.contracts.expiringSoonSuffix")}
                        </span>
                      </div>
                    )}

                    {activeContract.isExpired && (
                      <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span className="font-medium">
                          {t("staffMember.contracts.expiredPrefix")}
                          {activeContract.endDate
                            ? formatHrmsDate(activeContract.endDate, language)
                            : "—"}
                          {t("staffMember.contracts.expiredSuffix")}
                        </span>
                      </div>
                    )}

                    {/* Contract Terms Key Grid */}
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                      <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.effectivePeriod")}
                        </span>
                        <span className="font-medium text-nx-ink text-sm">
                          {formatHrmsDate(activeContract.startDate, language)}
                          {" → "}
                          {activeContract.endDate
                            ? formatHrmsDate(activeContract.endDate, language)
                            : t("staffMember.contracts.indefinite")}
                        </span>
                        {activeContract.signedDate && (
                          <span className="block text-[11px] text-nx-ink-3 mt-1">
                            {t("staffMember.contracts.signed")}:{" "}
                            {formatHrmsDate(activeContract.signedDate, language)}
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.workingTerms")}
                        </span>
                        <span className="font-medium text-nx-ink text-sm">
                          {activeContract.workingHoursPerWeek ?? 40}{" "}
                          {t("staffMember.contracts.hrsPerWeek").replace("{count}", "").trim()}
                        </span>
                        <span className="block text-[11px] text-nx-ink-3 mt-1">
                          {t("staffMember.contracts.noticeDays").replace(
                            "{days}",
                            String(activeContract.noticePeriodDays ?? 30),
                          )}
                        </span>
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.baseCompensation")}
                        </span>
                        {activeContract.baseSalary !== null &&
                        activeContract.baseSalary !== undefined ? (
                          <span className="font-mono font-medium text-nx-ink text-sm">
                            {Number(activeContract.baseSalary).toLocaleString()}{" "}
                            {activeContract.currency || "EGP"}
                          </span>
                        ) : (
                          <span className="font-medium text-nx-ink-3 flex items-center gap-1.5 text-xs">
                            <Lock className="h-3 w-3 text-nx-ink-3" />
                            {t("staffMember.contracts.confidentialRestricted")}
                          </span>
                        )}
                        <span className="block text-[11px] text-nx-ink-3 mt-1">
                          {t("staffMember.contracts.role")}: {activeContract.jobTitle || "—"}
                        </span>
                      </div>

                      <div className="rounded-lg border border-nx-line bg-nx-raised p-3">
                        <span className="text-nx-ink-3 block mb-1 uppercase font-semibold text-[10px]">
                          {t("staffMember.contracts.attachmentAndNotes")}
                        </span>
                        {activeContract.documentFileName ? (
                          <span className="font-medium text-primary flex items-center gap-1 truncate">
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            {activeContract.documentFileName}
                          </span>
                        ) : (
                          <span className="text-nx-ink-3 italic">
                            {t("staffMember.contracts.noFileAttached")}
                          </span>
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
                      {t("staffMember.contracts.contractChain")}
                    </h3>
                    <p className="text-xs text-nx-ink-3">
                      {t("staffMember.contracts.contractChainSubtitle")}
                    </p>
                  </div>
                  <Badge className="border-nx-line bg-nx-raised text-nx-ink font-mono text-xs">
                    {vm.contracts.length}{" "}
                    {vm.contracts.length === 1
                      ? t("staffMember.contracts.record")
                      : t("staffMember.contracts.records")}
                  </Badge>
                </div>

                {vm.contracts.length === 0 ? (
                  <p className="text-xs text-nx-ink-3 italic py-4 text-center">
                    {t("staffMember.contracts.noRecords")}
                  </p>
                ) : (
                  <div className="divide-y divide-nx-line text-xs">
                    {vm.contracts.map((c) => {
                      const getContractStatusBadge = () => {
                        switch (c.status) {
                          case "Active":
                            return (
                              <Badge className="border-success/20 bg-success/10 text-success">
                                {t("staffMember.contracts.statuses.active")}
                              </Badge>
                            );
                          case "Renewed":
                            return (
                              <Badge className="border-info/20 bg-info/10 text-info">
                                {t("staffMember.contracts.statuses.renewed")}
                              </Badge>
                            );
                          case "Terminated":
                            return (
                              <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                                {t("staffMember.contracts.statuses.terminated")}
                              </Badge>
                            );
                          case "Expired":
                            return (
                              <Badge className="border-warning/20 bg-warning/10 text-warning">
                                {t("staffMember.contracts.statuses.expired")}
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
                            return t("staffMember.contracts.types.fixedTerm");
                          case "IndefiniteTerm":
                            return t("staffMember.contracts.types.indefiniteTerm");
                          case "Probationary":
                            return t("staffMember.contracts.types.probationary");
                          case "Temporary":
                            return t("staffMember.contracts.types.temporary");
                          case "Consultancy":
                            return t("staffMember.contracts.types.consultancy");
                          case "Internship":
                            return t("staffMember.contracts.types.internship");
                          default:
                            return type;
                        }
                      };

                      return (
                        <div
                          key={c.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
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
                                {t("staffMember.contracts.period")}:{" "}
                                {formatHrmsDate(c.startDate, language)} →{" "}
                                {c.endDate
                                  ? formatHrmsDate(c.endDate, language)
                                  : t("staffMember.contracts.indefinite")}
                              </span>
                              {c.legalEmployerName && (
                                <span>
                                  • {t("staffMember.contracts.employer")}: {c.legalEmployerName}
                                </span>
                              )}
                              {c.jobTitle && (
                                <span>
                                  • {t("staffMember.contracts.role")}: {c.jobTitle}
                                </span>
                              )}
                            </div>
                            {c.amendmentReason && (
                              <p className="text-nx-ink font-medium mt-1">
                                {t("staffMember.contracts.amendmentReason")}:{" "}
                                <span className="text-nx-ink-2 font-normal">
                                  {c.amendmentReason}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <div className="text-end">
                              {c.baseSalary !== null && c.baseSalary !== undefined ? (
                                <span className="font-mono font-semibold text-nx-ink block">
                                  {Number(c.baseSalary).toLocaleString()} {c.currency || "EGP"}
                                </span>
                              ) : (
                                <span className="text-nx-ink-3 italic block">
                                  {t("staffMember.contracts.restricted")}
                                </span>
                              )}
                              <span className="text-[10px] text-nx-ink-3">
                                {t("staffMember.contracts.recorded")}{" "}
                                {formatHrmsDate(c.createdAt, language)}
                              </span>
                            </div>

                            {c.isActive && (
                              <div className="flex items-center gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => vm.openRenewContract(c)}
                                  className="h-8 px-2 text-primary hover:bg-nx-raised"
                                  title={t("staffMember.contracts.renewAmend")}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => vm.openTerminateContract(c)}
                                  className="h-8 px-2 text-destructive hover:bg-nx-raised"
                                  title={t("staffMember.contracts.terminate")}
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
    </>
  );
}
