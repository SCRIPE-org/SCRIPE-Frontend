import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
import { OAuthConsentView } from "@modules/identity/oauth-apps";

export const Route = createFileRoute("/_auth/authorize")({
  component: AuthorizePage,
  head: () =>
    routeHead({
      title: "Authorize Application | SCRIPE",
      description: "Approve application access to your SCRIPE account",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function AuthorizePage() {
  return (
    <main>
      <OAuthConsentView />
    </main>
  );
}
