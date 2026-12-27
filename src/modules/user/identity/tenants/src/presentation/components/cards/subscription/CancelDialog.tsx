import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { XCircle, AlertTriangle, ArrowDownCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { parseLocalizedNumber } from "@core/utils/number-parser";
import { Textarea } from "@core/ui/textarea";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import type { DialogProps } from "./subscriptionTypes";
import { RefundOptions } from "./RefundOptions";
export function CancelDialog({ vm, open: cancelOpen, onOpenChange: setCancelOpen }: DialogProps) {
  const { t } = useI18n();
  const [cancelReason, setCancelReason] = useState("");
  const [useFallbackOnCancel, setUseFallbackOnCancel] = useState(true);
  const [cancelRefundType, setCancelRefundType] = useState<string>("None");
  const [cancelCustomAmount, setCancelCustomAmount] = useState("");
  const closeCancelDialog = () => {
    setCancelOpen(false);
    setCancelReason("");
    setUseFallbackOnCancel(true);
    setCancelRefundType("None");
    setCancelCustomAmount("");
  };
  return (
    <Dialog
      open={cancelOpen}
      onOpenChange={(open) => {
        if (!open) closeCancelDialog();
        else setCancelOpen(true);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">{t("tenant.cancelSubscription")}</DialogTitle>
          <DialogDescription>{t("tenant.cancelDesc")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Fallback toggle */}
          {vm.hasFallback && (
            <div className="space-y-3 rounded-nx-md border border-nx-line p-3">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-sm font-medium">
                    {t("tenant.downgradeToFallback", { edition: vm.fallbackEditionName ?? "" })}
                  </Label>
                  <p className="text-xs text-nx-ink-2">
                    {useFallbackOnCancel
                      ? t("tenant.cancelDowngradeDesc", { edition: vm.fallbackEditionName ?? "" })
                      : t("tenant.cancelPermanentDesc")}
                  </p>
                </div>
                <Switch checked={useFallbackOnCancel} onCheckedChange={setUseFallbackOnCancel} />
              </div>
            </div>
          )}
          {/* Admin deactivation warning */}
          {!useFallbackOnCancel || !vm.hasFallback ? (
            <div className="flex items-center gap-2 rounded-nx-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t("tenant.cancelAdminWarning")}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
              <ArrowDownCircle className="h-4 w-4 shrink-0" />
              <span>
                {t("tenant.cancelDowngradeKeepActive", { edition: vm.fallbackEditionName ?? "" })}
              </span>
            </div>
          )}
          <div className="space-y-2">
            <Label>{t("tenant.cancelReason")}</Label>
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t("tenant.cancelReasonPlaceholder")}
              className="min-h-[80px]"
            />
          </div>
          <RefundOptions
            mode="cancel"
            subscription={vm.subscription}
            refundType={cancelRefundType}
            setRefundType={setCancelRefundType}
            customAmount={cancelCustomAmount}
            setCustomAmount={setCancelCustomAmount}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={closeCancelDialog} disabled={vm.isCanceling}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              vm.cancelSubscription(
                cancelReason.trim() || undefined,
                vm.hasFallback ? useFallbackOnCancel : undefined,
                cancelRefundType === "Custom" ? "ProRata" : cancelRefundType,
                cancelRefundType === "Custom" && cancelCustomAmount
                  ? parseLocalizedNumber(cancelCustomAmount)
                  : undefined,
              );
              closeCancelDialog();
            }}
            loading={vm.isCanceling}
          >
            {!vm.isCanceling && <XCircle className="me-2 h-4 w-4" />}
            {useFallbackOnCancel && vm.hasFallback
              ? t("tenant.downgrade")
              : t("tenant.confirmCancel")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
