import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/activity/Loading";
import { AccountActivityView } from "@modules/profile/core/src/presentation/views/AccountActivityView";

export const Route = createFileRoute("/_account/account/activity")({
  component: AccountActivityPage,
  pendingComponent: Loading,
});

function AccountActivityPage() {
  return <AccountActivityView />;
}
