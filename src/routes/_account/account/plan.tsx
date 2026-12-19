import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/plan/loading";
import { AccountPlanView } from "@modules/profile/core/src/presentation/views/AccountPlanView";

export const Route = createFileRoute("/_account/account/plan")({
  component: AccountPlanPage,
  pendingComponent: Loading,
});

function AccountPlanPage() {
  return <AccountPlanView />;
}
