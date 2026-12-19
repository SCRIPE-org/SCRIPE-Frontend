import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-party-kernel/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
/**
 * ContactPoint Page
 *
 * TanStack route that imports and renders the ContactPoint list view.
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
