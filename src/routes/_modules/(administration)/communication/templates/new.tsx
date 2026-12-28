import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { TemplateFormView } from "@modules/communication/templates";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/communication/templates/new")({
  component: NewTemplatePage,
  head: () =>
    routeHead({
      title: "Create Template",
      description: "Create a new message template",
    }),
  pendingComponent: ComposerFormPending,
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
