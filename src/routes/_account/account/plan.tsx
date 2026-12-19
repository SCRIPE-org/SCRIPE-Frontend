import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/plan/Loading";
import { AccountPlanView } from "@modules/profile/core/src/presentation/views/AccountPlanView";

export const Route = createFileRoute("/_account/account/plan")({
  component: AccountPlanPage,
  pendingComponent: Loading,
});

function AccountPlanPage() {
  return <AccountPlanView />;
}
