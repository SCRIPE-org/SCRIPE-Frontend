// FILE-EXCEPTION: rule bypass for existing large file
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getVenueContainer } from "@modules/venue/di";
import type {
  Booking360OperationalAction,
  Booking360OperationalFeedbackKind,
  Booking360Reservation,
  Booking360SettlementMode,
  Booking360State,
} from "../../domain/entities/Booking360";

const initialState: Booking360State = {
  stage: "loading",
  reservation: null,
  customer: null,
  resource: null,
  profile: null,
  facility: null,
  enrichmentLoading: false,
  customerError: false,
  resourceError: false,
  facilityError: false,
  activeAction: null,
  actionError: null,
  operationalFeedback: null,
};

function errorDetails(error: unknown): { statusCode?: number; errorCode?: string } {
  if (!(error instanceof Error)) return {};
  const typed = error as Error & {
    status?: number;
    details?: { statusCode?: number; errorCode?: string };
  };
  return { ...typed.details, statusCode: typed.details?.statusCode ?? typed.status };
}

function coreFailure(error: unknown): Booking360State["stage"] {
  const details = errorDetails(error);
  if (details.statusCode === 404) return "notFound";
  if (details.errorCode === "Error.Forbidden") return "featureUnavailable";
  return "error";
}

function conflict(error: unknown): boolean {
  const details = errorDetails(error);
  return details.statusCode === 409 || details.errorCode === "ENTITY_OPERATION_CONFLICT";
}

function operationalFailure(error: unknown): Booking360OperationalFeedbackKind {
  const { errorCode, statusCode } = errorDetails(error);
  if (errorCode === "ENTITY_CONCURRENCY_CONFLICT") return "concurrency";
  if (errorCode === "ENTITY_OPERATION_CONFLICT") return "invalidState";
  if (
    [
      "VALIDATION_FAILED",
      "VALIDATION_REQUIRED",
      "VALIDATION_MAX_LENGTH",
      "VALIDATION_INVALID_FORMAT",
    ].includes(errorCode ?? "") ||
    statusCode === 400 ||
    statusCode === 422
  )
    return "validation";
  // Feature-gate rejections are structured business 403s. Permission rejection remains a
  // separate state so operators are not told to seek access when the product capability is off.
  if (errorCode === "Error.Forbidden") return "feature";
  if (errorCode === "AUTH_FORBIDDEN" || statusCode === 403) return "permission";
  return "network";
}

function holdIsAuthoritativelyExpired(reservation: Booking360Reservation): boolean {
  return (
    reservation.status === "Expired" ||
    ((reservation.status === "Held" || reservation.status === "PendingApproval") &&
      !reservation.activeHold)
  );
}

type ActionIntentKey = { fingerprint: string; key: string };

// Preserve ambiguous retries for identical payloads while edits start a distinct business intent.
function getActionIntentKey(
  actionKeys: Map<string, ActionIntentKey>,
  actionKey: string,
  fingerprint: string,
): string {
  const existing = actionKeys.get(actionKey);
  if (existing?.fingerprint === fingerprint) return existing.key;

  const key = crypto.randomUUID();
  actionKeys.set(actionKey, { fingerprint, key });
  return key;
}

/**
 * Documentation for useBooking360ViewModel
 */
