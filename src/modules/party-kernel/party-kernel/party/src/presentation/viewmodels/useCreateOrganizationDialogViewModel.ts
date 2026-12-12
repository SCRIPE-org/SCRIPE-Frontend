"use client";

import { useState, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { getPartyKernelContainer } from "../../../../di";
import type { CreateOrganizationParams } from "../../domain/interfaces/IPartyRepository";

export interface OrgPartialSaveState {
  partyId: string;
  legalName: string;
  failedPhone?: string;
  failedEmail?: string;
  errorMessage?: string;
  idempotencyKey?: string;
}

export interface UseCreateOrganizationDialogViewModelArgs {
  onOpenChange: (open: boolean) => void;
  onSubmit: (params: CreateOrganizationParams) => Promise<string>;
  onSuccessNavigate?: (partyId: string) => void;
}

/**
 * ViewModel managing CreateOrganizationDialog form state, idempotency keys,
 * and partial contact-point recovery retries via PartyKernel DI.
 */
export function useCreateOrganizationDialogViewModel({
  onOpenChange,
  onSubmit,
  onSuccessNavigate,
}: UseCreateOrganizationDialogViewModelArgs) {
  const { t } = useI18n();

  const [legalName, setLegalName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "",
  );
  const lastPayloadRef = useRef<string>("");
  const [partialSaveState, setPartialSaveState] = useState<OrgPartialSaveState | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const resetForm = () => {
    setLegalName("");
    setDisplayName("");
    setTaxId("");
    setPhone("");
    setEmail("");
    setError(null);
    setPartialSaveState(null);
    setRetryError(null);
    lastPayloadRef.current = "";
    setIdempotencyKey(
      typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "",
    );
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const handleRetryAttach = async () => {
    if (!partialSaveState) return;
    try {
      setIsRetrying(true);
      setRetryError(null);
      const { partyRepository, contactPointRepository } = getPartyKernelContainer();

      let existingContacts: { value: string; type: string }[] = [];
      try {
        if (contactPointRepository) {
          const res = await contactPointRepository.getAll({ page: 1, pageSize: 50 });
          existingContacts = res.items.filter((c) => c.partyId === partialSaveState.partyId);
        }
      } catch {
        // Fall back to safe write
      }

      if (
        partialSaveState.failedPhone &&
        !existingContacts.some((c) => c.value === partialSaveState.failedPhone)
      ) {
        await partyRepository.addContactPoint({
          partyId: partialSaveState.partyId,
          type: "Phone",
          value: partialSaveState.failedPhone,
          isPrimary: true,
          idempotencyKey: partialSaveState.idempotencyKey
            ? `${partialSaveState.idempotencyKey}:phone`
            : undefined,
        });
      }
      if (
        partialSaveState.failedEmail &&
        !existingContacts.some((c) => c.value === partialSaveState.failedEmail)
      ) {
        await partyRepository.addContactPoint({
          partyId: partialSaveState.partyId,
          type: "Email",
          value: partialSaveState.failedEmail,
          isPrimary: true,
          idempotencyKey: partialSaveState.idempotencyKey
            ? `${partialSaveState.idempotencyKey}:email`
            : undefined,
        });
      }

      const partyId = partialSaveState.partyId;
      handleClose();
      if (onSuccessNavigate && partyId) {
        onSuccessNavigate(partyId);
      }
    } catch (err: unknown) {
      setRetryError(err instanceof Error ? err.message : "Failed to attach contact points");
    } finally {
      setIsRetrying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedLegal = legalName.trim();
    if (!trimmedLegal) {
      setError(t("party.dialog.legalNameRequired") || "Legal Business Name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      let failedAttachment: { error: Error; partyId: string } | null = null;

      const currentPayload = JSON.stringify({
        legalName: trimmedLegal,
        displayName: displayName.trim(),
        taxId: taxId.trim(),
        phone: phone.trim(),
        email: email.trim(),
      });

      let currentKey = idempotencyKey;
      if (lastPayloadRef.current && lastPayloadRef.current !== currentPayload) {
        currentKey =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `key-${Date.now()}`;
        setIdempotencyKey(currentKey);
      } else if (!currentKey) {
        currentKey =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `key-${Date.now()}`;
        setIdempotencyKey(currentKey);
      }
      lastPayloadRef.current = currentPayload;

      const partyId = await onSubmit({
        legalName: trimmedLegal,
        displayName: displayName.trim() || undefined,
        taxId: taxId.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        idempotencyKey: currentKey || undefined,
        onContactPointFailure: (err, pId) => {
          failedAttachment = { error: err, partyId: pId };
        },
      });

      if (failedAttachment) {
        setPartialSaveState({
          partyId,
          legalName: trimmedLegal,
          failedPhone: phone.trim() || undefined,
          failedEmail: email.trim() || undefined,
          idempotencyKey: currentKey || undefined,
          errorMessage:
            (failedAttachment as { error: Error }).error.message ||
            t("party.dialog.partialSaveDesc") ||
            "Contact point service failed to attach",
        });
        return;
      }

      handleClose();
      if (onSuccessNavigate && partyId) {
        onSuccessNavigate(partyId);
      }
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : "Failed to create organization";
      if (
        rawMessage.includes("QuotaExceeded") ||
        rawMessage.includes("limit reached") ||
        rawMessage.includes("quota")
      ) {
        setError(
          t("party.errors.quotaExceeded") ||
            "Maximum party profiles limit reached for your tenant subscription. Contact your administrator.",
        );
      } else {
        setError(rawMessage);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    t,
    legalName,
    setLegalName,
    displayName,
    setDisplayName,
    taxId,
    setTaxId,
    phone,
    setPhone,
    email,
    setEmail,
    error,
    setError,
    isSubmitting,
    partialSaveState,
    isRetrying,
    retryError,
    handleClose,
    handleRetryAttach,
    handleSubmit,
  };
}
