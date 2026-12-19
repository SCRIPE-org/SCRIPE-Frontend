import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/integrations/Loading";
import { AccountIntegrationsView } from "@modules/profile/core/src/presentation/views/AccountIntegrationsView";

export const Route = createFileRoute("/_account/account/integrations/")({
  component: AccountIntegrationsPage,
  pendingComponent: Loading,
});

function AccountIntegrationsPage() {
  return <AccountIntegrationsView />;
}
