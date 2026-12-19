import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { SetupAccountView } from "@modules/auth/account-setup";

export const Route = createFileRoute("/_auth/setup-account")({
  component: SetupAccountPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SetupAccountPage() {
  return <SetupAccountView />;
}
