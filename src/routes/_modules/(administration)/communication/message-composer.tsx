import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { EmailComposerView } from "@modules/communication/message-composer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/communication/message-composer")({
  component: EmailComposerPage,
  head: () =>
    routeHead({
      title: "Email Composer",
      description: "Compose and send emails to users and customer accounts",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function EmailComposerPage() {
  return (
    <ModuleErrorBoundary moduleName="messaging.email.title">
      <EmailComposerView />
    </ModuleErrorBoundary>
  );
}
