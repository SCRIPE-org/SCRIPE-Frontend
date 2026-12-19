import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { TemplateFormView } from "@modules/communication/templates";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/communication/templates/$id/edit")({
  component: EditTemplatePage,
  head: () =>
    routeHead({
      title: "Edit Template",
      description: "Edit message template details",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EditTemplatePage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="messaging.templates.editTitle">
      <TemplateFormView templateId={id} />
    </ModuleErrorBoundary>
  );
}
