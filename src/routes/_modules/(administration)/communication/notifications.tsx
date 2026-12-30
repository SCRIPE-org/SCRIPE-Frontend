import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { NotificationSenderView } from "@modules/communication/send";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/communication/notifications")({
  component: NotificationSenderPage,
  head: () =>
    routeHead({
      title: "Notification Sender",
      description: "Send push notifications to users, roles, or tenants",
    }),
  pendingComponent: ComposerFormPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function NotificationSenderPage() {
  return (
    <ModuleErrorBoundary moduleName="messaging.notifications.title">
      <NotificationSenderView />
    </ModuleErrorBoundary>
  );
}
