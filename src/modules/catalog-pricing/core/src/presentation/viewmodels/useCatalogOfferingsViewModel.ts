"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePermission } from "@core/hooks/use-permission";
import { getCatalogPricingContainer } from "../../../di";
import { CATALOG_PRICING_PERMISSIONS } from "../../../permission-constants";
import type { CatalogOfferingDetail, PricingUnit } from "../../domain/entities/CatalogPricing";
import { useCatalogScopeOptions } from "../hooks/useCatalogScopeOptions";
import { useCatalogTaxCreator } from "../hooks/useCatalogTaxCreator";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

/** Localized notification and validation messages for Catalog Offerings workflows. */
export interface CatalogOfferingsMessages {
  fallbackError: string;
  validation: string;
  createdSuccess: string;
  publishedSuccess: string;
  taxCreatedSuccess: string;
}

/**
 * ViewModel for `/catalog-pricing/offerings` — lists, inspects, creates, and publishes
 * standalone or OrganizationCore-scoped commercial Offerings and tenant Tax Categories.
 */
export function useCatalogOfferingsViewModel(messages: CatalogOfferingsMessages) {
  const { catalogPricingRepository } = getCatalogPricingContainer();
  const queryClient = useQueryClient();
  const { fallbackError, validation } = messages;

  const canView = usePermission(CATALOG_PRICING_PERMISSIONS.VIEW_COMMERCIALS);
  const canPublishOffering = usePermission(CATALOG_PRICING_PERMISSIONS.PUBLISH_OFFERING);
  const canManageTax = usePermission(CATALOG_PRICING_PERMISSIONS.APPLY_DISCOUNT_TAX);

  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [pricingUnit, setPricingUnit] = useState<PricingUnit>("PerSession");
  const [initialUnitPrice, setInitialUnitPrice] = useState("");
  const [taxCategoryId, setTaxCategoryId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [siteId, setSiteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [selectedOfferingId, setSelectedOfferingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const createIntentRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const scopeOptions = useCatalogScopeOptions(branchId);
  const tenantScope = scopeOptions.tenantScope;

  const listFilters = {
    status: statusFilter || undefined,
    branchId: branchFilter || undefined,
    page,
    pageSize,
  };

  const offeringsQuery = useQuery({
    queryKey: catalogPricingKeys.offerings(tenantScope ?? "none", listFilters),
    queryFn: () => catalogPricingRepository.listOfferings(listFilters),
    enabled: Boolean(tenantScope) && canView,
  });

  const offeringDetailQuery = useQuery<CatalogOfferingDetail>({
    queryKey: catalogPricingKeys.offeringDetail(tenantScope ?? "none", selectedOfferingId ?? ""),
    queryFn: () => catalogPricingRepository.getOfferingById(selectedOfferingId!),
    enabled: Boolean(tenantScope) && canView && Boolean(selectedOfferingId),
  });

  const taxesQuery = useQuery({
    queryKey: catalogPricingKeys.taxes(tenantScope ?? "none"),
    queryFn: () => catalogPricingRepository.getTaxCategories(),
    enabled: Boolean(tenantScope) && canView,
  });

  const createMutation = useMutation({
    mutationFn: (input: Parameters<typeof catalogPricingRepository.createOffering>[0]) =>
      catalogPricingRepository.createOffering(input),
    onSuccess: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: catalogPricingKeys.all(tenantScope) });
      }
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ offeringId, key }: { offeringId: string; key: string }) =>
      catalogPricingRepository.publishOffering(offeringId, key),
    onSuccess: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: catalogPricingKeys.all(tenantScope) });
      }
    },
  });

  const { mutateAsync: mutateCreate } = createMutation;
  const { mutateAsync: mutatePublish } = publishMutation;

  const taxCreator = useCatalogTaxCreator({
    tenantScope,
    fallbackError,
    validationMessage: validation,
    onCreatedTaxId: setTaxCategoryId,
    onError: setFormError,
  });

  const handleBranchChange = useCallback((nextBranch: string) => {
    setBranchId(nextBranch);
    setDepartmentId("");
  }, []);

  const submitCreateOffering = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const trimmedName = name.trim();
    const normalizedCurrency = currencyCode.trim().toUpperCase();
    const parsedPrice = initialUnitPrice.trim().length > 0 ? Number(initialUnitPrice) : null;

    if (
      !trimmedName ||
      trimmedName.length > 200 ||
      !/^[A-Z]{3}$/.test(normalizedCurrency) ||
      (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0))
    ) {
      setFormError(validation);
      return { ok: false, error: validation };
    }

    setFormError(null);
    const fingerprint = JSON.stringify([
      trimmedName,
      description.trim() || null,
      normalizedCurrency,
      pricingUnit,
      parsedPrice,
      branchId || null,
      siteId || null,
      departmentId || null,
      taxCategoryId || null,
    ]);
    if (createIntentRef.current?.fingerprint !== fingerprint) {
      createIntentRef.current = { fingerprint, key: crypto.randomUUID() };
    }
    const intent = createIntentRef.current;

    try {
      await mutateCreate({
        name: trimmedName,
        description: description.trim() || null,
        defaultCurrencyCode: normalizedCurrency,
        pricingUnit,
        initialUnitPrice: parsedPrice,
        branchId: branchId || null,
        siteId: siteId || null,
        departmentId: departmentId || null,
        taxCategoryId: taxCategoryId || null,
        idempotencyKey: intent.key,
      });
      createIntentRef.current = null;
      setName("");
      setDescription("");
      setInitialUnitPrice("");
      setTaxCategoryId("");
      setBranchId("");
      setSiteId("");
      setDepartmentId("");
      setCreateDialogOpen(false);
      return { ok: true };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : fallbackError;
      setFormError(message);
      return { ok: false, error: message };
    }
  }, [
    branchId,
    currencyCode,
    departmentId,
    description,
    fallbackError,
    initialUnitPrice,
    mutateCreate,
    name,
    pricingUnit,
    siteId,
    taxCategoryId,
    validation,
  ]);

  const publishOffering = useCallback(
    async (offeringId: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        await mutatePublish({ offeringId, key: crypto.randomUUID() });
        return { ok: true };
      } catch (caught) {
        return {
          ok: false,
          error: caught instanceof Error ? caught.message : fallbackError,
        };
      }
    },
    [fallbackError, mutatePublish],
  );

  return {
    canView,
    canPublishOffering,
    canManageTax,
    scopeOptions,
    statusFilter,
    setStatusFilter: (val: string) => {
      setStatusFilter(val);
      setPage(1);
    },
    branchFilter,
    setBranchFilter: (val: string) => {
      setBranchFilter(val);
      setPage(1);
    },
    page,
    setPage,
    offerings: offeringsQuery.data?.items ?? [],
    totalCount: offeringsQuery.data?.totalCount ?? 0,
    totalPages: Math.max(offeringsQuery.data?.totalPages ?? 1, 1),
    loading: offeringsQuery.isLoading,
    error: offeringsQuery.error ?? null,
    refetch: offeringsQuery.refetch,
    taxCategories: taxesQuery.data ?? [],
    selectedOfferingId,
    setSelectedOfferingId,
    selectedOffering: offeringDetailQuery.data ?? null,
    detailLoading: offeringDetailQuery.isLoading,
    createDialogOpen,
    setCreateDialogOpen,
    name,
    setName,
    description,
    setDescription,
    currencyCode,
    setCurrencyCode,
    pricingUnit,
    setPricingUnit,
    initialUnitPrice,
    setInitialUnitPrice,
    taxCategoryId,
    setTaxCategoryId,
    branchId,
    setBranchId: handleBranchChange,
    siteId,
    setSiteId,
    departmentId,
    setDepartmentId,
    formError,
    setFormError,
    isCreating: createMutation.isPending,
    isPublishing: publishMutation.isPending,
    submitCreateOffering,
    publishOffering,
    ...taxCreator,
  };
}
