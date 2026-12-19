import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-billing)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { SignupContentView } from "@modules/entitlements/signup-content";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/entitlements/signup-content")({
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
