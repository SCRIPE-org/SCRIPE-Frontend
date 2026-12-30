// FILE-EXCEPTION: rule bypass for existing large file
"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useNavigationFeatureEnabled } from "@core/navigation";
import { getVenueContainer } from "@modules/venue/di";
import type { Facility } from "@modules/venue/types";
import type { FacilityResourceProfile } from "@modules/venue/types";
import type { SchedulableResource } from "@modules/venue/types";
import type { PriceQuote } from "@modules/venue/types";
import type {
  AvailabilityCandidate,
  BookingRequestCriteria,
  CommercialSettlementMode,
  CustomerSummary,
  BookingWorkspacePrefill,
} from "../../domain/entities/Booking";
import { isFeatureUnavailable, isOperationalConflict } from "../../domain/entities/Booking";
import { initialBookingWorkspaceState, reduceBookingWorkspace } from "./useBookingWorkspaceState";

const PAGE_SIZE = 100;

/**
 * Documentation for module export
 */
export const initialBookingCriteria: BookingRequestCriteria = {
  facilityId: "",
  resourceId: "",
  date: "",
  startTime: "09:00",
  durationMinutes: 60,
  quantity: 1,
  resourceKindCode: "",
  usageTypeCode: "",
};

function criteriaFromPrefill(prefill: BookingWorkspacePrefill): BookingRequestCriteria {
  return {
    ...initialBookingCriteria,
    ...(prefill.facilityId ? { facilityId: prefill.facilityId } : {}),
    ...(prefill.resourceId ? { resourceId: prefill.resourceId } : {}),
    ...(prefill.date && /^\d{4}-\d{2}-\d{2}$/.test(prefill.date) ? { date: prefill.date } : {}),
    ...(prefill.startTime && /^([01]\d|2[0-3]):[0-5]\d$/.test(prefill.startTime)
      ? { startTime: prefill.startTime }
      : {}),
    ...(Number.isInteger(prefill.durationMinutes) &&
    prefill.durationMinutes! >= 15 &&
    prefill.durationMinutes! <= 1440
      ? { durationMinutes: prefill.durationMinutes! }
      : {}),
  };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Documentation for module export
 */
export function endLocalFor(criteria: BookingRequestCriteria): string | null {
  const [hours, minutes] = criteria.startTime.split(":").map(Number);
  if (!criteria.date || !Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  const endMinutes = hours * 60 + minutes + criteria.durationMinutes;
  if (endMinutes <= hours * 60 + minutes || endMinutes >= 24 * 60) return null;
  const endHours = Math.floor(endMinutes / 60)
    .toString()
    .padStart(2, "0");
  const endMinutePart = (endMinutes % 60).toString().padStart(2, "0");
  return `${criteria.date}T${endHours}:${endMinutePart}`;
}

function candidateFingerprint(candidate: AvailabilityCandidate, customerId: string): string {
  return [
    customerId,
    candidate.resourceId,
    candidate.startUtc,
    candidate.endUtc,
    candidate.requestedQuantity,
  ].join("|");
}

/**
 * Documentation for module export
 */
export function useBookingWorkspaceViewModel(prefill: BookingWorkspacePrefill = {}) {
  const {
    bookingRepository,
    customerRepository,
    availabilityRepository,
    facilityRepository,
    facilityResourceProfileRepository,
    schedulableResourceRepository,
    commercialPricingRepository,
  } = getVenueContainer();

  const [state, dispatch] = useReducer(reduceBookingWorkspace, initialBookingWorkspaceState);
  const [criteria, setCriteriaState] = useState<BookingRequestCriteria>(() =>
    criteriaFromPrefill(prefill),
  );
  const [customer, setCustomerState] = useState<CustomerSummary | null>(null);
  const [customerResults, setCustomerResults] = useState<CustomerSummary[]>([]);
  const [customerSearching, setCustomerSearching] = useState(false);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [profiles, setProfiles] = useState<FacilityResourceProfile[]>([]);
  const [resources, setResources] = useState<SchedulableResource[]>([]);
  const [setupLoading, setSetupLoading] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupFeatureUnavailable, setSetupFeatureUnavailable] = useState(false);
  const submittingRef = useRef(false);
  const draftRef = useRef<{ fingerprint: string; reservationId: string } | null>(null);
  const draftIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const holdKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const confirmKeyRef = useRef<string | null>(null);
  const customerCreateIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const quoteIntentKeyRef = useRef<{
    fingerprint: string;
    key: string;
    expiresAtUtc: string;
  } | null>(null);
  const quoteOverrideIntentKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const quoteGenerationRef = useRef(0);
  const [priceQuote, setPriceQuote] = useState<PriceQuote | null>(null);
  const [priceQuoteLoading, setPriceQuoteLoading] = useState(false);
  const [priceQuoteError, setPriceQuoteError] = useState<string | null>(null);
  const [priceOverrideLoading, setPriceOverrideLoading] = useState(false);
  const catalogPricingEnabled = useNavigationFeatureEnabled({
    workspaceKey: "catalog-pricing",
    featureFlag: "CatalogPricing.Enabled",
    routePrefixes: ["/venue/pricing", "/catalog-pricing"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const financeEnabled = useNavigationFeatureEnabled({
    workspaceKey: "finance",
    featureFlag: "Finance.Enabled",
    routePrefixes: ["/venue/money", "/finance"],
    fallbackWhenUnloadedAndUnauthenticated: true,
  });
  const [selectedSettlementMode, setSelectedSettlementMode] =
    useState<CommercialSettlementMode>("NativeFinance");
  const [externalSettlementReference, setExternalSettlementReference] = useState("");
  const settlementMode: CommercialSettlementMode = (() => {
    if (selectedSettlementMode === "NativeFinance" && !financeEnabled) {
      return !catalogPricingEnabled ? "FreeNonCommercial" : "ExternalSettlement";
    }
    if (selectedSettlementMode === "ExternalSettlement" && financeEnabled) {
      return "NativeFinance";
    }
    if (selectedSettlementMode === "FreeNonCommercial" && catalogPricingEnabled) {
      return financeEnabled ? "NativeFinance" : "ExternalSettlement";
    }
    return selectedSettlementMode;
  })();

  const loadSetup = useCallback(async () => {
    setSetupLoading(true);
    setSetupError(null);
    setSetupFeatureUnavailable(false);
    try {
      const [facilityPage, profilePage, resourcePage] = await Promise.all([
        facilityRepository.getAll({ page: 1, pageSize: PAGE_SIZE }),
        facilityResourceProfileRepository.getAll({ page: 1, pageSize: PAGE_SIZE }),
        schedulableResourceRepository.getAll({ page: 1, pageSize: PAGE_SIZE }),
      ]);
      setFacilities(facilityPage.items);
      setProfiles(profilePage.items);
      setResources(resourcePage.items);
      setCriteriaState((current) => ({
        ...current,
        facilityId: current.facilityId || facilityPage.items[0]?.id || "",
      }));
    } catch (error) {
      if (isFeatureUnavailable(error)) setSetupFeatureUnavailable(true);
      else setSetupError(errorMessage(error, "booking-setup-failed"));
    } finally {
      setSetupLoading(false);
    }
  }, [facilityRepository, facilityResourceProfileRepository, schedulableResourceRepository]);

  useEffect(() => {
    void Promise.resolve().then(() => {
      void loadSetup();
    });
  }, [loadSetup]);

  const setCriteria = useCallback(
    (patch: Partial<BookingRequestCriteria>) => {
      setCriteriaState((current) => ({
        ...current,
        ...patch,
        ...(("facilityId" in patch || "resourceKindCode" in patch || "usageTypeCode" in patch) &&
        !("resourceId" in patch)
          ? { resourceId: "" }
          : {}),
      }));
      draftRef.current = null;
      draftIntentKeyRef.current = null;
      holdKeyRef.current = null;
      confirmKeyRef.current = null;
      bookingRepository.clearBusinessIntent();
      quoteGenerationRef.current += 1;
      setPriceQuote(null);
      setPriceQuoteError(null);
      dispatch({ type: "criteriaChanged" });
    },
    [bookingRepository],
  );

  const searchCustomers = useCallback(
    async (query: string) => {
      setCustomerSearching(true);
      try {
        const result = await customerRepository.search(query);
        setCustomerResults(result);
        return result;
      } finally {
        setCustomerSearching(false);
      }
    },
    [customerRepository],
  );

  const selectCustomer = useCallback(
    async (id: string) => {
      const hydrated = await customerRepository.getById(id);
      setCustomerState(hydrated);
      setCustomerResults([]);
      draftRef.current = null;
      draftIntentKeyRef.current = null;
      holdKeyRef.current = null;
      confirmKeyRef.current = null;
      bookingRepository.clearBusinessIntent();
      quoteGenerationRef.current += 1;
      setPriceQuote(null);
      setPriceQuoteError(null);
      dispatch({ type: "customerChanged" });
      return hydrated;
    },
    [bookingRepository, customerRepository],
  );

  const createCustomer = useCallback(
    async (displayName: string, type?: "Person" | "Organization", phone?: string) => {
      setCustomerSearching(true);
      try {
        const intentFingerprint = JSON.stringify([
          displayName.trim(),
          type ?? "Person",
          phone?.trim() || null,
        ]);
        if (customerCreateIntentKeyRef.current?.fingerprint !== intentFingerprint) {
          customerCreateIntentKeyRef.current = {
            fingerprint: intentFingerprint,
            key: crypto.randomUUID(),
          };
        }
        const created = await customerRepository.create(displayName, type, phone, {
          idempotencyKey: customerCreateIntentKeyRef.current.key,
        });
        setCustomerState(created);
        setCustomerResults([]);
        draftRef.current = null;
        draftIntentKeyRef.current = null;
        holdKeyRef.current = null;
        customerCreateIntentKeyRef.current = null;
        confirmKeyRef.current = null;
        bookingRepository.clearBusinessIntent();
        quoteGenerationRef.current += 1;
        setPriceQuote(null);
        setPriceQuoteError(null);
        dispatch({ type: "customerChanged" });
        return created;
      } finally {
        setCustomerSearching(false);
      }
    },
    [bookingRepository, customerRepository],
  );

  const clearCustomer = useCallback(() => {
    setCustomerState(null);
    draftRef.current = null;
    draftIntentKeyRef.current = null;
    holdKeyRef.current = null;
    confirmKeyRef.current = null;
    bookingRepository.clearBusinessIntent();
    quoteGenerationRef.current += 1;
    setPriceQuote(null);
    setPriceQuoteError(null);
    dispatch({ type: "customerChanged" });
  }, [bookingRepository]);

  const { facilityId, resourceKindCode, usageTypeCode } = criteria;

  const applicableProfiles = useMemo(
    () =>
      profiles.filter(
        (profile) =>
          (!facilityId || profile.facilityId === facilityId) &&
          (!resourceKindCode || profile.resourceKindCode === resourceKindCode) &&
          (!usageTypeCode || profile.usageTypes.some((usage) => usage.code === usageTypeCode)),
      ),
    [facilityId, resourceKindCode, usageTypeCode, profiles],
  );

  const resourceKindOptions = useMemo(
    () =>
      Array.from(
        new Set(
          profiles
            .filter((profile) => !facilityId || profile.facilityId === facilityId)
            .map((profile) => profile.resourceKindCode),
        ),
      ).sort(),
    [facilityId, profiles],
  );

  const usageTypeOptions = useMemo(() => {
    const relevant = profiles.filter(
      (profile) =>
        (!facilityId || profile.facilityId === facilityId) &&
        (!resourceKindCode || profile.resourceKindCode === resourceKindCode),
    );
    return Array.from(
      new Map(
        relevant.flatMap((profile) => profile.usageTypes).map((usage) => [usage.code, usage]),
      ).values(),
    );
  }, [facilityId, resourceKindCode, profiles]);

  const searchAvailability = useCallback(async () => {
    const endLocal = endLocalFor(criteria);
    if (!customer || !criteria.facilityId || !criteria.date || !endLocal || criteria.quantity < 1) {
      dispatch({ type: "searchFailed", message: "booking-validation-failed" });
      return [];
    }

    dispatch({ type: "searching" });
    const profileById = new Map(applicableProfiles.map((profile) => [profile.id, profile]));
    const facilityById = new Map(facilities.map((facility) => [facility.id, facility]));
    const matchingResources = resources.filter(
      (resource) =>
        resource.isPublished &&
        !resource.isComposite &&
        (!criteria.resourceId || resource.id === criteria.resourceId) &&
        profileById.has(resource.facilityResourceProfileId),
    );
    const startLocal = `${criteria.date}T${criteria.startTime}`;

    const settled = await Promise.allSettled(
      matchingResources.map(async (resource) => {
        const profile = profileById.get(resource.facilityResourceProfileId)!;
        const timeZoneId =
          resource.slotPolicy?.timeZoneId ||
          profile?.operatingPolicy?.timeZoneId ||
          (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "") ||
          "UTC";
        const result = await availabilityRepository.search({
          resourceId: resource.id,
          timeZoneId,
          startLocal,
          endLocal,
          quantity: criteria.quantity,
        });
        const candidate: AvailabilityCandidate = {
          resourceId: result.resourceId,
          resourceName: result.resourceName || resource.name,
          facilityId: profile.facilityId,
          facilityName: facilityById.get(profile.facilityId)?.name ?? profile.name,
          profileName: profile.name,
          timeZoneId: result.timeZoneId,
          startUtc: result.startUtc,
          endUtc: result.endUtc,
          requestedQuantity: result.requestedQuantity,
          isAvailable: result.isAvailable,
          maximumCapacity: result.maximumCapacity,
          consumedCapacity: result.consumedCapacity,
          remainingCapacity: result.remainingCapacity,
          reasonCode: result.reasonCode,
          reason: result.reason,
        };
        return candidate;
      }),
    );

    const candidates = settled
      .filter(
        (entry): entry is PromiseFulfilledResult<AvailabilityCandidate> =>
          entry.status === "fulfilled",
      )
      .map((entry) => entry.value)
      .sort(
        (left, right) =>
          Number(right.isAvailable) - Number(left.isAvailable) ||
          left.resourceName.localeCompare(right.resourceName),
      );
    const failures = settled.filter((entry) => entry.status === "rejected");

    if (matchingResources.length > 0 && candidates.length === 0 && failures.length > 0) {
      if (
        failures.some(
          (failure) => failure.status === "rejected" && isFeatureUnavailable(failure.reason),
        )
      ) {
        dispatch({ type: "featureUnavailable" });
        return [];
      }
      dispatch({
        type: "searchFailed",
        message: errorMessage(
          (failures[0] as PromiseRejectedResult).reason,
          "booking-search-failed",
        ),
      });
      return [];
    }

    dispatch({
      type: "searchSucceeded",
      candidates,
      partialFailure: failures.length > 0,
    });
    return candidates;
  }, [applicableProfiles, availabilityRepository, criteria, customer, facilities, resources]);

  const selectCandidate = useCallback(
    async (candidate: AvailabilityCandidate) => {
      dispatch({ type: "candidateSelected", candidate });
      const generation = ++quoteGenerationRef.current;
      setPriceQuote(null);
      setPriceQuoteError(null);
      if (!customer || !catalogPricingEnabled) return;
      setPriceQuoteLoading(true);
      try {
        const configuration = await commercialPricingRepository.getResourceConfiguration(
          candidate.resourceId,
        );
        if (
          !configuration ||
          configuration.configured === false ||
          !configuration.offeringId ||
          !configuration.currencyCode ||
          !/^[A-Z]{3}$/.test(configuration.currencyCode.trim().toUpperCase())
        ) {
          if (generation === quoteGenerationRef.current) {
            setPriceQuote(null);
            setPriceQuoteError("Pricing is not configured for this resource.");
          }
          return;
        }
        const currencyCode = configuration.currencyCode.trim().toUpperCase();
        const quoteFingerprint = JSON.stringify([
          customer.id,
          candidate.resourceId,
          configuration.offeringId,
          currencyCode,
          candidate.requestedQuantity,
          candidate.startUtc,
          candidate.endUtc,
        ]);
        if (
          quoteIntentKeyRef.current?.fingerprint !== quoteFingerprint ||
          Date.parse(quoteIntentKeyRef.current.expiresAtUtc) <= Date.now()
        ) {
          quoteIntentKeyRef.current = {
            fingerprint: quoteFingerprint,
            key: crypto.randomUUID(),
            expiresAtUtc: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          };
        }
        const quoteIntent = quoteIntentKeyRef.current;
        const quote = await commercialPricingRepository.calculateQuote({
          offeringId: configuration.offeringId,
          resourceId: candidate.resourceId,
          contactId: customer.id,
          quantity: candidate.requestedQuantity,
          requestedStartUtc: candidate.startUtc,
          requestedEndUtc: candidate.endUtc,
          currencyCode,
          expiresAtUtc: quoteIntent.expiresAtUtc,
          idempotencyKey: quoteIntent.key,
        });
        if (generation === quoteGenerationRef.current) {
          setPriceQuote(quote);
          if (quoteIntentKeyRef.current?.key === quoteIntent.key) quoteIntentKeyRef.current = null;
        }
      } catch (error) {
        if (generation === quoteGenerationRef.current) {
          setPriceQuoteError(errorMessage(error, "booking-quote-failed"));
        }
      } finally {
        if (generation === quoteGenerationRef.current) setPriceQuoteLoading(false);
      }
    },
    [catalogPricingEnabled, commercialPricingRepository, customer],
  );

  const applyPriceOverride = useCallback(
    async (adjustmentAmount: number, reason: string) => {
      if (
        !priceQuote ||
        !Number.isFinite(adjustmentAmount) ||
        adjustmentAmount === 0 ||
        !reason.trim() ||
        reason.trim().length > 500
      )
        return false;
      setPriceOverrideLoading(true);
      setPriceQuoteError(null);
      try {
        const fingerprint = JSON.stringify([priceQuote.id, adjustmentAmount, reason.trim()]);
        if (quoteOverrideIntentKeyRef.current?.fingerprint !== fingerprint) {
          quoteOverrideIntentKeyRef.current = { fingerprint, key: crypto.randomUUID() };
        }
        const overrideIntent = quoteOverrideIntentKeyRef.current;
        const applied = await commercialPricingRepository.overrideQuote(priceQuote.id, {
          adjustmentAmount,
          reason: reason.trim(),
          idempotencyKey: overrideIntent.key,
        });
        setPriceQuote((current) =>
          current && current.id === priceQuote.id
            ? { ...current, grandTotal: applied.overriddenGrandTotal }
            : current,
        );
        if (quoteOverrideIntentKeyRef.current?.key === overrideIntent.key) {
          quoteOverrideIntentKeyRef.current = null;
        }
        return true;
      } catch (error) {
        setPriceQuoteError(errorMessage(error, "booking-quote-override-failed"));
        return false;
      } finally {
        setPriceOverrideLoading(false);
      }
    },
    [commercialPricingRepository, priceQuote],
  );

  const createHold = useCallback(async () => {
    if (
      submittingRef.current ||
      !customer ||
      (catalogPricingEnabled && !priceQuote) ||
      !state.selectedCandidate ||
      !state.selectedCandidate.isAvailable
    )
      return;
    submittingRef.current = true;
    dispatch({ type: "holding" });
    try {
      const fingerprint = candidateFingerprint(state.selectedCandidate, customer.id);
      const businessIntent = await bookingRepository.getOrCreateBusinessIntent(
        fingerprint,
        priceQuote?.id ?? settlementMode,
      );
      let reservationId =
        draftRef.current?.fingerprint === fingerprint ? draftRef.current.reservationId : null;
      let draftIntent = draftIntentKeyRef.current;
      if (!draftIntent || draftIntent.fingerprint !== fingerprint) {
        draftIntent = { fingerprint, key: businessIntent.draftIdempotencyKey };
        draftIntentKeyRef.current = draftIntent;
        holdKeyRef.current = null;
      }
      if (!reservationId) {
        const draft = await bookingRepository.createDraft({
          resourceId: state.selectedCandidate.resourceId,
          customerContactId: customer.id,
          requestedStartUtc: state.selectedCandidate.startUtc,
          requestedEndUtc: state.selectedCandidate.endUtc,
          quantity: state.selectedCandidate.requestedQuantity,
          idempotencyKey: draftIntent.key,
        });
        reservationId = draft.id;
        draftRef.current = { fingerprint, reservationId };
        dispatch({ type: "holding", reservationId });
      }

      let holdIntent = holdKeyRef.current;
      if (!holdIntent || holdIntent.fingerprint !== fingerprint) {
        holdIntent = { fingerprint, key: businessIntent.holdIdempotencyKey };
        holdKeyRef.current = holdIntent;
      }
      const hold = await bookingRepository.createHold(reservationId, holdIntent.key);
      const reservation = await bookingRepository.getReservation(reservationId);
      confirmKeyRef.current = businessIntent.confirmIdempotencyKey;
      dispatch({ type: "held", result: hold, reservation });
    } catch (error) {
      if (isOperationalConflict(error)) {
        draftRef.current = null;
        draftIntentKeyRef.current = null;
        holdKeyRef.current = null;
        confirmKeyRef.current = null;
        bookingRepository.clearBusinessIntent();
        dispatch({ type: "holdConflict" });
      } else if (isFeatureUnavailable(error)) {
        dispatch({ type: "featureUnavailable" });
      } else {
        dispatch({ type: "operationFailed", message: errorMessage(error, "booking-hold-failed") });
      }
    } finally {
      submittingRef.current = false;
    }
  }, [
    bookingRepository,
    catalogPricingEnabled,
    customer,
    priceQuote,
    settlementMode,
    state.selectedCandidate,
  ]);

  const markHoldExpired = useCallback(() => {
    draftRef.current = null;
    draftIntentKeyRef.current = null;
    holdKeyRef.current = null;
    confirmKeyRef.current = null;
    bookingRepository.clearBusinessIntent();
    dispatch({ type: "holdExpired" });
  }, [bookingRepository]);

  const confirm = useCallback(async () => {
    if (
      submittingRef.current ||
      state.stage !== "held" ||
      !state.reservationId ||
      !state.hold ||
      (catalogPricingEnabled && !priceQuote) ||
      !customer ||
      !state.selectedCandidate
    )
      return;
    if (Date.parse(state.hold.expiresAtUtc) <= Date.now()) {
      draftRef.current = null;
      draftIntentKeyRef.current = null;
      holdKeyRef.current = null;
      bookingRepository.clearBusinessIntent();
      confirmKeyRef.current = null;
      dispatch({ type: "holdExpired" });
      return;
    }
    submittingRef.current = true;
    dispatch({ type: "confirming" });
    try {
      const fingerprint = candidateFingerprint(state.selectedCandidate, customer.id);
      const businessIntent = await bookingRepository.getOrCreateBusinessIntent(
        fingerprint,
        priceQuote?.id ?? settlementMode,
      );
      const key = confirmKeyRef.current ?? businessIntent.confirmIdempotencyKey;
      confirmKeyRef.current = key;
      const normalizedRef = externalSettlementReference.trim();
      if (settlementMode === "NativeFinance" && !normalizedRef && priceQuote) {
        await bookingRepository.confirm(state.reservationId, key, priceQuote.id);
      } else {
        await bookingRepository.confirm(state.reservationId, key, {
          ...(priceQuote ? { priceQuoteId: priceQuote.id } : {}),
          settlementMode,
          ...(normalizedRef ? { externalSettlementReference: normalizedRef } : {}),
        });
      }
      const reservation = await bookingRepository.getReservation(state.reservationId);
      bookingRepository.clearBusinessIntent();
      draftRef.current = null;
      draftIntentKeyRef.current = null;
      holdKeyRef.current = null;
      confirmKeyRef.current = null;
      dispatch({ type: "confirmed", reservation });
    } catch (error) {
      if (isOperationalConflict(error)) {
        draftRef.current = null;
        draftIntentKeyRef.current = null;
        holdKeyRef.current = null;
        confirmKeyRef.current = null;
        bookingRepository.clearBusinessIntent();
        dispatch({ type: "holdExpired" });
      } else if (isFeatureUnavailable(error)) {
        dispatch({ type: "featureUnavailable" });
      } else {
        dispatch({
          type: "confirmationFailed",
          message: errorMessage(error, "booking-confirm-failed"),
        });
      }
    } finally {
      submittingRef.current = false;
    }
  }, [
    bookingRepository,
    catalogPricingEnabled,
    customer,
    externalSettlementReference,
    priceQuote,
    settlementMode,
    state.hold,
    state.reservationId,
    state.selectedCandidate,
    state.stage,
  ]);

  const createAnother = useCallback(() => {
    setCustomerState(null);
    setCustomerResults([]);
    setCriteriaState((current) => ({ ...initialBookingCriteria, facilityId: current.facilityId }));
    draftRef.current = null;
    draftIntentKeyRef.current = null;
    holdKeyRef.current = null;
    confirmKeyRef.current = null;
    bookingRepository.clearBusinessIntent();
    quoteGenerationRef.current += 1;
    setPriceQuote(null);
    setPriceQuoteError(null);
    setExternalSettlementReference("");
    dispatch({ type: "reset" });
  }, [bookingRepository]);

  const resourceOptions = useMemo(() => {
    const profileIds = new Set(applicableProfiles.map((profile) => profile.id));
    return resources.filter(
      (resource) =>
        resource.isPublished &&
        !resource.isComposite &&
        profileIds.has(resource.facilityResourceProfileId),
    );
  }, [applicableProfiles, resources]);

  return {
    state,
    criteria,
    setCriteria,
    customer,
    customerResults,
    customerSearching,
    searchCustomers,
    selectCustomer,
    createCustomer,
    clearCustomer,
    facilities,
    resourceKindOptions,
    usageTypeOptions,
    resourceOptions,
    setupLoading,
    setupError,
    setupFeatureUnavailable,
    priceQuote,
    priceQuoteLoading,
    priceQuoteError,
    priceOverrideLoading,
    catalogPricingEnabled,
    financeEnabled,
    settlementMode,
    setSettlementMode: setSelectedSettlementMode,
    externalSettlementReference,
    setExternalSettlementReference,
    refreshSetup: loadSetup,
    searchAvailability,
    selectCandidate,
    applyPriceOverride,
    createHold,
    markHoldExpired,
    confirm,
    createAnother,
  };
}
