import { useRef, useState } from "react";
import type { DowngradeImpactReport } from "../../../../domain/types/SubscriptionTypes";
import type { SubscriptionViewModel } from "./subscriptionTypes";

export function usePlanPreview(
  vm: Pick<SubscriptionViewModel, "getDowngradeImpact" | "previewPrice"> & {
    subscription?: { editionId?: string | null; currency?: string | null };
  },
) {
  const { subscription } = vm;
  const [impactReport, setImpactReport] = useState<DowngradeImpactReport | null>(null);
  const [previewAmount, setPreviewAmount] = useState<number | null>(null);
  const [isLoadingPrice, setIsLoadingPrice] = useState(false);
  const [isLoadingImpact, setIsLoadingImpact] = useState(false);
  const impactRequest = useRef(0);
  const priceRequest = useRef(0);
  function resetPreview() {
    impactRequest.current++;
    priceRequest.current++;
    setImpactReport(null);
    setPreviewAmount(null);
    setIsLoadingImpact(false);
    setIsLoadingPrice(false);
  }
  async function fetchImpact(id: string) {
    const request = ++impactRequest.current;
    setImpactReport(null);
    if (!id || !subscription || id === subscription.editionId) {
      setIsLoadingImpact(false);
      return;
    }
    setIsLoadingImpact(true);
    try {
      const report = await vm.getDowngradeImpact(id);
      if (request === impactRequest.current) setImpactReport(report);
    } catch {
      if (request === impactRequest.current) setImpactReport(null);
    } finally {
      if (request === impactRequest.current) setIsLoadingImpact(false);
    }
  }
  async function fetchPrice(id: string, type: string) {
    const request = ++priceRequest.current;
    setPreviewAmount(null);
    if (!id) {
      setIsLoadingPrice(false);
      return;
    }
    setIsLoadingPrice(true);
    try {
      const amount = await vm.previewPrice(id, subscription?.currency || "USD", type);
      if (request === priceRequest.current) setPreviewAmount(amount);
    } catch {
      if (request === priceRequest.current) setPreviewAmount(null);
    } finally {
      if (request === priceRequest.current) setIsLoadingPrice(false);
    }
  }
  return {
    impactReport,
    previewAmount,
    isLoadingImpact,
    isLoadingPrice,
    fetchImpact,
    fetchPrice,
    resetPreview,
  };
}
