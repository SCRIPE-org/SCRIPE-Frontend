import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  Pencil,
  RefreshCw,
  Play,
  Pause,
  XCircle,
  ArrowUpCircle,
  RotateCcw,
  Globe,
  FileDown,
} from "lucide-react";
import type { SubscriptionView, SubscriptionDialog } from "./subscriptionTypes";

export function SubscriptionActions({
  vm,
  isInternal,
  onOpen,
}: Pick<SubscriptionView, "vm" | "isInternal"> & { onOpen: (dialog: SubscriptionDialog) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap gap-2 border-t border-nx-line pt-3">
      {/* Change Plan — hidden for PendingPayment, Canceled, Expired, and Internal tenants */}
      {!vm.isPendingPayment && !vm.isCanceled && !vm.isExpired && !isInternal && (
        <Button variant="outline" size="sm" onClick={() => onOpen("plan")}>
          <Pencil className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.changePlan")}
        </Button>
      )}

      {/* Renew — hidden for Lifetime */}
      {vm.canRenew && !isInternal && (
        <Button variant="outline" size="sm" onClick={() => onOpen("renew")}>
          <RefreshCw className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.renew")}
        </Button>
      )}

      {/* Convert Trial */}
      {vm.canConvertTrial && !isInternal && (
        <Button variant="default" size="sm" onClick={() => onOpen("convert")}>
          <ArrowUpCircle className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.convertTrial")}
        </Button>
      )}

      {/* Suspend */}
      {vm.canSuspend && !isInternal && (
        <Button
          variant="outline"
          size="sm"
          className="text-warning hover:text-warning/90"
          onClick={() => onOpen("suspend")}
        >
          <Pause className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.suspend")}
        </Button>
      )}

      {/* Resume / Restore — dynamic label */}
      {vm.canResume && !isInternal && (
        <Button variant="default" size="sm" onClick={() => onOpen("resume")}>
          {vm.isDowngraded ? (
            <>
              <RotateCcw className="me-1.5 h-3.5 w-3.5" />
              {t("tenant.restoreOriginalPlan")}
            </>
          ) : (
            <>
              <Play className="me-1.5 h-3.5 w-3.5" />
              {t("tenant.resume")}
            </>
          )}
        </Button>
      )}

      {/* Cancel */}
      {vm.canCancel && !isInternal && (
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => onOpen("cancel")}
        >
          <XCircle className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.cancel")}
        </Button>
      )}

      {/* Resync Permissions — hidden for PendingPayment */}
      {!vm.isPendingPayment && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => vm.resyncPermissions()}
          loading={vm.isResyncing}
          aria-label={t("tenant.resyncPermissions")}
          title={t("tenant.resyncPermissions")}
        >
          {!vm.isResyncing && <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
        </Button>
      )}

      {/* Change Currency */}
      {vm.isActive && !isInternal && (
        <Button variant="outline" size="sm" onClick={() => onOpen("currency")}>
          <Globe className="me-1.5 h-3.5 w-3.5" />
          {t("tenant.changeCurrency")}
        </Button>
      )}

      {/* Download Receipt */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => vm.downloadReceipt()}
        loading={vm.isDownloadingReceipt}
      >
        {!vm.isDownloadingReceipt && <FileDown className="me-1.5 h-3.5 w-3.5" />}
        {t("tenant.downloadReceipt")}
      </Button>
    </div>
  );
}
