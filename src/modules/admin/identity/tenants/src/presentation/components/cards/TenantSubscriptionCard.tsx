import { useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { CreditCard } from "lucide-react";
import { useTenantSubscriptionViewModel } from "@modules/identity/tenants/src/presentation/viewmodels/useTenantSubscriptionViewModel";
import { Skeleton } from "@core/ui/skeleton";
import type { SubscriptionType } from "../../../domain/types/SubscriptionTypes";
import type { SubscriptionDialog } from "./subscription/subscriptionTypes";
import { ChangePlanDialog } from "./subscription/ChangePlanDialog";
import { RenewDialog } from "./subscription/RenewDialog";
import { ConvertDialog } from "./subscription/ConvertDialog";
import { ResumeDialog } from "./subscription/ResumeDialog";
import { SuspendDialog } from "./subscription/SuspendDialog";
import { CancelDialog } from "./subscription/CancelDialog";
import { CurrencyDialog } from "./subscription/CurrencyDialog";
import { SubscriptionActions } from "./subscription/SubscriptionActions";
import { SubscriptionSummary } from "./subscription/SubscriptionSummary";
import { SubscriptionPricing } from "./subscription/SubscriptionPricing";
import { SubscriptionNotices } from "./subscription/SubscriptionNotices";
interface TenantSubscriptionCardProps {
  tenantId: string;
  isInternal?: boolean;
}

export function TenantSubscriptionCard({
  tenantId,
  isInternal = false,
}: TenantSubscriptionCardProps) {
  return (
    <TenantSubscriptionScope
      key={JSON.stringify([tenantId, isInternal])}
      tenantId={tenantId}
      isInternal={isInternal}
    />
  );
}
function TenantSubscriptionScope({ tenantId, isInternal = false }: TenantSubscriptionCardProps) {
  const { t } = useI18n();
  const [promotionDate, setPromotionDate] = useState(() => new Date());
  const [dialog, setDialog] = useState<SubscriptionDialog | null>(null);
  const [selectedEditionId, setSelectedEditionId] = useState("");
  const vm = useTenantSubscriptionViewModel(tenantId, selectedEditionId, dialog === "plan");
  const { subscription } = vm;
  const [selectedType, setSelectedType] = useState<SubscriptionType>("Monthly");
  const [restoreType, setRestoreType] = useState<SubscriptionType>("Monthly");
  const [selectedCurrency, setSelectedCurrency] = useState("");
  const currentEdition =
    vm.availableEditions?.find((e) => e.id === subscription?.editionId) ?? null;
  function showDialog(next: SubscriptionDialog) {
    if (isInternal) return;
    if (next === "plan") {
      setPromotionDate(new Date());
      setSelectedEditionId(subscription?.editionId || "");
    }
    if (next === "renew" || next === "plan")
      setSelectedType((subscription?.type as SubscriptionType) || "Monthly");
    if (next === "convert") setSelectedType("Monthly");
    if (next === "resume" && vm.isDowngraded)
      setRestoreType((vm.downgradedFromType as SubscriptionType) || "Monthly");
    if (next === "currency") setSelectedCurrency(subscription?.currency || "USD");
    setDialog(next);
  }
  function reassign() {
    if (isInternal) return;
    setPromotionDate(new Date());
    setSelectedEditionId("");
    setSelectedType("Monthly");
    setDialog("plan");
  }
  function propsFor(name: SubscriptionDialog) {
    return {
      vm,
      open: dialog === name,
      onOpenChange: (open: boolean) =>
        setDialog((current) => (open ? name : current === name ? null : current)),
    };
  }
  const cycle = { currentEdition, selectedType, setSelectedType };
  const planDialog = !isInternal && (
    <ChangePlanDialog
      promotionDate={promotionDate}
      onSelectionChange={() => setPromotionDate(new Date())}
      {...propsFor("plan")}
      {...cycle}
      selectedEditionId={selectedEditionId}
      setSelectedEditionId={setSelectedEditionId}
    />
  );

  if (vm.isLoading) {
    return (
      <Card>
        <CardHeader className="space-y-2">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }
  if (!subscription) {
    return (
      <>
        <EmptyState
          icon={CreditCard}
          size="sm"
          title={t("tenant.noSubscription")}
          action={
            !isInternal ? (
              <Button variant="outline" size="sm" onClick={reassign}>
                {t("tenant.assignPlan")}
              </Button>
            ) : undefined
          }
        />
        {planDialog}
      </>
    );
  }
  const view = { subscription, vm, isInternal };
  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4" />
              {t("tenant.subscriptionPlan")}
            </CardTitle>
            <CardDescription>{t("tenant.subscriptionPlanDesc")}</CardDescription>
          </div>
          {isInternal && (
            <Badge variant="info" className="text-xs">
              {t("tenant.internalSovereignBadge")}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          <SubscriptionSummary {...view} />
          <SubscriptionPricing subscription={subscription} isInternal={isInternal} />
          <SubscriptionNotices
            {...view}
            onRestore={() => showDialog("resume")}
            onReassign={reassign}
          />
          <SubscriptionActions {...view} onOpen={showDialog} />
        </CardContent>
      </Card>

      {/* ── Dialogs ── */}
      {!isInternal && (
        <>
          {planDialog}
          <RenewDialog {...propsFor("renew")} {...cycle} />
          <ConvertDialog {...propsFor("convert")} {...cycle} />
          <SuspendDialog {...propsFor("suspend")} />
          <CancelDialog {...propsFor("cancel")} />
          <ResumeDialog
            {...propsFor("resume")}
            currentEdition={currentEdition}
            restoreType={restoreType}
            setRestoreType={setRestoreType}
          />
          <CurrencyDialog
            {...propsFor("currency")}
            selectedCurrency={selectedCurrency}
            setSelectedCurrency={setSelectedCurrency}
          />
        </>
      )}
    </>
  );
}
