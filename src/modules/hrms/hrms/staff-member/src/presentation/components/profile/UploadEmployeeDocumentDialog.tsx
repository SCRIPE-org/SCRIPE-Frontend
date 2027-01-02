"use client";
import { AlertCircle, Upload } from "lucide-react";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";
type Props = {
  vm: Pick<
    EmployeeProfileVm,
    | "isUploadDocOpen"
    | "setIsUploadDocOpen"
    | "docSubmitError"
    | "uploadDocForm"
    | "setUploadDocForm"
    | "isSubmittingDoc"
    | "handleCreateDocument"
  >;
};
export function UploadEmployeeDocumentDialog({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <Dialog open={vm.isUploadDocOpen} onOpenChange={vm.setIsUploadDocOpen}>
      <DialogContent className="max-w-lg border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            {t("staffMember.documentsSection.uploadModalTitle")}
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
              {t("staffMember.documentsSection.documentTypeLabel")}
            </Label>
            <Select
              value={vm.uploadDocForm.documentType}
              onValueChange={(val) => vm.setUploadDocForm((p) => ({ ...p, documentType: val }))}
            >
              <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                <SelectValue placeholder={t("staffMember.documentsSection.selectDocumentType")} />
              </SelectTrigger>
              <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                <SelectItem value="NationalId">
                  {t("staffMember.documentsSection.types.NationalId")}
                </SelectItem>
                <SelectItem value="Passport">
                  {t("staffMember.documentsSection.types.Passport")}
                </SelectItem>
                <SelectItem value="EducationalDegree">
                  {t("staffMember.documentsSection.types.EducationalDegree")}
                </SelectItem>
                <SelectItem value="Contract">
                  {t("staffMember.documentsSection.types.Contract")}
                </SelectItem>
                <SelectItem value="WorkPermit">
                  {t("staffMember.documentsSection.types.WorkPermit")}
                </SelectItem>
                <SelectItem value="MedicalFitness">
                  {t("staffMember.documentsSection.types.MedicalFitness")}
                </SelectItem>
                <SelectItem value="CriminalRecordCheck">
                  {t("staffMember.documentsSection.types.CriminalRecordCheck")}
                </SelectItem>
                <SelectItem value="SocialInsuranceForm">
                  {t("staffMember.documentsSection.types.SocialInsuranceForm")}
                </SelectItem>
                <SelectItem value="TaxDocument">
                  {t("staffMember.documentsSection.types.TaxDocument")}
                </SelectItem>
                <SelectItem value="Other">
                  {t("staffMember.documentsSection.types.Other")}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="doc-title" className="text-xs font-medium text-nx-ink-2">
              {t("staffMember.documentsSection.documentTitleLabel")}
            </Label>
            <Input
              id="doc-title"
              dir="auto"
              placeholder={t("staffMember.documentsSection.documentTitlePlaceholder")}
              value={vm.uploadDocForm.title}
              onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, title: e.target.value }))}
              required
              className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="doc-file-name" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.fileNameLabel")}
              </Label>
              <Input
                id="doc-file-name"
                dir="ltr"
                placeholder={t("staffMember.documentsSection.fileNamePlaceholder")}
                value={vm.uploadDocForm.fileName}
                onChange={(e) => vm.setUploadDocForm((p) => ({ ...p, fileName: e.target.value }))}
                required
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink text-start"
              />
            </div>
            <div>
              <Label htmlFor="doc-media-id" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.mediaIdLabel")}
              </Label>
              <Input
                id="doc-media-id"
                dir="ltr"
                placeholder="doc-..."
                value={vm.uploadDocForm.documentMediaId}
                onChange={(e) =>
                  vm.setUploadDocForm((p) => ({ ...p, documentMediaId: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-start"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="doc-issue-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.issueDateLabel")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="doc-issue-date"
                  value={vm.uploadDocForm.issueDate}
                  onChange={(val) => vm.setUploadDocForm((p) => ({ ...p, issueDate: val }))}
                  maxDate={vm.uploadDocForm.expiryDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.documentsSection.issueDateLabel")}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="doc-expiry-date" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.documentsSection.expiryDateLabel")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="doc-expiry-date"
                  value={vm.uploadDocForm.expiryDate}
                  onChange={(val) => vm.setUploadDocForm((p) => ({ ...p, expiryDate: val }))}
                  minDate={vm.uploadDocForm.issueDate || undefined}
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.documentsSection.expiryDateLabel")}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Checkbox
              id="doc-confidential"
              checked={vm.uploadDocForm.isConfidential}
              onCheckedChange={(checked) =>
                vm.setUploadDocForm((p) => ({ ...p, isConfidential: Boolean(checked) }))
              }
            />
            <Label
              htmlFor="doc-confidential"
              className="text-xs font-medium text-nx-ink cursor-pointer"
            >
              {t("staffMember.documentsSection.confidentialDesc")}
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
            {t("staffMember.documentsSection.cancelButton")}
          </Button>
          <Button
            type="button"
            disabled={
              vm.isSubmittingDoc ||
              !vm.uploadDocForm.title.trim() ||
              !vm.uploadDocForm.fileName.trim()
            }
            onClick={vm.handleCreateDocument}
            className="font-medium"
          >
            {vm.isSubmittingDoc
              ? t("staffMember.documentsSection.uploading")
              : t("staffMember.documentsSection.attachButton")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
