import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AlertTriangle } from "lucide-react";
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
import { getConvertOptions } from "./subscriptionLabels";

export function ConvertDialog({
  vm,
  open: convertOpen,
  onOpenChange: setConvertOpen,
  currentEdition,
  selectedType,
  setSelectedType,
}: CycleProps) {
  const { t } = useI18n();
  return (
    <Dialog open={convertOpen} onOpenChange={setConvertOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("tenant.convertTrial")}</DialogTitle>
          <DialogDescription>{t("tenant.convertTrialDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="flex items-center gap-2 rounded-nx-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t("tenant.trialOnceWarning")}</span>
          </div>
          <div className="space-y-2">
            <Label>{t("tenant.selectBillingCycle")}</Label>
            <GenericSelect
              options={getConvertOptions(t, currentEdition)}
              value={selectedType}
              onValueChange={(v: string | string[]) => setSelectedType(v as SubscriptionType)}
              placeholder={t("tenant.selectBillingCycle")}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setConvertOpen(false)}
            disabled={vm.isConverting}
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() => {
              vm.convertTrial(selectedType);
              setConvertOpen(false);
            }}
            loading={vm.isConverting}
          >
            {vm.isConverting ? t("common.saving") : t("tenant.convertToPaid")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
