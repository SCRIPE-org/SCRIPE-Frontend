"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCatalogPricingContainer } from "../../../di";
import type {
  CatalogOfferingSummary,
  CatalogContactLookupOption,
  CatalogPriceQuote,
} from "../../domain/entities/CatalogPricing";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

function toUtcIso(localValue: string): string | null {
  if (!localValue.trim()) return null;
  const parsed = new Date(`${localValue.replace(/Z$/, "")}Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function defaultDateTimeSlice(offsetMinutes: number): string {
  return new Date(Date.now() + offsetMinutes * 60_000).toISOString().slice(0, 16);
}

/** Input configuration for the non-Venue generic Offering price quote calculator hook. */
export interface UseCatalogQuoteCalculatorOptions {
  tenantScope: string | null;
  canSearchContacts: boolean;
  venueEnabled: boolean;
  publishedOfferings: CatalogOfferingSummary[];
  branchId: string;
  onBranchChange: (nextBranch: string) => void;
  siteId: string;
  setSiteId: (val: string) => void;
  departmentId: string;
  setDepartmentId: (val: string) => void;
  fallbackError: string;
  validation: string;
  onQuoteCalculated: (quote: CatalogPriceQuote) => void;
}

/**
 * Manages dialog state, Offering/Contact selection, and idempotent quote calculation
 * for generic non-Venue Offerings in `useCatalogPriceQuotesViewModel`.
 */
export function useCatalogQuoteCalculator({
  tenantScope,
  canSearchContacts,
  venueEnabled,
  publishedOfferings,
  branchId,
  onBranchChange,
  siteId,
  setSiteId,
  departmentId,
  setDepartmentId,
  fallbackError,
  validation,
  onQuoteCalculated,
}: UseCatalogQuoteCalculatorOptions) {
  const { catalogPricingRepository, scopeLookupRepository } = getCatalogPricingContainer();
  const queryClient = useQueryClient();

  const [calculateDialogOpen, setCalculateDialogOpen] = useState(false);
  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [contactSearchQuery, setContactSearchQuery] = useState("");
  const [selectedContact, setSelectedContact] = useState<CatalogContactLookupOption | null>(null);
  const [manualContactId, setManualContactId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [requestedStartUtc, setRequestedStartUtc] = useState(() => defaultDateTimeSlice(60));
  const [requestedEndUtc, setRequestedEndUtc] = useState(() => defaultDateTimeSlice(120));
  const [expiresAtUtc, setExpiresAtUtc] = useState(() => defaultDateTimeSlice(24 * 60));
  const [formError, setFormError] = useState<string | null>(null);

  const calcIntentRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const contactsQuery = useQuery({
    queryKey: catalogPricingKeys.contacts(tenantScope ?? "none", contactSearchQuery.trim()),
    queryFn: () => scopeLookupRepository.searchContacts(contactSearchQuery),
    enabled: Boolean(tenantScope) && canSearchContacts && calculateDialogOpen,
  });

  const selectedOffering = useMemo(
    () => publishedOfferings.find((item) => item.id === selectedOfferingId) ?? null,
    [publishedOfferings, selectedOfferingId],
  );

  const calculateMutation = useMutation({
    mutationFn: (input: Parameters<typeof catalogPricingRepository.calculateQuote>[0]) =>
      catalogPricingRepository.calculateQuote(input),
    onSuccess: async (quote) => {
      onQuoteCalculated(quote);
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: catalogPricingKeys.all(tenantScope) });
      }
    },
  });

  const { mutateAsync: mutateCalculate } = calculateMutation;

  const handleOfferingSelect = useCallback(
    (nextOfferingId: string) => {
      setSelectedOfferingId(nextOfferingId);
      const found = publishedOfferings.find((item) => item.id === nextOfferingId);
      if (found) {
        setCurrencyCode((found.activeCurrencyCode ?? found.defaultCurrencyCode).toUpperCase());
      }
    },
    [publishedOfferings],
  );

  const submitCalculateQuote = useCallback(async (): Promise<{
    ok: boolean;
    quote?: CatalogPriceQuote;
    error?: string;
  }> => {
    const contactId = (selectedContact?.id ?? manualContactId).trim();
    const parsedQty = Number(quantity);
    const startIso = toUtcIso(requestedStartUtc);
    const endIso = toUtcIso(requestedEndUtc);
    const expiryIso = toUtcIso(expiresAtUtc);
    const normalizedCurrency = currencyCode.trim().toUpperCase();

    if (
      !selectedOfferingId.trim() ||
      !contactId ||
      !Number.isInteger(parsedQty) ||
      parsedQty < 1 ||
      !/^[A-Z]{3}$/.test(normalizedCurrency) ||
      !startIso ||
      !endIso ||
      !expiryIso ||
      endIso <= startIso ||
      new Date(expiryIso).getTime() <= Date.now() ||
      (!venueEnabled && Boolean(selectedOffering?.schedulableResourceId))
    ) {
      setFormError(validation);
      return { ok: false, error: validation };
    }

    setFormError(null);
    const fingerprint = JSON.stringify([
      selectedOfferingId,
      selectedOffering?.schedulableResourceId ?? null,
      contactId,
      parsedQty,
      startIso,
      endIso,
      normalizedCurrency,
      expiryIso,
      branchId || null,
      siteId || null,
      departmentId || null,
    ]);
    if (calcIntentRef.current?.fingerprint !== fingerprint) {
      calcIntentRef.current = { fingerprint, key: crypto.randomUUID() };
    }
    const intent = calcIntentRef.current;

    try {
      const quote = await mutateCalculate({
        offeringId: selectedOfferingId.trim(),
        schedulableResourceId: selectedOffering?.schedulableResourceId ?? null,
        contactId,
        quantity: parsedQty,
        requestedStartUtc: startIso,
        requestedEndUtc: endIso,
        currencyCode: normalizedCurrency,
        expiresAtUtc: expiryIso,
        branchId: branchId || null,
        siteId: siteId || null,
        departmentId: departmentId || null,
        idempotencyKey: intent.key,
      });
      calcIntentRef.current = null;
      setCalculateDialogOpen(false);
      return { ok: true, quote };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : fallbackError;
      setFormError(message);
      return { ok: false, error: message };
    }
  }, [
    branchId,
    currencyCode,
    departmentId,
    expiresAtUtc,
    fallbackError,
    manualContactId,
    mutateCalculate,
    quantity,
    requestedEndUtc,
    requestedStartUtc,
    selectedOffering,
    selectedOfferingId,
    selectedContact,
    siteId,
    validation,
    venueEnabled,
  ]);

  return {
    selectedOffering,
    selectedOfferingId,
    setSelectedOfferingId: handleOfferingSelect,
    contacts: contactsQuery.data ?? [],
    contactsLoading: contactsQuery.isFetching,
    contactSearchQuery,
    setContactSearchQuery,
    selectedContact,
    setSelectedContact,
    manualContactId,
    setManualContactId,
    calculateDialogOpen,
    setCalculateDialogOpen,
    quantity,
    setQuantity,
    currencyCode,
    setCurrencyCode,
    requestedStartUtc,
    setRequestedStartUtc,
    requestedEndUtc,
    setRequestedEndUtc,
    expiresAtUtc,
    setExpiresAtUtc,
    branchId,
    setBranchId: onBranchChange,
    siteId,
    setSiteId,
    departmentId,
    setDepartmentId,
    formError,
    setFormError,
    isCalculating: calculateMutation.isPending,
    submitCalculateQuote,
  };
}
