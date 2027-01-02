"use client";

import React, { useState } from "react";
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
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { BranchDepartmentSelector } from "@core/ui/forms/branch-department-selector";
import { isEgyptianNationality } from "@core/common/egypt-validation";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../../shared/utils/hrmsDateFormat";
import { renderEmployeeStatusBadge, type EmployeeProfileVm } from "./profile-types";

interface Props {
  vm: EmployeeProfileVm;
}

export function EmployeePersonalAndDocsTabs({ vm }: Props) {
  const { t, language } = useI18n();
  const [docToDelete, setDocToDelete] = useState<string | null>(null);
  return (
    <>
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
                {t("staffMember.profile.personalTitle")}
              </h2>
              <p className="text-xs text-nx-ink-3">{t("staffMember.profile.personalSubtitle")}</p>
            </div>
            <Button onClick={vm.openEditPersonal} className="font-medium gap-2 shrink-0">
              <Edit3 className="h-4 w-4" />
              {t("staffMember.profile.editPersonalButton")}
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
                    {t("staffMember.profile.demographicsTitle")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.dateOfBirth")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.dateOfBirth
                        ? formatHrmsDate(vm.personalRecord.dateOfBirth, language)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.gender")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.gender
                        ? t(`staffMember.profile.genderOptions.${vm.personalRecord.gender}`)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.nationality")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.nationality || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.maritalStatus")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.maritalStatus
                        ? t(`staffMember.profile.marital.${vm.personalRecord.maritalStatus}`)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.militaryStatus")}</span>
                    <Badge className="border-nx-line bg-nx-raised text-nx-ink">
                      {vm.personalRecord?.militaryStatus
                        ? t(`staffMember.profile.military.${vm.personalRecord.militaryStatus}`)
                        : t("staffMember.profile.military.NotApplicable")}
                    </Badge>
                  </div>
                </div>
              </Card>

              {/* Card 2: Statutory & Government Identifiers */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.statutoryTitle")}
                  </h3>
                  {vm.personalRecord?.isMasked && (
                    <Badge className="border-warning/20 bg-warning/10 text-warning text-[10px] flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      {t("staffMember.profile.maskedPii")}
                    </Badge>
                  )}
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.nationalId")}</span>
                    <span className="font-mono font-bold text-nx-ink">
                      {vm.personalRecord?.nationalId || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">
                      {t("staffMember.profile.socialInsuranceNumber")}
                    </span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.socialInsuranceNumber || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.taxNumber")}</span>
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
                    {t("staffMember.profile.bankingTitle")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.bankName")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.bankName || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.accountNumber")}</span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.bankAccountNumber || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.iban")}</span>
                    <span className="font-mono font-medium text-nx-ink">
                      {vm.personalRecord?.iban || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">{t("staffMember.profile.swift")}</span>
                    <span className="font-mono text-nx-ink">
                      {vm.personalRecord?.swiftCode || "—"}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Card 4: Emergency Contacts & Family */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-primary" />
                    {t("staffMember.profile.emergencyTitle")}
                  </h3>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.contactName")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.emergencyContactName || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.relationship")}</span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.emergencyContactRelationship || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-nx-line">
                    <span className="text-nx-ink-3">{t("staffMember.profile.contactPhone")}</span>
                    <span className="font-mono text-nx-ink">
                      {vm.personalRecord?.emergencyContactPhone || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-nx-ink-3">
                      {t("staffMember.profile.dependentsCount")}
                    </span>
                    <span className="font-bold text-nx-ink">
                      {vm.personalRecord?.dependentsCount ?? 0}
                    </span>
                  </div>
                </div>
              </Card>

              {/* Card 5: Occupational Fitness (Full width) */}
              <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink md:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 flex items-center gap-2">
                      <HeartPulse className="h-4 w-4 text-primary" />
                      {t("staffMember.profile.occupationalTitle")}
                    </h3>
                    <p className="text-[11px] text-nx-ink-3 mt-0.5">
                      {t("staffMember.profile.occupationalDesc")}
                    </p>
                  </div>
                  {(() => {
                    const status = vm.personalRecord?.medicalFitnessStatus;
                    switch (status) {
                      case "Fit":
                        return (
                          <Badge className="border-success/20 bg-success/10 text-success">
                            {t("staffMember.profile.fitnessStatusOptions.Fit")}
                          </Badge>
                        );
                      case "FitWithRestrictions":
                        return (
                          <Badge className="border-warning/20 bg-warning/10 text-warning">
                            {t("staffMember.profile.fitnessStatusOptions.FitWithRestrictions")}
                          </Badge>
                        );
                      case "Unfit":
                        return (
                          <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                            {t("staffMember.profile.fitnessStatusOptions.Unfit")}
                          </Badge>
                        );
                      case "UnderReview":
                        return (
                          <Badge className="border-info/20 bg-info/10 text-info">
                            {t("staffMember.profile.fitnessStatusOptions.UnderReview")}
                          </Badge>
                        );
                      default:
                        return (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
                            {t("staffMember.profile.fitnessStatusOptions.NotSpecified")}
                          </Badge>
                        );
                    }
                  })()}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-nx-line">
                  <div>
                    <span className="text-nx-ink-3 block mb-1">
                      {t("staffMember.profile.fitnessCertExpiry")}
                    </span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.medicalCertificateExpiryDate
                        ? formatHrmsDate(
                            vm.personalRecord.medicalCertificateExpiryDate,
                            language,
                          )
                        : t("staffMember.profile.noCertRecorded")}
                    </span>
                  </div>
                  <div>
                    <span className="text-nx-ink-3 block mb-1">
                      {t("staffMember.profile.occupationalRestrictions")}
                    </span>
                    <span className="font-medium text-nx-ink">
                      {vm.personalRecord?.medicalRestrictions ||
                        t("staffMember.profile.noneRecorded")}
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
                {t("staffMember.documentsSection.title")}
              </h2>
              <p className="text-xs text-nx-ink-3">{t("staffMember.documentsSection.subtitle")}</p>
            </div>
            <Button onClick={vm.openUploadDoc} className="font-medium gap-2 shrink-0">
              <Upload className="h-4 w-4" />
              {t("staffMember.documentsSection.uploadDocument")}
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
                {t("staffMember.documentsSection.noDocuments")}
              </h3>
              <p className="mt-1 text-xs text-nx-ink-3 max-w-sm mx-auto">
                {t("staffMember.documentsSection.noDocumentsDesc")}
              </p>
              <Button onClick={vm.openUploadDoc} className="mt-4 font-medium gap-2">
                <Upload className="h-4 w-4" />
                {t("staffMember.documentsSection.uploadFirst")}
              </Button>
            </Card>
          ) : (
            <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
              <div className="divide-y divide-nx-line text-xs">
                {vm.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-nx-ink">{doc.title}</span>
                        <Badge className="border-primary/20 bg-primary/10 text-primary">
                          {doc.documentType}
                        </Badge>
                        {doc.isConfidential && (
                          <Badge className="border-nx-line bg-nx-raised text-nx-ink-3 text-[10px] flex items-center gap-1">
                            <Lock className="h-2.5 w-2.5" />{" "}
                            {t("staffMember.documentsSection.confidential")}
                          </Badge>
                        )}
                        {doc.isExpired && (
                          <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
                            {t("staffMember.documentsSection.expired")}
                          </Badge>
                        )}
                        {doc.expiringSoon && !doc.isExpired && (
                          <Badge className="border-warning/20 bg-warning/10 text-warning">
                            {t("staffMember.documentsSection.expiringSoon")}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-nx-ink-3 text-[11px]">
                        <span>
                          {t("staffMember.documentsSection.fileLabel")}: {doc.fileName}
                        </span>
                        {doc.fileSize && <span>• {(doc.fileSize / 1024).toFixed(0)} KB</span>}
                        {doc.issueDate && (
                          <span>
                            • {t("staffMember.documentsSection.issuedLabel")}:{" "}
                            {formatHrmsDate(doc.issueDate, language)}
                          </span>
                        )}
                        {doc.expiryDate && (
                          <span>
                            • {t("staffMember.documentsSection.expiresLabel")}:{" "}
                            {formatHrmsDate(doc.expiryDate, language)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => vm.handleDownloadDocument(doc)}
                        className="h-8 px-2 text-primary hover:bg-nx-raised gap-1"
                        title={t("staffMember.documentsSection.download")}
                      >
                        <Download className="h-3.5 w-3.5" />
                        {t("staffMember.documentsSection.download")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDocToDelete(doc.id)}
                        className="h-8 px-2 text-destructive hover:bg-nx-raised"
                        title={t("staffMember.documentsSection.delete")}
                        aria-label={t("staffMember.documentsSection.delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <ConfirmationDialog
            open={!!docToDelete}
            onOpenChange={(open) => {
              if (!open) setDocToDelete(null);
            }}
            title={t("staffMember.documentsSection.deleteConfirmTitle")}
            description={t("staffMember.documentsSection.deleteConfirmPrompt")}
            confirmText={t("staffMember.documentsSection.delete")}
            cancelText={t("staffMember.documentsSection.cancelButton")}
            variant="destructive"
            onConfirm={() => {
              if (!docToDelete) return;
              void vm.handleDeleteDocument(docToDelete);
              setDocToDelete(null);
            }}
          />
        </div>
      )}
    </>
  );
}
