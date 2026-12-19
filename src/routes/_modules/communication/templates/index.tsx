import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { MessageTemplatesView } from "@modules/communication/templates";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/communication/templates/")({
  component: MessageTemplatesPage,
  head: () =>
    routeHead({
      title: "Message Templates",
      description: "Manage email, SMS, and push notification templates",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MessageTemplatesPage() {
  return (
    <ModuleErrorBoundary moduleName="messaging.templates.title">
      <MessageTemplatesView />
    </ModuleErrorBoundary>
  );
}
