import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/governance/loading";
import { AccountGovernanceView } from "@modules/profile/core/src/presentation/views/AccountGovernanceView";

export const Route = createFileRoute("/_account/account/governance")({
  component: AccountGovernancePage,
  pendingComponent: Loading,
});

function AccountGovernancePage() {
  return <AccountGovernanceView />;
}
