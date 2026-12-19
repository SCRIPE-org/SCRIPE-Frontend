import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/preferences/loading";
import { AccountPreferencesView } from "@modules/profile/core/src/presentation/views/AccountPreferencesView";

export const Route = createFileRoute("/_account/account/preferences")({
  component: AccountPreferencesPage,
  pendingComponent: Loading,
});

function AccountPreferencesPage() {
  return <AccountPreferencesView />;
}
