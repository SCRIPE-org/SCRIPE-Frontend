import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { EmailComposerView } from "@modules/communication/message-composer";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/communication/message-composer")({
  component: EmailComposerPage,
  head: () =>
    routeHead({
      title: "Email Composer",
      description: "Compose and send emails to administrators and users",
    }),
  pendingComponent: Loading,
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
