import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/activity/loading";
import { AccountActivityView } from "@modules/profile/core/src/presentation/views/AccountActivityView";

export const Route = createFileRoute("/_account/account/activity")({
  component: AccountActivityPage,
  pendingComponent: Loading,
});

function AccountActivityPage() {
  return <AccountActivityView />;
}
