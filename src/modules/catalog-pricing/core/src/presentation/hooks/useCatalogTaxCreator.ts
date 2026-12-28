"use client";

import { useCallback, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getCatalogPricingContainer } from "../../../di";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

/** Input validation and notification options for inline Tax Category creation. */
export interface UseCatalogTaxCreatorOptions {
  tenantScope: string | null;
  fallbackError: string;
  validationMessage: string;
  onCreatedTaxId: (id: string) => void;
  onError: (message: string | null) => void;
}

/** Manages tenant Tax Category creation inside the Catalog Offerings flow. */
export function useCatalogTaxCreator({
  tenantScope,
  fallbackError,
  validationMessage,
  onCreatedTaxId,
  onError,
}: UseCatalogTaxCreatorOptions) {
  const { catalogPricingRepository } = getCatalogPricingContainer();
  const queryClient = useQueryClient();

  const [newTaxName, setNewTaxName] = useState("");
  const [newTaxCode, setNewTaxCode] = useState("");
  const [newTaxRate, setNewTaxRate] = useState("");
  const [newTaxInclusive, setNewTaxInclusive] = useState(false);

  const createTaxMutation = useMutation({
    mutationFn: (input: Parameters<typeof catalogPricingRepository.createTaxCategory>[0]) =>
      catalogPricingRepository.createTaxCategory(input),
    onSuccess: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: catalogPricingKeys.taxes(tenantScope) });
      }
    },
  });

  const { mutateAsync: mutateCreateTax } = createTaxMutation;

  const submitCreateTax = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const rate = Number(newTaxRate);
    const code = newTaxCode.trim().toUpperCase();
    if (
      !newTaxName.trim() ||
      !code ||
      code.length > 50 ||
      !Number.isFinite(rate) ||
      rate < 0 ||
      rate > 100
    ) {
      onError(validationMessage);
      return { ok: false, error: validationMessage };
    }
    onError(null);
    try {
      const created = await mutateCreateTax({
        name: newTaxName.trim(),
        code,
        ratePercentage: rate / 100,
        isInclusive: newTaxInclusive,
      });
      onCreatedTaxId(created.id);
      setNewTaxName("");
      setNewTaxCode("");
      setNewTaxRate("");
      setNewTaxInclusive(false);
      return { ok: true };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : fallbackError;
      onError(message);
      return { ok: false, error: message };
    }
  }, [
    fallbackError,
    mutateCreateTax,
    newTaxCode,
    newTaxInclusive,
    newTaxName,
    newTaxRate,
    onCreatedTaxId,
    onError,
    validationMessage,
  ]);

  return {
    newTaxName,
    setNewTaxName,
    newTaxCode,
    setNewTaxCode,
    newTaxRate,
    setNewTaxRate,
    newTaxInclusive,
    setNewTaxInclusive,
    isCreatingTax: createTaxMutation.isPending,
    submitCreateTax,
  };
}
