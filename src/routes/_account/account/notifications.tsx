import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/notifications/Loading";
import { AccountNotificationsView } from "@modules/profile/core/src/presentation/views/AccountNotificationsView";

export const Route = createFileRoute("/_account/account/notifications")({
  component: AccountNotificationsPage,
  pendingComponent: Loading,
});

function AccountNotificationsPage() {
  return <AccountNotificationsView />;
}
