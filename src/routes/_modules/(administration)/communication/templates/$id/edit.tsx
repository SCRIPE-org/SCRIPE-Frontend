import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TemplateFormView } from "@modules/communication/templates";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/communication/templates/$id/edit")(
  {
    component: EditTemplatePage,
    head: () =>
      routeHead({
        title: "Edit Template",
        description: "Edit message template details",
      }),
    pendingComponent: ComposerFormPending,
    errorComponent: PageError,
    notFoundComponent: NotFound,
  },
);

function EditTemplatePage() {
  const { id } = Route.useParams();

  return (
    <ModuleErrorBoundary moduleName="messaging.templates.editTitle">
      <TemplateFormView templateId={id} />
    </ModuleErrorBoundary>
  );
}
