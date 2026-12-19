import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TemplateFormView } from "@modules/communication/templates";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/communication/templates/new")({
  component: NewTemplatePage,
  head: () =>
    routeHead({
      title: "Create Template",
      description: "Create a new message template",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function NewTemplatePage() {
  return (
    <ModuleErrorBoundary moduleName="messaging.templates.createTitle">
      <TemplateFormView />
    </ModuleErrorBoundary>
  );
}
