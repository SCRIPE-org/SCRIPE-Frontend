"use client";

import { useState, useMemo, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { getContactsContainer } from "../../../../di";
import type { CreatePersonParams } from "../../domain/interfaces/IContactRepository";
import { retryAttachContactPoints } from "../utils/retryAttachContactPoints";

export interface PersonPartialSaveState {
  contactId: string;
  fullName: string;
  failedPhone?: string;
  failedEmail?: string;
  errorMessage: string;
  idempotencyKey?: string;
}

export interface UseCreatePersonDialogViewModelArgs {
  onOpenChange: (open: boolean) => void;
  onSubmit: (params: CreatePersonParams) => Promise<string>;
  onSuccessNavigate?: (contactId: string) => void;
  existingContactNames?: string[];
}

/**
 * ViewModel managing CreatePersonDialog form state, duplicate hints,
 * idempotency keys, and partial contact-point recovery retries.
 */
export function useCreatePersonDialogViewModel({
  onOpenChange,
  onSubmit,
  onSuccessNavigate,
  existingContactNames = [],
}: UseCreatePersonDialogViewModelArgs) {
  const { t } = useI18n();

  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [givenName, setGivenName] = useState("");
  const [middleNames, setMiddleNames] = useState("");
  const [familyName, setFamilyName] = useState("");
  const [showAdditionalNames, setShowAdditionalNames] = useState(false);

  const [dateOfBirth, setDateOfBirth] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [partialSaveState, setPartialSaveState] = useState<PersonPartialSaveState | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "",
  );
  const lastPayloadRef = useRef<string>("");

  const isPossibleDuplicate = useMemo(() => {
    const trimmed = fullName.trim().toLowerCase();
    if (!trimmed || trimmed.length < 3) return false;
    return existingContactNames.some((name) => name.toLowerCase() === trimmed);
  }, [fullName, existingContactNames]);

  const resetForm = () => {
    setFullName("");
    setDisplayName("");
    setGivenName("");
    setMiddleNames("");
    setFamilyName("");
    setShowAdditionalNames(false);
    setDateOfBirth("");
    setIsMinor(false);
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
      await retryAttachContactPoints(partialSaveState);

      const contactId = partialSaveState.contactId;
      handleClose();
      if (onSuccessNavigate && contactId) {
        onSuccessNavigate(contactId);
      }
    } catch (err: unknown) {
      setRetryError(err instanceof Error ? err.message : "Failed to attach contact points");
    } finally {
      setIsRetrying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setError(t("contact.dialog.nameRequired") || "Full Name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      let failedAttachment: { error: Error; contactId: string } | null = null;

      const currentPayload = JSON.stringify({
        fullName: trimmedName,
        displayName: displayName.trim(),
        givenName: givenName.trim(),
        middleNames: middleNames.trim(),
        familyName: familyName.trim(),
        dateOfBirth,
        isMinor,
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

      const contactId = await onSubmit({
        fullName: trimmedName,
        displayName: displayName.trim() || undefined,
        givenName: givenName.trim() || undefined,
        middleNames: middleNames.trim() || undefined,
        familyName: familyName.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        isMinor,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        idempotencyKey: currentKey || undefined,
        onContactPointFailure: (err, pId) => {
          failedAttachment = { error: err, contactId: pId };
        },
      });

      if (failedAttachment) {
        setPartialSaveState({
          contactId,
          fullName: trimmedName,
          failedPhone: phone.trim() || undefined,
          failedEmail: email.trim() || undefined,
          idempotencyKey: currentKey || undefined,
          errorMessage:
            (failedAttachment as { error: Error }).error.message ||
            t("contact.dialog.partialSaveDesc") ||
            "Contact point service failed to attach",
        });
        return;
      }

      handleClose();
      if (onSuccessNavigate && contactId) {
        onSuccessNavigate(contactId);
      }
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : "Failed to create person";
      if (rawMessage.includes("QuotaExceeded") || rawMessage.includes("quota")) {
        setError(
          t("contact.errors.quotaExceeded") ||
            "Maximum contact profiles limit reached for your tenant subscription. Contact your operator.",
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
    fullName,
    setFullName,
    displayName,
    setDisplayName,
    givenName,
    setGivenName,
    middleNames,
    setMiddleNames,
    familyName,
    setFamilyName,
    showAdditionalNames,
    setShowAdditionalNames,
    dateOfBirth,
    setDateOfBirth,
    isMinor,
    setIsMinor,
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
    isPossibleDuplicate,
    handleClose,
    handleRetryAttach,
    handleSubmit,
  };
}
