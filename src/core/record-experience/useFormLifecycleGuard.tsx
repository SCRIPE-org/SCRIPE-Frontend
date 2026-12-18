"use client";

/**
 * useFormLifecycleGuard — Shared Universal Form Lifecycle, Dirty/Draft Guard & Conflict Recovery (`SCRIPE-820`).
 *
 * Implements V07.1 S05 (`S05-DEC-04` / `UX-V07-01` / `UX-V07-05`):
 *  - Accessible dirty-state guard (`ConfirmationDialog` — ZERO browser `window.confirm()`)
 *    with `Keep editing`, `Discard changes`, and `Save & continue` (switches ONLY after server save succeeds).
 *  - Tenant + Actor + Registry + Record scoped draft recovery in `sessionStorage` with opt-out
 *    (`disableDraftPersistence`) for sensitive records (`0` cross-tenant/cross-record leakage).
 *  - Server/client validation error mapping + `focusFirstActionableError` revealing hidden tabs/sections.
 *  - Optimistic concurrency (`409 Conflict`) snapshot preservation + `reloadServerVersion` / retry.
 *  - Per-attempt `idempotencyKey` preventing duplicate submissions on double-click.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import type { FormConflictSnapshot, FormLifecycleStatus } from "./types";

const DRAFT_STORAGE_PREFIX = "scripe:record-draft:v1";

function createAttemptIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rec-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildScopedDraftKey(params: {
  tenantId: string | null | undefined;
  actorId: string | null | undefined;
  registryKey: string;
  recordId: string;
}): string {
  const safeTenant =
    params.tenantId && params.tenantId.trim().length > 0 ? params.tenantId.trim() : "platform";
  const safeActor =
    params.actorId && params.actorId.trim().length > 0 ? params.actorId.trim() : "anonymous";
  return `${DRAFT_STORAGE_PREFIX}:${safeTenant}::${safeActor}::${params.registryKey}::${params.recordId}`;
}

export function readScopedDraft<TValues>(storageKey: string): TValues | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as TValues;
  } catch {
    return null;
  }
}

export function writeScopedDraft<TValues>(storageKey: string, values: TValues): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(values));
  } catch {
    /* ignore quota or restricted sessionStorage */
  }
}

export function clearScopedDraft(storageKey: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    /* ignore */
  }
}

/**
 * Reveals any collapsed section / inactive tab owning the first invalid field, scrolls the
 * control cleanly above docked sticky footers, and moves focus without clearing entered values.
 */
