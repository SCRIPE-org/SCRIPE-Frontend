import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-party-kernel)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
/**
 * Contacts Overview Page (/party-kernel)
 *
 * Server component that imports and renders the ContactsOverviewView workspace.
 */
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ContactsOverviewView } from "@modules/party-kernel/party/src/presentation/views/ContactsOverviewView";

export const Route = createFileRoute("/_modules/party-kernel/")({
  component: PartyKernelPage,
  head: () =>
    routeHead({
      title: "Contacts Overview",
      description: "Operational overview of people, organizations, and contact health",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function PartyKernelPage() {
  return (
    <ModuleErrorBoundary moduleName="party.overview.title">
      <ContactsOverviewView />
    </ModuleErrorBoundary>
  );
}
