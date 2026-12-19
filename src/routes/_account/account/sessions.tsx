import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/sessions/loading";
import { AccountSessionsView } from "@modules/profile/core/src/presentation/views/AccountSessionsView";

export const Route = createFileRoute("/_account/account/sessions")({
  component: AccountSessionsPage,
  pendingComponent: Loading,
});

function AccountSessionsPage() {
  return <AccountSessionsView />;
}
