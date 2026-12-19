import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/integrations/loading";
import { AccountIntegrationsView } from "@modules/profile/core/src/presentation/views/AccountIntegrationsView";

export const Route = createFileRoute("/_account/account/integrations/")({
  component: AccountIntegrationsPage,
  pendingComponent: Loading,
});

function AccountIntegrationsPage() {
  return <AccountIntegrationsView />;
}