export function useBooking360ViewModel(
  reservationId: string,
  canViewReservation: boolean,
  canViewCustomer: boolean,
  canViewResource: boolean,
  canViewProfile: boolean,
  canViewFacility: boolean,
) {
  const {
    booking360Repository,
    bookingRepository,
    customerRepository,
    schedulableResourceRepository,
    facilityResourceProfileRepository,
    facilityRepository,
    commercialPricingRepository,
  } = getVenueContainer();
  const catalogPricingEnabled = useNavigationFeatureEnabled({
    workspaceKey: "catalog-pricing",
    featureFlag: "CatalogPricing.Enabled",
    routePrefixes: ["/venue/pricing", "/catalog-pricing"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const [state, setState] = useState(initialState);
  const generation = useRef(0);
  const submitting = useRef(false);
  const actionKeys = useRef(new Map<string, ActionIntentKey>());
  const quoteIntents = useRef(
    new Map<string, { key: string; expiresAtUtc: string; quoteId?: string }>(),
  );

  const load = useCallback(async () => {
    if (!canViewReservation || !reservationId) return null;
    const currentGeneration = ++generation.current;
    setState((current) => ({ ...current, stage: "loading", actionError: null }));
    try {
      const reservation = await booking360Repository.getById(reservationId);
      if (currentGeneration !== generation.current) return null;
      setState({ ...initialState, stage: "ready", reservation, enrichmentLoading: true });

      const [customerResult, resourceResult] = await Promise.allSettled([
        canViewCustomer
          ? customerRepository.getById(reservation.customerContactId)
          : Promise.resolve(null),
        canViewResource
          ? schedulableResourceRepository.getById(reservation.resourceId)
          : Promise.resolve(null),
      ]);
      if (currentGeneration !== generation.current) return reservation;
      const customerSource = customerResult.status === "fulfilled" ? customerResult.value : null;
      const resourceSource = resourceResult.status === "fulfilled" ? resourceResult.value : null;
      let profile = null;
      let facility = null;
      let facilityId: string | null = null;
      let facilityError = false;
      let resourceError = resourceResult.status === "rejected";

      if (resourceSource && canViewProfile) {
        try {
          const source = await facilityResourceProfileRepository.getById(
            resourceSource.facilityResourceProfileId,
          );
          profile = {
            name: source.name,
            timeZoneId: source.operatingPolicy?.timeZoneId ?? null,
          };
          facilityId = source.facilityId;
        } catch {
          resourceError = true;
        }
      }
      if (facilityId && canViewFacility) {
        try {
          const source = await facilityRepository.getById(facilityId);
          facility = { id: facilityId, name: source.name };
        } catch {
          facilityError = true;
        }
      }
      if (currentGeneration !== generation.current) return reservation;
      setState((current) => ({
        ...current,
        reservation,
        customer: customerSource
          ? {
              id: customerSource.id,
              displayName: customerSource.displayName,
              phone: customerSource.phone,
              email: customerSource.email,
              type: customerSource.type,
            }
          : null,
        resource: resourceSource ? { name: resourceSource.name } : null,
        profile,
        facility,
        enrichmentLoading: false,
        customerError: customerResult.status === "rejected",
        resourceError,
        facilityError,
      }));
      return reservation;
    } catch (error) {
      if (currentGeneration === generation.current) {
        setState({ ...initialState, stage: coreFailure(error) });
      }
      return null;
    }
  }, [
    booking360Repository,
    canViewCustomer,
    canViewFacility,
    canViewProfile,
    canViewReservation,
    canViewResource,
    customerRepository,
    facilityRepository,
    facilityResourceProfileRepository,
    reservationId,
    schedulableResourceRepository,
  ]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      void load();
    });
    return () => {
      generation.current += 1;
    };
  }, [load]);

  const calculateCurrentQuote = useCallback(
    async (
      reservation: Booking360Reservation,
      resourceId: string,
      requestedStartUtc: string,
      requestedEndUtc: string,
    ): Promise<string> => {
      // Quote calculation persists a row; keep both the key and expiry stable through retries.
      const configuration = await commercialPricingRepository.getResourceConfiguration(resourceId);
      if (
        !configuration ||
        configuration.configured === false ||
        !configuration.offeringId ||
        !configuration.currencyCode ||
        !/^[A-Z]{3}$/.test(configuration.currencyCode.trim().toUpperCase())
      ) {
        throw new Error("Rental pricing is not configured for this resource.");
      }
      const currencyCode = configuration.currencyCode.trim().toUpperCase();
      const fingerprint = JSON.stringify([
        reservation.id,
        reservation.payerContactId,
        resourceId,
        configuration.offeringId,
        currencyCode,
        reservation.quantity,
        requestedStartUtc,
        requestedEndUtc,
      ]);
      let intent = quoteIntents.current.get(fingerprint);
      if (!intent || Date.parse(intent.expiresAtUtc) <= Date.now()) {
        intent = {
          key: crypto.randomUUID(),
          expiresAtUtc: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        };
        quoteIntents.current.set(fingerprint, intent);
      }
      if (intent.quoteId) return intent.quoteId;
      const quote = await commercialPricingRepository.calculateQuote({
        offeringId: configuration.offeringId,
        resourceId,
        contactId: reservation.payerContactId,
        quantity: reservation.quantity,
        requestedStartUtc,
        requestedEndUtc,
        currencyCode,
        expiresAtUtc: intent.expiresAtUtc,
        idempotencyKey: intent.key,
      });
      intent.quoteId = quote.id;
      return quote.id;
    },
    [commercialPricingRepository],
  );

  const confirm = useCallback(
    async (options?: {
      settlementMode?: Booking360SettlementMode;
      externalSettlementReference?: string | null;
    }) => {
      const reservation = state.reservation;
      if (
        submitting.current ||
        state.stage !== "ready" ||
        !reservation ||
        reservation.status !== "Held" ||
        !reservation.activeHold
      )
        return;
      submitting.current = true;
      setState((current) => ({
        ...current,
        activeAction: "confirm",
        actionError: null,
        operationalFeedback: null,
      }));
      try {
        const mapKey = "confirm";
        const shouldCalculateQuote = catalogPricingEnabled || Boolean(reservation.priceSnapshotId);
        const priceQuoteId = shouldCalculateQuote
          ? await calculateCurrentQuote(
              reservation,
              reservation.resourceId,
              reservation.requestedStartUtc,
              reservation.requestedEndUtc,
            )
          : undefined;
        const intent = JSON.stringify([
          "confirm",
          reservation.id,
          priceQuoteId ?? null,
          options?.settlementMode ?? null,
          options?.externalSettlementReference ?? null,
        ]);
        const key = getActionIntentKey(actionKeys.current, mapKey, intent);
        if (options?.settlementMode || !priceQuoteId) {
          await bookingRepository.confirm(reservation.id, key, {
            ...(priceQuoteId ? { priceQuoteId } : {}),
            ...(options?.settlementMode ? { settlementMode: options.settlementMode } : {}),
            ...(options?.externalSettlementReference
              ? { externalSettlementReference: options.externalSettlementReference }
              : {}),
          });
        } else {
          await bookingRepository.confirm(reservation.id, key, priceQuoteId);
        }
        const refreshed = await load();
        if (refreshed?.status === "Confirmed") {
          quoteIntents.current.clear();
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("venue-booking-updated", {
                detail: { reservationId: reservation.id, action: "confirm" },
              }),
            );
          }
        }
      } catch (error) {
        let actionError: Booking360State["actionError"] = "failed";
        if (conflict(error)) {
          const refreshed = await load();
          actionError =
            refreshed && holdIsAuthoritativelyExpired(refreshed) ? "expired" : "conflict";
        }
        setState((current) => ({ ...current, actionError }));
      } finally {
        submitting.current = false;
        setState((current) => ({ ...current, activeAction: null }));
      }
    },
    [
      bookingRepository,
      calculateCurrentQuote,
      catalogPricingEnabled,
      load,
      state.reservation,
      state.stage,
    ],
  );

  const confirmExternalSettlement = useCallback(
    async (externalSettlementReference: string, notes?: string): Promise<boolean> => {
      const reservation = state.reservation;
      const normalizedRef = externalSettlementReference.trim();
      if (
        submitting.current ||
        state.stage !== "ready" ||
        !reservation ||
        reservation.settlementMode !== "ExternalSettlement" ||
        !normalizedRef ||
        normalizedRef.length > 200
      ) {
        return false;
      }

      submitting.current = true;
      setState((current) => ({
        ...current,
        activeAction: "confirmExternalSettlement",
        actionError: null,
        operationalFeedback: null,
      }));
      try {
        const key = getActionIntentKey(
          actionKeys.current,
          "confirmExternalSettlement",
          JSON.stringify([
            "confirmExternalSettlement",
            reservation.id,
            normalizedRef,
            notes?.trim() ?? null,
          ]),
        );
        await bookingRepository.confirmExternalSettlement(reservation.id, {
          externalSettlementReference: normalizedRef,
          notes: notes?.trim() || null,
          idempotencyKey: key,
        });
        const refreshed = await load();
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("venue-booking-updated", {
              detail: { reservationId: reservation.id, action: "confirmExternalSettlement" },
            }),
          );
        }
        setState((current) => ({
          ...current,
          activeAction: null,
          operationalFeedback: {
            action: "confirmExternalSettlement",
            kind: "success",
            status: refreshed?.status ?? reservation.status,
          },
        }));
        return true;
      } catch (error) {
        const kind = operationalFailure(error);
        setState((current) => ({
          ...current,
          activeAction: null,
          operationalFeedback: {
            action: "confirmExternalSettlement",
            kind,
            status: reservation.status,
          },
        }));
        return false;
      } finally {
        submitting.current = false;
        setState((current) => ({ ...current, activeAction: null }));
      }
    },
    [bookingRepository, load, state.reservation, state.stage],
  );

  interface TransitionOptions {
    reason?: string;
    rescheduleInput?: { resourceId: string; requestedStartUtc: string; requestedEndUtc: string };
    changeResourceInput?: {
      targetResourceId: string;
      requestedStartUtc: string;
      requestedEndUtc: string;
    };
  }

  const transition = useCallback(
    async (
      action: Exclude<Booking360OperationalAction, "confirm">,
      options?: TransitionOptions,
    ) => {
      const reservation = state.reservation;
      if (submitting.current || state.stage !== "ready" || !reservation) return;

      const isEligible =
        action === "complete"
          ? reservation.status === "CheckedIn"
          : action === "checkIn" ||
              action === "noShow" ||
              action === "reschedule" ||
              action === "changeResource"
            ? reservation.status === "Confirmed"
            : action === "cancel"
              ? ["Draft", "Requested", "Held", "PendingApproval", "Confirmed"].includes(
                  reservation.status,
                )
              : false;
      if (!isEligible) return;

      const normalizedReason = options?.reason?.trim() ?? "";
      if (
        (action === "noShow" || action === "cancel") &&
        (!normalizedReason || normalizedReason.length > 1000)
      ) {
        setState((current) => ({
          ...current,
          operationalFeedback: { action, kind: "validation", status: reservation.status },
        }));
        return;
      }

      const snapshot = state;
      submitting.current = true;
      setState((current) => ({
        ...current,
        activeAction: action,
        operationalFeedback: null,
        actionError: null,
      }));

      try {
        const mapKey = action;
        const getIntentKey = (priceQuoteId?: string) =>
          getActionIntentKey(
            actionKeys.current,
            mapKey,
            JSON.stringify([
              action,
              reservation.id,
              normalizedReason,
              options?.rescheduleInput?.resourceId,
              options?.rescheduleInput?.requestedStartUtc,
              options?.rescheduleInput?.requestedEndUtc,
              options?.changeResourceInput?.targetResourceId,
              options?.changeResourceInput?.requestedStartUtc,
              options?.changeResourceInput?.requestedEndUtc,
              priceQuoteId ?? null,
            ]),
          );

        if (action === "checkIn") {
          await bookingRepository.checkIn(reservation.id, getIntentKey());
        } else if (action === "complete") {
          await bookingRepository.complete(reservation.id, getIntentKey());
        } else if (action === "noShow") {
          await bookingRepository.markNoShow(reservation.id, getIntentKey(), normalizedReason);
        } else if (action === "cancel") {
          await bookingRepository.cancel(reservation.id, getIntentKey(), normalizedReason);
        } else if (action === "reschedule" && options?.rescheduleInput) {
          const priceQuoteId = reservation.priceSnapshotId
            ? await calculateCurrentQuote(
                reservation,
                options.rescheduleInput.resourceId,
                options.rescheduleInput.requestedStartUtc,
                options.rescheduleInput.requestedEndUtc,
              )
            : undefined;
          const idempotencyKey = getIntentKey(priceQuoteId);
          await bookingRepository.reschedule(reservation.id, {
            resourceId: options.rescheduleInput.resourceId,
            requestedStartUtc: options.rescheduleInput.requestedStartUtc,
            requestedEndUtc: options.rescheduleInput.requestedEndUtc,
            idempotencyKey,
            ...(priceQuoteId ? { priceQuoteId } : {}),
          });
        } else if (action === "changeResource" && options?.changeResourceInput) {
          const priceQuoteId = reservation.priceSnapshotId
            ? await calculateCurrentQuote(
                reservation,
                options.changeResourceInput.targetResourceId,
                options.changeResourceInput.requestedStartUtc,
                options.changeResourceInput.requestedEndUtc,
              )
            : undefined;
          const idempotencyKey = getIntentKey(priceQuoteId);
          await bookingRepository.changeResource(reservation.id, {
            targetResourceId: options.changeResourceInput.targetResourceId,
            requestedStartUtc: options.changeResourceInput.requestedStartUtc,
            requestedEndUtc: options.changeResourceInput.requestedEndUtc,
            idempotencyKey,
            ...(priceQuoteId ? { priceQuoteId } : {}),
          });
        }

        const refreshed = await load();
        quoteIntents.current.clear();
        if (!refreshed) {
          setState({
            ...snapshot,
            activeAction: null,
            operationalFeedback: {
              action,
              kind: "network",
              status: snapshot.reservation?.status ?? null,
            },
          });
          return;
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("venue-booking-updated", {
              detail: { reservationId: reservation.id, action },
            }),
          );
        }
        setState((current) => ({
          ...current,
          activeAction: null,
          operationalFeedback: { action, kind: "success", status: refreshed.status },
        }));
      } catch (error) {
        let kind = operationalFailure(error);
        let authoritativeStatus: Booking360Reservation["status"] = reservation.status;

        if (kind === "concurrency" || kind === "invalidState") {
          const refreshed = await load();
          if (refreshed) authoritativeStatus = refreshed.status;
          else kind = "network";
        }

        setState((current) => {
          const base = current.stage === "ready" && current.reservation ? current : snapshot;
          return {
            ...base,
            activeAction: null,
            operationalFeedback: { action, kind, status: authoritativeStatus },
          };
        });
      } finally {
        submitting.current = false;
        setState((current) => ({ ...current, activeAction: null }));
      }
    },
    [bookingRepository, calculateCurrentQuote, load, state],
  );

  const checkIn = useCallback(() => transition("checkIn"), [transition]);
  const complete = useCallback(() => transition("complete"), [transition]);
  const markNoShow = useCallback(
    (reason: string) => transition("noShow", { reason }),
    [transition],
  );
  const cancel = useCallback((reason: string) => transition("cancel", { reason }), [transition]);
  const reschedule = useCallback(
    (input: { resourceId: string; requestedStartUtc: string; requestedEndUtc: string }) =>
      transition("reschedule", { rescheduleInput: input }),
    [transition],
  );
  const changeResource = useCallback(
    (input: { targetResourceId: string; requestedStartUtc: string; requestedEndUtc: string }) =>
      transition("changeResource", { changeResourceInput: input }),
    [transition],
  );

  const holdExpired = useCallback(async () => {
    const refreshed = await load();
    if (refreshed && holdIsAuthoritativelyExpired(refreshed)) {
      setState((current) => ({ ...current, actionError: "expired" }));
    }
  }, [load]);

  return {
    state,
    refresh: load,
    confirm,
    confirmExternalSettlement,
    checkIn,
    complete,
    markNoShow,
    cancel,
    reschedule,
    changeResource,
    holdExpired,
  };
}
