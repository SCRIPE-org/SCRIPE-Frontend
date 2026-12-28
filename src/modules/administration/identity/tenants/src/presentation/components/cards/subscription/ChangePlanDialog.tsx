import { eligiblePlanPromotions } from "./planPromotions";
import { useState, useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AlertTriangle } from "lucide-react";
import { useConvertedAmount } from "@core/hooks/useConvertedAmount";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericSelect } from "@core/crud/components/generic-select";
import type { GenericSelectOption } from "@core/crud/components/generic-select";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import type { SubscriptionType } from "../../../../domain/types/SubscriptionTypes";
import type { CycleProps } from "./subscriptionTypes";
import { getBillingCycleOptions } from "./subscriptionLabels";
import { usePlanPreview } from "./usePlanPreview";
export function ChangePlanDialog({
  vm,
  open: changePlanOpen,
  promotionDate,
  onSelectionChange,
  onOpenChange,
  selectedEditionId,
  setSelectedEditionId,
  selectedType,
  setSelectedType,
  currentEdition,
}: CycleProps & {
  promotionDate: Date;
  onSelectionChange: () => void;
  selectedEditionId: string;
  setSelectedEditionId: (id: string) => void;
}) {
  const { t } = useI18n();
  const { formatDisplay } = useConvertedAmount();
  const { subscription } = vm;
  const [promoCode, setPromoCode] = useState("");
  const [selectedPromotionId, setSelectedPromotionId] = useState("");
  const {
    impactReport,
    previewAmount,
    isLoadingImpact,
    isLoadingPrice,
    fetchImpact,
    fetchPrice,
    resetPreview,
  } = usePlanPreview(vm);
  function setChangePlanOpen(open: boolean) {
    if (!open) {
      resetPreview();
      setPromoCode("");
      setSelectedPromotionId("");
    }
    onOpenChange(open);
  }
  const { changePlanPromotionsRaw, isLoadingChangePlanPromos } = vm;

  const changePlanPromotions = useMemo(
    () => eligiblePlanPromotions(changePlanPromotionsRaw, selectedType, promotionDate),
    [changePlanPromotionsRaw, selectedType, promotionDate],
  );

  // Edition options for GenericSelect
  const editionOptions: GenericSelectOption[] = (vm.availableEditions || []).map((e) => ({
    value: e.id,
    label: e.name || e.displayNameEn || e.id,
  }));
  const selectedEdition =
    (vm.availableEditions || []).find((e) => e.id === selectedEditionId) || currentEdition;
  return (
    <Dialog open={changePlanOpen} onOpenChange={setChangePlanOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("tenant.changeSubscriptionPlan")}</DialogTitle>
          <DialogDescription>{t("tenant.changeSubscriptionPlanDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>{t("tenant.selectPlan")}</Label>
            <GenericSelect
              options={editionOptions}
              value={selectedEditionId}
              onValueChange={(v: string | string[]) => {
                const id = v as string;
                if (id !== selectedEditionId) {
                  setSelectedPromotionId("");
                  setPromoCode("");
                }
                onSelectionChange();
                setSelectedEditionId(id);
                fetchImpact(id);
                const targetEdition = (vm.availableEditions || []).find((e) => e.id === id);
                const newType = targetEdition?.isFree ? "Lifetime" : selectedType;
                if (targetEdition?.isFree) {
                  setSelectedType("Lifetime");
                }
                fetchPrice(id, newType);
              }}
              placeholder={t("tenant.selectAPlan")}
            />
          </div>
          {selectedEditionId && (
            <>
              <div className="space-y-2">
                <Label>{t("tenant.billingCycle")}</Label>
                <GenericSelect
                  options={getBillingCycleOptions(t, selectedEdition)}
                  value={selectedType}
                  onValueChange={(v: string | string[]) => {
                    const type = v as SubscriptionType;
                    if (
                      type !== selectedType &&
                      selectedPromotionId &&
                      changePlanPromotionsRaw.some(
                        (p) =>
                          p.id === selectedPromotionId &&
                          p.applicableCycle &&
                          p.applicableCycle !== type,
                      )
                    ) {
                      setSelectedPromotionId("");
                      setPromoCode("");
                    }
                    onSelectionChange();
                    setSelectedType(type);
                    fetchPrice(selectedEditionId, type);
                  }}
                  placeholder={t("tenant.selectBillingCycle")}
                />
              </div>

              {/* ── Promotion Picker ── */}
              {changePlanPromotions.length > 0 && (
                <div className="space-y-2">
                  <Label>{t("tenant.selectPromotion")}</Label>
                  <GenericSelect
                    options={[
                      { value: "", label: t("tenant.noPromotion") },
                      ...changePlanPromotions.map((p) => ({
                        value: p.id,
                        label: t("tenant.promotionDiscountLabel", {
                          name: p.name,
                          amount:
                            p.type === "Percentage"
                              ? String(p.discountValue) + "%"
                              : String(p.discountValue),
                        }),
                      })),
                    ]}
                    value={selectedPromotionId}
                    onValueChange={(v: string | string[]) => {
                      setSelectedPromotionId(v as string);
                      if (v !== selectedPromotionId) setPromoCode("");
                    }}
                    placeholder={t("tenant.selectPromotion")}
                  />
                </div>
              )}
              {/* ── Promo Code (only for code-required promotions) ── */}
              {selectedPromotionId &&
                changePlanPromotions.find((p) => p.id === selectedPromotionId)?.requiresCode && (
                  <div className="space-y-2">
                    <Label>{t("tenant.promoCode")}</Label>
                    <Input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder={t("tenant.promoCodePlaceholder")}
                    />
                  </div>
                )}
              {/* No promotions but allow raw promo code entry */}
              {changePlanPromotions.length === 0 &&
                !isLoadingChangePlanPromos &&
                selectedEditionId && (
                  <div className="space-y-2">
                    <Label>{t("tenant.promoCode")}</Label>
                    <Input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder={t("tenant.promoCodePlaceholder")}
                    />
                  </div>
                )}

              {/* ── Price Preview ── */}
              {isLoadingPrice && (
                <div className="flex items-center gap-2 text-sm text-nx-ink-2">
                  <LoadingSpinner size="inline" showText={false} />
                  {t("common.loading")}
                </div>
              )}
              {!isLoadingPrice && previewAmount !== null && previewAmount >= 0 && (
                <div className="rounded-nx-md border border-success/30 bg-success/5 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-nx-ink-2">
                      {t("tenant.totalAmount")}
                    </span>
                    <span className="text-lg font-bold tabular-nums text-success">
                      {previewAmount === 0
                        ? t("tenant.typeLabel.free")
                        : formatDisplay(previewAmount, subscription?.currency || "USD")}
                    </span>
                  </div>
                </div>
              )}

              {/* ── Downgrade Impact Warning ── */}
              {isLoadingImpact && (
                <div className="flex items-center gap-2 text-sm text-nx-ink-2">
                  <LoadingSpinner size="inline" showText={false} />
                  {t("tenant.checkingImpact")}
                </div>
              )}
              {!isLoadingImpact && impactReport?.hasOverflow && (
                <div className="space-y-2 rounded-nx-md border border-destructive/30 bg-destructive/5 p-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    {t("tenant.downgradeWarning")}
                  </div>
                  <div className="space-y-1">
                    {impactReport.overflows.map((o, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span className="text-nx-ink-2">{o.resourceType}</span>
                        <span className="font-mono tabular-nums text-destructive">
                          {o.currentCount} / {o.newLimit === -1 ? "∞" : o.newLimit}
                          <span className="ms-1 font-semibold text-destructive">
                            (+{o.overflowCount} {t("tenant.overflow")})
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-nx-ink-2">{t("tenant.overflowInfo")}</p>
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setChangePlanOpen(false)}
            disabled={vm.isChanging}
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant={impactReport?.hasOverflow ? "destructive" : "default"}
            onClick={() => {
              if (selectedEditionId) {
                // C-4 FIX: Use assignEdition for no-subscription state, changeEdition for existing
                if (vm.hasNoSubscription || vm.canReassign) {
                  vm.assignEdition(
                    selectedEditionId,
                    selectedType,
                    subscription?.currency,
                    promoCode.trim() || undefined,
                    selectedPromotionId || undefined,
                  );
                } else {
                  vm.changeEdition(
                    selectedEditionId,
                    selectedType,
                    subscription?.currency,
                    promoCode.trim() || undefined,
                    selectedPromotionId || undefined,
                  );
                }
                setChangePlanOpen(false);
              }
            }}
            disabled={!selectedEditionId}
            loading={vm.isChanging || vm.isAssigning}
          >
            {!(vm.isChanging || vm.isAssigning) &&
              (impactReport?.hasOverflow
                ? t("tenant.confirmDowngrade")
                : vm.hasNoSubscription || vm.canReassign
                  ? t("tenant.assignPlan")
                  : t("common.save"))}
            {(vm.isChanging || vm.isAssigning) && t("common.saving")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
