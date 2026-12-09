"use client";

import { useCallback, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getCatalogPricingContainer } from "../../../di";
import type { CatalogPriceQuote } from "../../domain/entities/CatalogPricing";
import { catalogPricingKeys } from "../utils/catalogPricingKeys";

/** Options for Price Quote manual override mutations. */
export interface UseCatalogQuoteOverrideOptions {
  tenantScope: string | null;
  fallbackError: string;
  overrideValidation: string;
}

/** Manages auditable manual override state and submission for an active Price Quote. */
export function useCatalogQuoteOverride({
  tenantScope,
  fallbackError,
  overrideValidation,
}: UseCatalogQuoteOverrideOptions) {
  const { catalogPricingRepository } = getCatalogPricingContainer();
  const queryClient = useQueryClient();

  const [overrideTargetQuote, setOverrideTargetQuote] = useState<CatalogPriceQuote | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [overrideError, setOverrideError] = useState<string | null>(null);
  const overrideIntentRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const overrideMutation = useMutation({
    mutationFn: ({
      quoteId,
      input,
    }: {
      quoteId: string;
      input: Parameters<typeof catalogPricingRepository.overrideQuote>[1];
    }) => catalogPricingRepository.overrideQuote(quoteId, input),
    onSuccess: async () => {
      if (tenantScope) {
        await queryClient.invalidateQueries({ queryKey: catalogPricingKeys.all(tenantScope) });
      }
    },
  });

  const { mutateAsync: mutateOverride } = overrideMutation;

  const submitOverrideQuote = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!overrideTargetQuote) return { ok: false };
    const parsedAdjustment = Number(adjustmentAmount);
    const reason = overrideReason.trim();
    if (!Number.isFinite(parsedAdjustment) || !reason) {
      setOverrideError(overrideValidation);
      return { ok: false, error: overrideValidation };
    }

    setOverrideError(null);
    const fingerprint = JSON.stringify([overrideTargetQuote.id, parsedAdjustment, reason]);
    if (overrideIntentRef.current?.fingerprint !== fingerprint) {
      overrideIntentRef.current = { fingerprint, key: crypto.randomUUID() };
    }
    const intent = overrideIntentRef.current;

    try {
      await mutateOverride({
        quoteId: overrideTargetQuote.id,
        input: {
          adjustmentAmount: parsedAdjustment,
          reason,
          idempotencyKey: intent.key,
        },
      });
      overrideIntentRef.current = null;
      setOverrideTargetQuote(null);
      setAdjustmentAmount("");
      setOverrideReason("");
      return { ok: true };
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : fallbackError;
      setOverrideError(message);
      return { ok: false, error: message };
    }
  }, [
    adjustmentAmount,
    fallbackError,
    mutateOverride,
    overrideReason,
    overrideTargetQuote,
    overrideValidation,
  ]);

  return {
    overrideTargetQuote,
    setOverrideTargetQuote,
    adjustmentAmount,
    setAdjustmentAmount,
    overrideReason,
    setOverrideReason,
    overrideError,
    setOverrideError,
    isOverriding: overrideMutation.isPending,
    submitOverrideQuote,
  };
}
