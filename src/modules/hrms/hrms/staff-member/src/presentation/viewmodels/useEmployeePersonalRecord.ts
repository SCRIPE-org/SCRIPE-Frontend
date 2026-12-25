"use client";
import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { StaffPersonalRecord } from "../../domain/entities/StaffPersonalRecord";
import {
  validateHrmsPhone,
  validateHrmsNationalId,
  getValidationErrorText,
} from "../../../../shared/validation/egyptValidation";

export function useEmployeePersonalRecord(id: string, isCurrent: () => boolean) {
  const { language, t } = useI18n();
  const personalRecordRepo = hrmsContainer.personalRecordRepository;
  const [personalRecord, setPersonalRecord] = useState<StaffPersonalRecord | null>(null);
  const [isLoadingPersonal, setIsLoadingPersonal] = useState(false);
  const [personalError, setPersonalError] = useState<string | null>(null);
  const [isEditPersonalOpen, setIsEditPersonalOpen] = useState(false);
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);
  const [personalSaveError, setPersonalSaveError] = useState<string | null>(null);

  const [editPersonalForm, setEditPersonalForm] = useState({
    dateOfBirth: "",
    gender: "",
    nationality: "",
    maritalStatus: "Single",
    militaryStatus: "NotApplicable",
    nationalId: "",
    socialInsuranceNumber: "",
    taxId: "",
    emergencyContactName: "",
    emergencyContactRelationship: "",
    emergencyContactPhone: "",
    dependentsCount: 0,
    bankName: "",
    bankAccountNumber: "",
    iban: "",
    swiftCode: "",
    medicalFitnessStatus: "Fit",
    medicalCertificateExpiryDate: "",
    medicalRestrictions: "",
    notes: "",
  });

  const loadPersonalRecord = useCallback(async () => {
    if (!isCurrent()) return;
    setIsLoadingPersonal(true);
    setPersonalError(null);
    try {
      const rec = await personalRecordRepo.getByStaffMemberId(id);
      setPersonalRecord(rec);
    } catch (err: unknown) {
      setPersonalError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.personal"),
      );
    } finally {
      setIsLoadingPersonal(false);
    }
  }, [id, personalRecordRepo, isCurrent, t]);

  const openEditPersonal = () => {
    setPersonalSaveError(null);
    const masked = Boolean(personalRecord?.isMasked);
    setEditPersonalForm({
      dateOfBirth: personalRecord?.dateOfBirth ? personalRecord.dateOfBirth.split("T")[0] : "",
      gender: personalRecord?.gender || "",
      nationality: personalRecord?.nationality || "",
      maritalStatus: personalRecord?.maritalStatus || "Single",
      militaryStatus: personalRecord?.militaryStatus || "NotApplicable",
      nationalId: masked ? "" : personalRecord?.nationalId || "",
      socialInsuranceNumber: masked ? "" : personalRecord?.socialInsuranceNumber || "",
      taxId: masked ? "" : personalRecord?.taxId || "",
      emergencyContactName: personalRecord?.emergencyContactName || "",
      emergencyContactRelationship: personalRecord?.emergencyContactRelationship || "",
      emergencyContactPhone: personalRecord?.emergencyContactPhone || "",
      dependentsCount: personalRecord?.dependentsCount ?? 0,
      bankName: personalRecord?.bankName || "",
      bankAccountNumber: masked ? "" : personalRecord?.bankAccountNumber || "",
      iban: masked ? "" : personalRecord?.iban || "",
      swiftCode: personalRecord?.swiftCode || "",
      medicalFitnessStatus: personalRecord?.medicalFitnessStatus || "Fit",
      medicalCertificateExpiryDate: personalRecord?.medicalCertificateExpiryDate
        ? personalRecord.medicalCertificateExpiryDate.split("T")[0]
        : "",
      medicalRestrictions: personalRecord?.medicalRestrictions || "",
      notes: personalRecord?.notes || "",
    });
    setIsEditPersonalOpen(true);
  };

  const handleSavePersonal = async () => {
    setPersonalSaveError(null);

    const maskedFields = [
      editPersonalForm.nationalId,
      editPersonalForm.socialInsuranceNumber,
      editPersonalForm.taxId,
      editPersonalForm.bankAccountNumber,
      editPersonalForm.iban,
    ];
    if (maskedFields.some((val) => val.includes("*"))) {
      setPersonalSaveError(t("staffMember.profileErrors.masked"));
      return;
    }

    const nidInput = editPersonalForm.nationalId.trim() || null;
    const nidValidation = validateHrmsNationalId(
      nidInput,
      editPersonalForm.nationality.trim() || null,
    );
    if (!nidValidation.isValid) {
      setPersonalSaveError(getValidationErrorText(nidValidation, language));
      return;
    }

    const emergencyPhoneValidation = validateHrmsPhone(
      editPersonalForm.emergencyContactPhone.trim() || null,
    );
    if (!emergencyPhoneValidation.isValid) {
      setPersonalSaveError(getValidationErrorText(emergencyPhoneValidation, language));
      return;
    }

    setIsSavingPersonal(true);
    try {
      const isMasked = Boolean(personalRecord?.isMasked);
      const clearFields: string[] = [];
      const payload: Parameters<typeof personalRecordRepo.upsert>[1] = {
        dateOfBirth: editPersonalForm.dateOfBirth
          ? new Date(editPersonalForm.dateOfBirth).toISOString()
          : null,
        gender: editPersonalForm.gender.trim() || null,
        nationality: editPersonalForm.nationality.trim() || null,
        maritalStatus: editPersonalForm.maritalStatus.trim() || null,
        militaryStatus: editPersonalForm.militaryStatus,
        emergencyContactName: editPersonalForm.emergencyContactName.trim() || null,
        emergencyContactRelationship: editPersonalForm.emergencyContactRelationship.trim() || null,
        emergencyContactPhone: emergencyPhoneValidation.normalized ?? null,
        dependentsCount: Number(editPersonalForm.dependentsCount) || 0,
        bankName: editPersonalForm.bankName.trim() || null,
        swiftCode: editPersonalForm.swiftCode.trim() || null,
        medicalFitnessStatus: editPersonalForm.medicalFitnessStatus,
        medicalCertificateExpiryDate: editPersonalForm.medicalCertificateExpiryDate
          ? new Date(editPersonalForm.medicalCertificateExpiryDate).toISOString()
          : null,
        medicalRestrictions: editPersonalForm.medicalRestrictions.trim() || null,
        notes: editPersonalForm.notes.trim() || null,
      };

      const applySensitiveField = (
        field: "nationalId" | "socialInsuranceNumber" | "taxId" | "bankAccountNumber" | "iban",
        submitted: string | null | undefined,
        existingValue: string | null | undefined,
      ) => {
        const cleaned = submitted?.trim() ? submitted.trim() : null;
        if (cleaned !== null) {
          payload[field] = cleaned;
          return;
        }
        // Masked records leave blank inputs untouched -> omit field so backend preserves stored value.
        if (isMasked) return;
        // Unmasked records: only emit explicit clear when a previously stored value was cleared by the user.
        if (existingValue && existingValue.trim().length > 0) {
          payload[field] = null;
          clearFields.push(field);
        }
      };

      applySensitiveField("nationalId", nidValidation.normalized, personalRecord?.nationalId);
      applySensitiveField(
        "socialInsuranceNumber",
        editPersonalForm.socialInsuranceNumber,
        personalRecord?.socialInsuranceNumber,
      );
      applySensitiveField("taxId", editPersonalForm.taxId, personalRecord?.taxId);
      applySensitiveField(
        "bankAccountNumber",
        editPersonalForm.bankAccountNumber,
        personalRecord?.bankAccountNumber,
      );
      applySensitiveField("iban", editPersonalForm.iban, personalRecord?.iban);

      if (clearFields.length > 0) {
        payload.clearFields = clearFields;
      }

      const updated = await personalRecordRepo.upsert(id, payload);
      setPersonalRecord(updated);
      setIsEditPersonalOpen(false);
    } catch (err: unknown) {
      setPersonalSaveError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.personalUpdate"),
      );
    } finally {
      setIsSavingPersonal(false);
    }
  };

  return {
    personalRecord,
    isLoadingPersonal,
    personalError,
    loadPersonalRecord,
    isEditPersonalOpen,
    setIsEditPersonalOpen,
    isSavingPersonal,
    personalSaveError,
    setPersonalSaveError,
    editPersonalForm,
    setEditPersonalForm,
    openEditPersonal,
    handleSavePersonal,
  };
}
