"use client";
import { AlertCircle, User } from "lucide-react";
import { Button } from "@core/ui/button";
import { DatePicker } from "@core/ui/date-picker";
import { Input } from "@core/ui/input";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@core/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { isEgyptianNationality, validateEgyptNationalId } from "@core/common/egypt-validation";
import { useI18n } from "@core/providers/i18n-provider";
import { getHrmsDateLocale } from "../../../../../shared/utils/hrmsDateFormat";
import type { EmployeeProfileVm } from "./profile-types";

function parseEgyptianNationalIdMeta(
  nid: string,
): { dateOfBirth: string; gender: "Male" | "Female" } | null {
  const trimmed = nid.trim();
  if (!validateEgyptNationalId(trimmed, "Egyptian").isValid || trimmed.length !== 14) {
    return null;
  }
  const century = trimmed[0] === "2" ? 1900 : 2000;
  const year = century + Number(trimmed.slice(1, 3));
  const month = trimmed.slice(3, 5);
  const day = trimmed.slice(5, 7);
  const genderDigit = Number(trimmed[12]);
  return {
    dateOfBirth: `${year}-${month}-${day}`,
    gender: genderDigit % 2 === 1 ? "Male" : "Female",
  };
}
type Props = {
  vm: Pick<
    EmployeeProfileVm,
    | "isEditPersonalOpen"
    | "setIsEditPersonalOpen"
    | "personalSaveError"
    | "editPersonalForm"
    | "setEditPersonalForm"
    | "personalRecord"
    | "isSavingPersonal"
    | "handleSavePersonal"
  >;
};
export function EmployeePersonalRecordDialog({ vm }: Props) {
  const { t, language } = useI18n();
  return (
    <Dialog open={vm.isEditPersonalOpen} onOpenChange={vm.setIsEditPersonalOpen}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto border-nx-line bg-nx-surface text-nx-ink">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-nx-ink flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            {t("staffMember.profile.editPersonalButton")}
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
            {t("staffMember.profile.demographicsTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pers-dob" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.dateOfBirth")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="pers-dob"
                  value={vm.editPersonalForm.dateOfBirth}
                  onChange={(val) =>
                    vm.setEditPersonalForm((p) => ({ ...p, dateOfBirth: val }))
                  }
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.profile.dateOfBirth")}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pers-gender" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.gender")}
              </Label>
              <Select
                value={vm.editPersonalForm.gender}
                onValueChange={(val) => vm.setEditPersonalForm((p) => ({ ...p, gender: val }))}
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectGender")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Male">
                    {t("staffMember.profile.genderOptions.Male")}
                  </SelectItem>
                  <SelectItem value="Female">
                    {t("staffMember.profile.genderOptions.Female")}
                  </SelectItem>
                  <SelectItem value="Other">
                    {t("staffMember.profile.genderOptions.Other")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="pers-nationality" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.nationality")}
              </Label>
              <Input
                id="pers-nationality"
                value={vm.editPersonalForm.nationality}
                placeholder={t("staffMember.profile.nationalityPlaceholder")}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, nationality: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
            <div>
              <Label htmlFor="pers-marital" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.maritalStatus")}
              </Label>
              <Select
                value={vm.editPersonalForm.maritalStatus}
                onValueChange={(val) =>
                  vm.setEditPersonalForm((p) => ({ ...p, maritalStatus: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectMaritalStatus")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Single">{t("staffMember.profile.marital.Single")}</SelectItem>
                  <SelectItem value="Married">
                    {t("staffMember.profile.marital.Married")}
                  </SelectItem>
                  <SelectItem value="Divorced">
                    {t("staffMember.profile.marital.Divorced")}
                  </SelectItem>
                  <SelectItem value="Widowed">
                    {t("staffMember.profile.marital.Widowed")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pers-military" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.militaryStatus")}
              </Label>
              <Select
                value={vm.editPersonalForm.militaryStatus}
                onValueChange={(val) =>
                  vm.setEditPersonalForm((p) => ({ ...p, militaryStatus: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectMilitaryStatus")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="NotApplicable">
                    {t("staffMember.profile.military.NotApplicable")}
                  </SelectItem>
                  <SelectItem value="Completed">
                    {t("staffMember.profile.military.Completed")}
                  </SelectItem>
                  <SelectItem value="Exempt">{t("staffMember.profile.military.Exempt")}</SelectItem>
                  <SelectItem value="Postponed">
                    {t("staffMember.profile.military.Postponed")}
                  </SelectItem>
                  <SelectItem value="CurrentlyServing">
                    {t("staffMember.profile.military.CurrentlyServing")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Section B: Government Identifiers */}
          <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
            {t("staffMember.profile.statutoryTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="pers-nid" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.nationalId")}
              </Label>
              <Input
                id="pers-nid"
                maxLength={isEgyptianNationality(vm.editPersonalForm.nationality) ? 14 : 50}
                dir="ltr"
                placeholder={
                  vm.personalRecord?.isMasked && vm.personalRecord.nationalId
                    ? vm.personalRecord.nationalId
                    : "2900101..."
                }
                value={vm.editPersonalForm.nationalId}
                onChange={(e) => {
                  const nextNid = e.target.value;
                  vm.setEditPersonalForm((p) => {
                    const updated = { ...p, nationalId: nextNid };
                    if (isEgyptianNationality(p.nationality)) {
                      const meta = parseEgyptianNationalIdMeta(nextNid);
                      if (meta) {
                        if (!p.dateOfBirth) updated.dateOfBirth = meta.dateOfBirth;
                        if (!p.gender) updated.gender = meta.gender;
                      }
                    }
                    return updated;
                  });
                }}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono text-start"
              />
              {vm.personalRecord?.isMasked && vm.personalRecord.nationalId && (
                <p className="mt-1 text-[11px] text-nx-ink-3">
                  {t("staffMember.profile.leaveBlankToKeep")}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="pers-soc-ins" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.socialInsuranceNumber")}
              </Label>
              <Input
                id="pers-soc-ins"
                placeholder={
                  vm.personalRecord?.isMasked && vm.personalRecord.socialInsuranceNumber
                    ? vm.personalRecord.socialInsuranceNumber
                    : "e.g. 12345678"
                }
                value={vm.editPersonalForm.socialInsuranceNumber}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, socialInsuranceNumber: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
            <div>
              <Label htmlFor="pers-tax-id" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.taxNumber")}
              </Label>
              <Input
                id="pers-tax-id"
                placeholder={
                  vm.personalRecord?.isMasked && vm.personalRecord.taxId
                    ? vm.personalRecord.taxId
                    : "e.g. 98765432"
                }
                value={vm.editPersonalForm.taxId}
                onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, taxId: e.target.value }))}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          {/* Section C: Banking Coordinates */}
          <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
            {t("staffMember.profile.bankingTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pers-bank" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.bankName")}
              </Label>
              <Input
                id="pers-bank"
                placeholder="e.g. National Bank of Egypt (NBE)"
                value={vm.editPersonalForm.bankName}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, bankName: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
            <div>
              <Label htmlFor="pers-acct" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.accountNumber")}
              </Label>
              <Input
                id="pers-acct"
                placeholder={
                  vm.personalRecord?.isMasked && vm.personalRecord.bankAccountNumber
                    ? vm.personalRecord.bankAccountNumber
                    : "e.g. 12345678901234"
                }
                value={vm.editPersonalForm.bankAccountNumber}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, bankAccountNumber: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
            <div>
              <Label htmlFor="pers-iban" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.iban")}
              </Label>
              <Input
                id="pers-iban"
                placeholder={
                  vm.personalRecord?.isMasked && vm.personalRecord.iban
                    ? vm.personalRecord.iban
                    : "e.g. EG120000..."
                }
                value={vm.editPersonalForm.iban}
                onChange={(e) => vm.setEditPersonalForm((p) => ({ ...p, iban: e.target.value }))}
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
            <div>
              <Label htmlFor="pers-swift" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.swift")}
              </Label>
              <Input
                id="pers-swift"
                placeholder="e.g. NBEGEGCX"
                value={vm.editPersonalForm.swiftCode}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, swiftCode: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          {/* Section D: Emergency Contacts & Family */}
          <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
            {t("staffMember.profile.emergencyTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pers-emg-name" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.contactName")}
              </Label>
              <Input
                id="pers-emg-name"
                value={vm.editPersonalForm.emergencyContactName}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, emergencyContactName: e.target.value }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
            <div>
              <Label htmlFor="pers-emg-rel" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.relationship")}
              </Label>
              <Input
                id="pers-emg-rel"
                placeholder="e.g. Spouse, Parent, Sibling"
                value={vm.editPersonalForm.emergencyContactRelationship}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({
                    ...p,
                    emergencyContactRelationship: e.target.value,
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink"
              />
            </div>
            <div>
              <Label htmlFor="pers-emg-phone" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.contactPhone")}
              </Label>
              <div className="mt-1">
                <PhoneInput
                  id="pers-emg-phone"
                  defaultCountry="EG"
                  value={vm.editPersonalForm.emergencyContactPhone}
                  onChange={(val) =>
                    vm.setEditPersonalForm((p) => ({ ...p, emergencyContactPhone: val }))
                  }
                  placeholder="+20 100 123 4567"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pers-dependents" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.dependentsCount")}
              </Label>
              <Input
                id="pers-dependents"
                type="number"
                min={0}
                value={vm.editPersonalForm.dependentsCount}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({
                    ...p,
                    dependentsCount: Number(e.target.value),
                  }))
                }
                className="mt-1 border-nx-line bg-nx-surface text-nx-ink font-mono"
              />
            </div>
          </div>

          {/* Section E: Occupational Fitness */}
          <h4 className="text-xs font-semibold uppercase tracking-wider text-nx-ink-3 pt-2 pb-1 border-b border-nx-line">
            {t("staffMember.profile.occupationalTitle")}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="pers-fitness-status" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.fitnessStatus")}
              </Label>
              <Select
                value={vm.editPersonalForm.medicalFitnessStatus}
                onValueChange={(val) =>
                  vm.setEditPersonalForm((p) => ({ ...p, medicalFitnessStatus: val }))
                }
              >
                <SelectTrigger className="mt-1 border-nx-line bg-nx-surface text-nx-ink">
                  <SelectValue placeholder={t("staffMember.profile.selectFitnessStatus")} />
                </SelectTrigger>
                <SelectContent className="border-nx-line bg-nx-surface text-nx-ink">
                  <SelectItem value="Fit">
                    {t("staffMember.profile.fitnessStatusOptions.Fit")}
                  </SelectItem>
                  <SelectItem value="FitWithRestrictions">
                    {t("staffMember.profile.fitnessStatusOptions.FitWithRestrictions")}
                  </SelectItem>
                  <SelectItem value="Unfit">
                    {t("staffMember.profile.fitnessStatusOptions.Unfit")}
                  </SelectItem>
                  <SelectItem value="UnderReview">
                    {t("staffMember.profile.fitnessStatusOptions.UnderReview")}
                  </SelectItem>
                  <SelectItem value="NotSpecified">
                    {t("staffMember.profile.fitnessStatusOptions.NotSpecified")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="pers-cert-exp" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.fitnessCertExpiry")}
              </Label>
              <div className="mt-1">
                <DatePicker
                  id="pers-cert-exp"
                  value={vm.editPersonalForm.medicalCertificateExpiryDate}
                  onChange={(val) =>
                    vm.setEditPersonalForm((p) => ({
                      ...p,
                      medicalCertificateExpiryDate: val,
                    }))
                  }
                  locale={getHrmsDateLocale(language)}
                  aria-label={t("staffMember.profile.fitnessCertExpiry")}
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="pers-restrictions" className="text-xs font-medium text-nx-ink-2">
                {t("staffMember.profile.occupationalRestrictions")}
              </Label>
              <Input
                id="pers-restrictions"
                placeholder="e.g. No heavy lifting > 15kg, indoor duties only"
                value={vm.editPersonalForm.medicalRestrictions}
                onChange={(e) =>
                  vm.setEditPersonalForm((p) => ({ ...p, medicalRestrictions: e.target.value }))
                }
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
            {t("staffMember.directory.cancelButton")}
          </Button>
          <Button
            type="button"
            disabled={vm.isSavingPersonal}
            onClick={vm.handleSavePersonal}
            className="font-medium"
          >
            {vm.isSavingPersonal ? "..." : t("staffMember.profile.savePersonalButton")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
