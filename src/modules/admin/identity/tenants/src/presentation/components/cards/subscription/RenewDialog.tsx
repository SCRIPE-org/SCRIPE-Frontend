import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericSelect } from "@core/crud/components/generic-select";
import { Label } from "@core/ui/label";
import type { SubscriptionType } from "../../../../domain/types/SubscriptionTypes";
import type { CycleProps } from "./subscriptionTypes";
import { formatDate, getRenewOptions } from "./subscriptionLabels";

export function RenewDialog({
  vm,
  open: renewOpen,
  onOpenChange: setRenewOpen,
  currentEdition,
  selectedType,
  setSelectedType,
}: CycleProps) {
  const { t, language } = useI18n();
  const { subscription } = vm;
  return (
    <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("tenant.renewSubscription")}</DialogTitle>
          <DialogDescription>{t("tenant.renewDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {subscription && (
            <div className="space-y-1 rounded-nx-md bg-nx-raised p-3">
              <p className="text-xs text-nx-ink-2">{t("tenant.currentEndDate")}</p>
              <p className="text-sm font-medium">
                {subscription.endDate
                  ? formatDate(subscription.endDate, language)
                  : t("tenant.never")}
              </p>
            </div>
          )}
          <div className="space-y-2">
            <Label>{t("tenant.extendBy")}</Label>
            <GenericSelect
              options={getRenewOptions(t, currentEdition)}
              value={selectedType}
              onValueChange={(v: string | string[]) => setSelectedType(v as SubscriptionType)}
              placeholder={t("tenant.selectRenewalPeriod")}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setRenewOpen(false)} disabled={vm.isRenewing}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              vm.renewSubscription(selectedType);
              setRenewOpen(false);
            }}
            loading={vm.isRenewing}
          >
            {vm.isRenewing ? t("common.saving") : t("tenant.renew")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
