import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { CreditCard, Play, Pause, XCircle, Calendar, Clock, AlertTriangle } from "lucide-react";
import type { SubscriptionView } from "./subscriptionTypes";
import { getTypeLabel, getStatusLabel, formatDate } from "./subscriptionLabels";

const STATUS_CONFIG: Record<
  string,
  { variant: "success" | "secondary" | "destructive" | "outline"; icon: typeof Clock }
> = {
  active: { variant: "success", icon: Play },
  trialing: { variant: "outline", icon: Clock },
  pendingpayment: { variant: "outline", icon: CreditCard },
  suspended: { variant: "destructive", icon: Pause },
  canceled: { variant: "secondary", icon: XCircle },
  expired: { variant: "destructive", icon: AlertTriangle },
  pastdue: { variant: "destructive", icon: AlertTriangle },
};
export function SubscriptionSummary({ vm, subscription, isInternal }: SubscriptionView) {
  const { t, language } = useI18n();
  const statusKey = subscription?.status?.toLowerCase() ?? "";
  const statusConfig = STATUS_CONFIG[statusKey] ?? STATUS_CONFIG.active;
  const StatusIcon = statusConfig.icon;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
      {/* Edition Name */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-nx-ink-2">{t("tenant.currentPlan")}</p>
        <p className="text-sm font-bold">{subscription.editionName || t("tenant.unknownPlan")}</p>
      </div>

      {/* Type Badge */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-nx-ink-2">{t("tenant.billingCycle")}</p>
        <Badge variant="outline" className="text-xs">
          {getTypeLabel(
            subscription.type,
            t,
            !isInternal && subscription.totalAmount === 0,
            isInternal,
          )}
        </Badge>
      </div>

      {/* Status Badge */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-nx-ink-2">{t("tenant.status")}</p>
        <Badge variant={statusConfig.variant} className="gap-1 text-xs">
          <StatusIcon className="h-3 w-3" />
          {getStatusLabel(subscription.status, t)}
        </Badge>
      </div>

      {/* Start Date */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-nx-ink-2">{t("tenant.startDate")}</p>
        <p className="flex items-center gap-1 text-sm font-medium">
          <Calendar className="h-3 w-3 text-nx-ink-2" />
          {formatDate(subscription.startDate, language)}
        </p>
      </div>

      {/* End Date / Days Remaining */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-nx-ink-2">{t("tenant.endDate")}</p>
        {subscription.endDate ? (
          <div>
            <p className="text-sm font-medium">{formatDate(subscription.endDate, language)}</p>
            {vm.daysRemaining !== null && (
              <p
                className={`text-xs ${vm.daysRemaining <= 7 ? "font-semibold text-destructive" : "text-nx-ink-2"}`}
              >
                {vm.daysRemaining > 0
                  ? `${vm.daysRemaining} ${t("tenant.daysLeft")}`
                  : t("tenant.expired")}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm font-medium text-nx-ink-2">{t("tenant.never")}</p>
        )}
      </div>
    </div>
  );
}
