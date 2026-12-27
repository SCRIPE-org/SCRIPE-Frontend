import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Pause, AlertTriangle, ArrowDownCircle } from "lucide-react";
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
export function SuspendDialog({
  vm,
  open: suspendOpen,
  onOpenChange: setSuspendOpen,
}: DialogProps) {
  const { t } = useI18n();
  const [suspendReason, setSuspendReason] = useState("");
  const [useFallbackOnSuspend, setUseFallbackOnSuspend] = useState(true);
  const [suspendRefundType, setSuspendRefundType] = useState<string>("None");
  const [suspendCustomAmount, setSuspendCustomAmount] = useState("");
  const closeSuspendDialog = () => {
    setSuspendOpen(false);
    setSuspendReason("");
    setUseFallbackOnSuspend(true);
    setSuspendRefundType("None");
    setSuspendCustomAmount("");
  };
  return (
    <Dialog
      open={suspendOpen}
      onOpenChange={(open) => {
        if (!open) closeSuspendDialog();
        else setSuspendOpen(true);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">{t("tenant.suspendSubscription")}</DialogTitle>
          <DialogDescription>{t("tenant.suspendDesc")}</DialogDescription>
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
                    {useFallbackOnSuspend
                      ? t("tenant.downgradeDesc", { edition: vm.fallbackEditionName ?? "" })
                      : t("tenant.fullSuspendDesc")}
                  </p>
                </div>
                <Switch checked={useFallbackOnSuspend} onCheckedChange={setUseFallbackOnSuspend} />
              </div>
            </div>
          )}
          {/* Admin deactivation warning */}
          {!useFallbackOnSuspend || !vm.hasFallback ? (
            <div className="flex items-center gap-2 rounded-nx-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t("tenant.suspendAdminWarning")}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
              <ArrowDownCircle className="h-4 w-4 shrink-0" />
              <span>
                {t("tenant.downgradeKeepActive", { edition: vm.fallbackEditionName ?? "" })}
              </span>
            </div>
          )}
          <div className="space-y-2">
            <Label>{t("tenant.suspendReason")} *</Label>
            <Textarea
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder={t("tenant.suspendReasonPlaceholder")}
              className="min-h-[80px]"
            />
            {suspendReason.length > 0 && suspendReason.trim().length < 3 && (
              <p className="text-xs text-destructive">{t("tenant.suspendReasonMinLength")}</p>
            )}
          </div>
          <RefundOptions
            mode="suspend"
            subscription={vm.subscription}
            refundType={suspendRefundType}
            setRefundType={setSuspendRefundType}
            customAmount={suspendCustomAmount}
            setCustomAmount={setSuspendCustomAmount}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={closeSuspendDialog} disabled={vm.isSuspending}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              if (suspendReason.trim().length >= 3) {
                vm.suspendSubscription(
                  suspendReason.trim(),
                  vm.hasFallback ? useFallbackOnSuspend : undefined,
                  suspendRefundType === "Custom" ? "ProRata" : suspendRefundType,
                  suspendRefundType === "Custom" && suspendCustomAmount
                    ? parseLocalizedNumber(suspendCustomAmount)
                    : undefined,
                );
                closeSuspendDialog();
              }
            }}
            disabled={suspendReason.trim().length < 3}
            loading={vm.isSuspending}
          >
            {!vm.isSuspending && <Pause className="me-2 h-4 w-4" />}
            {useFallbackOnSuspend && vm.hasFallback ? t("tenant.downgrade") : t("tenant.suspend")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
