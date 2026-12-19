import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/security/Loading";
import { AccountSecurityView } from "@modules/profile/core/src/presentation/views/AccountSecurityView";

export const Route = createFileRoute("/_account/account/security")({
  component: AccountSecurityPage,
  pendingComponent: Loading,
});

function AccountSecurityPage() {
  return <AccountSecurityView />;
}
