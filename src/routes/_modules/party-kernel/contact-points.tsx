import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * ContactPoint Page
 *
 * Server component that imports and renders the ContactPoint list view.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactPointListView } from "@modules/party-kernel/contact-point/src/presentation/views/ContactPointListView";

export const Route = createFileRoute("/_modules/party-kernel/contact-points")({
  component: ContactPointsPage,
  head: () =>
    routeHead({
      title: "Contact Points",
      description: "Manage Contact Points",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ContactPointsPage() {
  return (
    <ModuleErrorBoundary moduleName="contactPoint.title">
      <ContactPointListView />
    </ModuleErrorBoundary>
  );
}
