import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/security/loading";
import { AccountSecurityView } from "@modules/profile/core/src/presentation/views/AccountSecurityView";

export const Route = createFileRoute("/_account/account/security")({
  component: AccountSecurityPage,
  pendingComponent: Loading,
});

function AccountSecurityPage() {
  return <AccountSecurityView />;
}
