import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Play, RotateCcw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericSelect } from "@core/crud/components/generic-select";
import { formatDateUtc } from "@core/common/utils";
import { Label } from "@core/ui/label";
import type { SubscriptionType } from "../../../../domain/types/SubscriptionTypes";
import type { DialogProps, CycleProps } from "./subscriptionTypes";
import { getTypeLabel, getConvertOptions } from "./subscriptionLabels";

export function ResumeDialog({
  vm,
  open: resumeOpen,
  onOpenChange: setResumeOpen,
  restoreType,
  setRestoreType,
  currentEdition,
}: DialogProps &
  Pick<CycleProps, "currentEdition"> & {
    restoreType: SubscriptionType;
    setRestoreType: (value: SubscriptionType) => void;
  }) {
  const { t, language } = useI18n();
  const { subscription } = vm;
  const isRestore = vm.isDowngraded;
  return (
    <Dialog open={resumeOpen} onOpenChange={setResumeOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isRestore ? t("tenant.restoreOriginalPlan") : t("tenant.resumeSubscription")}
          </DialogTitle>
          <DialogDescription>
            {isRestore ? t("tenant.restoreDesc") : t("tenant.resumeDesc")}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {isRestore ? (
            /* ── RESTORE FROM DOWNGRADE ── */
            <>
              {/* Original Plan Info */}
              <div className="space-y-1 rounded-nx-md bg-nx-raised p-3">
                <p className="text-xs text-nx-ink-2">{t("tenant.originalPlan")}</p>
                <p className="text-sm font-medium">
                  {vm.downgradedFromEditionName} — {getTypeLabel(vm.downgradedFromType || "", t)}
                </p>
                {vm.downgradedAt && (
                  <p className="text-xs text-nx-ink-2">
                    {t("tenant.downgradedOn")}: {formatDateUtc(vm.downgradedAt, language)}
                  </p>
                )}
              </div>

              {/* Billing Cycle Chooser */}
              <div className="space-y-2">
                <Label>{t("tenant.billingCycle")}</Label>
                <GenericSelect
                  value={restoreType}
                  onValueChange={(v: string) => setRestoreType(v as SubscriptionType)}
                  options={getConvertOptions(t, currentEdition)}
                  placeholder={t("tenant.selectBillingCycle")}
                />
                <p className="text-xs text-nx-ink-2">{t("tenant.chooseBillingCycle")}</p>
              </div>

              {/* Info Banner */}
              <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>{t("tenant.restoreInfo")}</span>
              </div>
            </>
          ) : (
            /* ── RESUME FROM SUSPEND ── */
            <>
              <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
                <Play className="h-4 w-4 shrink-0" />
                <span>{t("tenant.resumeAdminWarning")}</span>
              </div>
              {subscription && (
                <div className="space-y-1 rounded-nx-md bg-nx-raised p-3">
                  <p className="text-xs text-nx-ink-2">{t("tenant.currentPlan")}</p>
                  <p className="text-sm font-medium">
                    {subscription.editionName} — {getTypeLabel(subscription.type, t)}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setResumeOpen(false)} disabled={vm.isResuming}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              if (isRestore) {
                vm.resumeSubscription(restoreType);
              } else {
                vm.resumeSubscription();
              }
              setResumeOpen(false);
            }}
            loading={vm.isResuming}
          >
            {!vm.isResuming &&
              (isRestore ? (
                <RotateCcw className="me-2 h-4 w-4" />
              ) : (
                <Play className="me-2 h-4 w-4" />
              ))}
            {isRestore ? t("tenant.confirmRestore") : t("tenant.confirmResume")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
