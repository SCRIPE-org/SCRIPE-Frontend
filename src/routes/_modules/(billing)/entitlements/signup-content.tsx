import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-billing/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { SignupContentView } from "@modules/entitlements/signup-content";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(billing)/entitlements/signup-content")({
  component: SignupContentPage,
  head: () =>
    routeHead({
      title: "Signup Content",
      description: "Manage the signup welcome screen content, trust marks, and customer logos",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SignupContentPage() {
  return (
    <ModuleErrorBoundary moduleName="signupContent.title">
      <SignupContentView />
    </ModuleErrorBoundary>
  );
}
