import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(account)/account/dossier/loading";
import { AccountDossierView } from "@modules/profile/core/src/presentation/views/AccountDossierView";

export const Route = createFileRoute("/_account/account/dossier")({
  component: AccountDossierPage,
  pendingComponent: Loading,
});

function AccountDossierPage() {
  return <AccountDossierView />;
}
