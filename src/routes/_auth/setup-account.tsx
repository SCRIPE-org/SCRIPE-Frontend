import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { SetupAccountView } from "@modules/auth/account-setup";

export const Route = createFileRoute("/_auth/setup-account")({
  component: SetupAccountPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function SetupAccountPage() {
  return <SetupAccountView />;
}