export function focusFirstActionableError(
  fieldErrors: Record<string, string>,
  container: HTMLElement | null,
  onRevealHiddenField?: (fieldName: string) => void,
): string | null {
  const firstField = Object.keys(fieldErrors).find((k) => Boolean(fieldErrors[k]));
  if (!firstField) return null;

  onRevealHiddenField?.(firstField);

  const focusControl = () => {
    const root: Document | HTMLElement = container ?? document;
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(firstField)
        : firstField.replace(/"/g, '\\"');
    const el =
      root.querySelector<HTMLElement>(
        `[name="${escaped}"], [data-field="${escaped}"], #${escaped}`,
      ) ?? root.querySelector<HTMLElement>('[aria-invalid="true"]');

    if (el) {
      el.scrollIntoView?.({ block: "center", behavior: "auto" });
      el.focus();
    }
  };

  if (typeof window !== "undefined" && onRevealHiddenField) {
    window.requestAnimationFrame(focusControl);
  } else {
    focusControl();
  }

  return firstField;
}

export interface SaveRecordOutcome {
  ok: boolean;
  fieldErrors?: Record<string, string>;
  conflict?: FormConflictSnapshot;
  errorMessage?: string;
}

export interface UseFormLifecycleGuardOptions<TValues extends Record<string, unknown>> {
  tenantId: string | null | undefined;
  actorId: string | null | undefined;
  registryKey: string;
  recordId: string;
  initialValues: TValues;
  /** Disable session draft persistence for sensitive credentials/secrets (`S05-DEC-04`). */
  disableDraftPersistence?: boolean;
  /** Server save handler returning structured outcome (validation errors, 409 conflict, or success). */
  onSave?: (values: TValues, meta: { idempotencyKey: string }) => Promise<SaveRecordOutcome>;
  /** Optional callback to expand collapsed section or activate hidden tab containing an invalid field. */
  onRevealHiddenField?: (fieldName: string) => void;
  /** Optional form container ref used by `focusFirstActionableError`. */
  formContainerRef?: React.RefObject<HTMLElement | null>;
}

export function useFormLifecycleGuard<TValues extends Record<string, unknown>>({
  tenantId,
  actorId,
  registryKey,
  recordId,
  initialValues,
  disableDraftPersistence = false,
  onSave,
  onRevealHiddenField,
  formContainerRef,
}: UseFormLifecycleGuardOptions<TValues>) {
  const { t, direction } = useI18n();
  const draftKey = buildScopedDraftKey({ tenantId, actorId, registryKey, recordId });

  const [state, setState] = useState<{
    draftKey: string;
    values: TValues;
    baseline: TValues;
    restoredFromDraft: boolean;
  }>(() => {
    const existing = disableDraftPersistence ? null : readScopedDraft<TValues>(draftKey);
    if (existing) {
      return {
        draftKey,
        values: existing,
        baseline: initialValues,
        restoredFromDraft: true,
      };
    }
    return {
      draftKey,
      values: initialValues,
      baseline: initialValues,
      restoredFromDraft: false,
    };
  });

  const [status, setStatus] = useState<FormLifecycleStatus>("idle");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [conflict, setConflict] = useState<FormConflictSnapshot | null>(null);
  const [dirtyDialogOpen, setDirtyDialogOpen] = useState(false);

  const pendingNavRef = useRef<{
    token: number;
    draftKey: string;
    proceed: () => void;
  } | null>(null);
  const navTokenCounterRef = useRef(0);
  const inFlightKeyRef = useRef<string | null>(null);
  const activeOpRef = useRef<{ draftKey: string; opId: number } | null>(null);
  const opCounterRef = useRef(0);

  // Synchronously re-scope ALL lifecycle state (values, status, errors, 409 conflict, dirty guard)
  // when tenant, actor, registry, or record changes so Record A data NEVER leaks into Record B / Tenant B.
  if (state.draftKey !== draftKey) {
    const existing = disableDraftPersistence ? null : readScopedDraft<TValues>(draftKey);
    setState({
      draftKey,
      values: existing ?? initialValues,
      baseline: initialValues,
      restoredFromDraft: Boolean(existing),
    });
    setStatus("idle");
    setFieldErrors({});
    setErrorMessage(null);
    setConflict(null);
    setDirtyDialogOpen(false);
  }

  // Invalidate any in-flight save or navigation continuation owned by a prior scope
  useEffect(() => {
    inFlightKeyRef.current = null;
    pendingNavRef.current = null;
    if (activeOpRef.current && activeOpRef.current.draftKey !== draftKey) {
      activeOpRef.current = null;
    }
  }, [draftKey]);

  const isDirty = JSON.stringify(state.values) !== JSON.stringify(state.baseline);

  // Browser tab unload protection while dirty
  useEffect(() => {
    if (!isDirty || typeof window === "undefined") return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const setFieldValue = useCallback(
    <K extends keyof TValues>(field: K, value: TValues[K]) => {
      setState((prev) => {
        const nextValues = { ...prev.values, [field]: value };
        if (!disableDraftPersistence) {
          writeScopedDraft(prev.draftKey, nextValues);
        }
        return {
          ...prev,
          values: nextValues,
          restoredFromDraft: false,
        };
      });
      setStatus("editing");
      setFieldErrors((prev) => {
        if (!prev[String(field)]) return prev;
        const next = { ...prev };
        delete next[String(field)];
        return next;
      });
    },
    [disableDraftPersistence],
  );

  const discardDraft = useCallback(() => {
    clearScopedDraft(draftKey);
    setState((prev) => ({
      ...prev,
      values: prev.baseline,
      restoredFromDraft: false,
    }));
    setFieldErrors({});
    setErrorMessage(null);
    setConflict(null);
    setStatus("idle");
  }, [draftKey]);

  const submit = useCallback(async (): Promise<boolean> => {
    if (!onSave) return false;
    // Block duplicate submission ONLY for the active scope (a prior scope's save never blocks a new record)
    if (activeOpRef.current && activeOpRef.current.draftKey === draftKey) {
      return false;
    }

    const submittedDraftKey = draftKey;
    const submittedValues = state.values;
    const opId = ++opCounterRef.current;
    activeOpRef.current = { draftKey: submittedDraftKey, opId };

    const attemptKey = inFlightKeyRef.current ?? createAttemptIdempotencyKey();
    inFlightKeyRef.current = attemptKey;
    setStatus("submitting");
    setErrorMessage(null);

    const isStillOwner = () =>
      activeOpRef.current !== null &&
      activeOpRef.current.opId === opId &&
      activeOpRef.current.draftKey === submittedDraftKey;

    try {
      const outcome = await onSave(submittedValues, { idempotencyKey: attemptKey });
      if (!isStillOwner()) {
        return false;
      }

      if (outcome.ok) {
        inFlightKeyRef.current = null;
        setState((prev) => {
          if (prev.draftKey !== submittedDraftKey) return prev;
          const hasNewerEdits = JSON.stringify(prev.values) !== JSON.stringify(submittedValues);
          if (!hasNewerEdits) {
            clearScopedDraft(submittedDraftKey);
          }
          return {
            ...prev,
            baseline: submittedValues,
            restoredFromDraft: false,
          };
        });
        setFieldErrors({});
        setConflict(null);
        setStatus("saved");
        return true;
      }

      if (outcome.conflict) {
        inFlightKeyRef.current = null;
        setConflict(outcome.conflict);
        setStatus("conflict");
        return false;
      }

      if (outcome.fieldErrors && Object.keys(outcome.fieldErrors).length > 0) {
        inFlightKeyRef.current = null;
        setFieldErrors(outcome.fieldErrors);
        setErrorMessage(outcome.errorMessage ?? null);
        setStatus("error");
        focusFirstActionableError(
          outcome.fieldErrors,
          formContainerRef?.current ?? null,
          onRevealHiddenField,
        );
        return false;
      }

      inFlightKeyRef.current = null;
      setErrorMessage(outcome.errorMessage ?? t("recordExperience.form.saveFailed"));
      setStatus("error");
      return false;
    } catch {
      if (!isStillOwner()) {
        return false;
      }
      inFlightKeyRef.current = null;
      setErrorMessage(t("recordExperience.form.saveFailed"));
      setStatus("error");
      return false;
    } finally {
      if (isStillOwner()) {
        activeOpRef.current = null;
      }
    }
  }, [onSave, state.values, draftKey, formContainerRef, onRevealHiddenField, t]);

  const reloadServerVersion = useCallback(
    (serverValues: TValues) => {
      clearScopedDraft(draftKey);
      inFlightKeyRef.current = null;
      setState({
        draftKey,
        values: serverValues,
        baseline: serverValues,
        restoredFromDraft: false,
      });
      setConflict(null);
      setFieldErrors({});
      setErrorMessage(null);
      setStatus("idle");
    },
    [draftKey],
  );

  /**
   * Intercepts close, record-switch, or navigation when unsaved edits exist.
   * Executes `onProceed()` immediately when clean; opens accessible confirmation dialog when dirty.
   */
  const guardNavigation = useCallback(
    (onProceed: () => void) => {
      if (!isDirty) {
        onProceed();
        return;
      }
      const token = ++navTokenCounterRef.current;
      pendingNavRef.current = { token, draftKey, proceed: onProceed };
      setDirtyDialogOpen(true);
    },
    [isDirty, draftKey],
  );

  const handleDiscardAndProceed = useCallback(() => {
    const pending = pendingNavRef.current;
    pendingNavRef.current = null;
    setDirtyDialogOpen(false);
    discardDraft();
    pending?.proceed();
  }, [discardDraft]);

  const handleSaveAndProceed = useCallback(async () => {
    const boundNav = pendingNavRef.current;
    if (!boundNav) return;

    const ok = await submit();
    const isStillSameRequest =
      pendingNavRef.current !== null &&
      pendingNavRef.current.token === boundNav.token &&
      pendingNavRef.current.draftKey === boundNav.draftKey;

    if (!isStillSameRequest) {
      return;
    }

    pendingNavRef.current = null;
    setDirtyDialogOpen(false);
    if (ok) {
      boundNav.proceed();
    }
  }, [submit]);

  const dirtyGuardDialog = (
    <ConfirmationDialog
      open={dirtyDialogOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && status !== "submitting") {
          pendingNavRef.current = null;
          setDirtyDialogOpen(false);
        }
      }}
      variant="warning"
      title={t("recordExperience.form.unsavedTitle")}
      description={t("recordExperience.form.unsavedDescription")}
      confirmText={t("recordExperience.form.discardChanges")}
      cancelText={t("recordExperience.form.keepEditing")}
      isLoading={status === "submitting"}
      preventAutoClose
      onConfirm={handleDiscardAndProceed}
      onCancel={() => {
        if (status === "submitting") return;
        pendingNavRef.current = null;
        setDirtyDialogOpen(false);
      }}
      dir={direction}
      data-testid="record-dirty-guard-dialog"
    >
      {onSave && (
        <div className="pt-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            data-testid="record-dirty-save-and-continue"
            disabled={status === "submitting"}
            onClick={() => void handleSaveAndProceed()}
            className="w-full"
          >
            {t("recordExperience.form.saveAndContinue")}
          </Button>
        </div>
      )}
    </ConfirmationDialog>
  );

  return {
    values: state.values,
    isDirty,
    restoredFromDraft: state.restoredFromDraft,
    status,
    fieldErrors,
    errorMessage,
    conflict,
    dirtyDialogOpen,
    setFieldValue,
    discardDraft,
    submit,
    reloadServerVersion,
    guardNavigation,
    dirtyGuardDialog,
  };
}
