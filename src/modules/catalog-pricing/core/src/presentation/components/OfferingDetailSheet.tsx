"use client";

import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import type { CatalogOfferingDetail } from "../../domain/entities/CatalogPricing";
import { formatMoneyAmount } from "../utils/formatCatalogScope";

/** Props for {@link OfferingDetailSheet}. */
export interface OfferingDetailSheetProps {
  open: boolean;
  loading: boolean;
  offering: CatalogOfferingDetail | null;
  onClose: () => void;
}

/** Side drawer showing authoritative metadata and pricing status for a single Offering. */
export function OfferingDetailSheet({
  open,
  loading,
  offering,
  onClose,
}: OfferingDetailSheetProps) {
  const { t } = useI18n();

  return (
    <DetailSheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title={t("catalogPricing.offerings.detailTitle")}
    >
      <DetailSheetHeader>
        <p className="text-lg font-semibold text-nx-ink">
          {offering?.name ?? t("catalogPricing.offerings.detailTitle")}
        </p>
      </DetailSheetHeader>
      <DetailSheetBody className="space-y-4 p-6">
        {loading ? (
          <LoadingRegion loading={true}>
            <FormSkeleton fields={4} columns={1} showActions={false} />
          </LoadingRegion>
        ) : (
          offering && (
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b border-nx-line pb-2">
                <dt className="text-nx-ink-2">{t("catalogPricing.offerings.columns.status")}</dt>
                <dd className="font-medium text-nx-ink">{offering.status}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-nx-line pb-2">
                <dt className="text-nx-ink-2">{t("catalogPricing.offerings.columns.unit")}</dt>
                <dd className="font-medium text-nx-ink">
                  {t(`catalogPricing.offerings.units.${offering.pricingUnit}`, {
                    defaultValue: offering.pricingUnit,
                  })}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-nx-line pb-2">
                <dt className="text-nx-ink-2">{t("catalogPricing.offerings.columns.rate")}</dt>
                <dd className="font-medium text-nx-ink" dir="ltr">
                  {offering.activeUnitPrice !== null
                    ? formatMoneyAmount(
                        offering.activeUnitPrice,
                        offering.activeCurrencyCode ?? offering.defaultCurrencyCode,
                      )
                    : offering.defaultCurrencyCode}
                </dd>
              </div>
              {offering.description && (
                <div className="space-y-1">
                  <dt className="text-nx-ink-2">
                    {t("catalogPricing.offerings.fields.description")}
                  </dt>
                  <dd className="text-nx-ink">{offering.description}</dd>
                </div>
              )}
            </dl>
          )
        )}
      </DetailSheetBody>
      <DetailSheetFooter>
        <Button variant="outline" onClick={onClose}>
          {t("catalogPricing.common.close")}
        </Button>
      </DetailSheetFooter>
    </DetailSheet>
  );
}
