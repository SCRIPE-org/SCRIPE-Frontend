/**
 * MyCustomerAccountSubscriptionView — subscriber self-service page for the caller's own
 * CustomerAccountSubscription (plan, features, cancel). Composes the four
 * my-subscription/* cards that already existed but were never wired to a route.
 */
"use client";

import { useCurrentSubscriberSubscriptionViewModel } from "../viewmodels/useCurrentSubscriberSubscriptionViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { PageHeader } from "@core/ui/page-header";
import { LoadingRegion } from "@core/ui/loading-region";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";
import { CreditCard } from "lucide-react";
import { NoSubscriptionCard } from "../components/my-subscription/NoSubscriptionCard";
import { SubscriptionStatusCard } from "../components/my-subscription/SubscriptionStatusCard";
import { SubscriptionFeaturesCard } from "../components/my-subscription/SubscriptionFeaturesCard";
import { SubscriptionActionsCard } from "../components/my-subscription/SubscriptionActionsCard";

/**
 * Documentation for module export
 */
export function MyCustomerAccountSubscriptionView() {
  useModuleLocales(() => import("../../../locales"), "customer-account-subscriptions");
  const vm = useCurrentSubscriberSubscriptionViewModel();
  const { t, language } = useI18n();

  if (vm.isLoading) {
    return (
      <LoadingRegion loading={true}>
        <DetailPageSkeleton />
      </LoadingRegion>
    );
  }

  if (vm.error && !vm.subscription) {
    return <ErrorMessage message={t("common.error")} onRetry={() => vm.refetch()} fullHeight />;
  }

  if (!vm.hasSubscription || !vm.subscription) {
    return <NoSubscriptionCard t={t} />;
  }

  const sub = vm.subscription;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-col gap-6">
        <PageHeader
          icon={CreditCard}
          title={t("entitlements.mySubscription.title")}
          description={t("entitlements.mySubscription.description")}
        />

        <SubscriptionStatusCard subscription={sub} t={t} language={language} />
        <SubscriptionFeaturesCard subscription={sub} t={t} language={language} />
        <SubscriptionActionsCard
          subscription={sub}
          onCancel={vm.cancel}
          isCancelling={vm.isCancelling}
          t={t}
        />
      </div>
    </div>
  );
}
