import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { NotificationSenderView } from "@modules/communication/send";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/communication/notifications")({
  component: NotificationSenderPage,
  head: () =>
    routeHead({
      title: "Notification Sender",
      description: "Send push notifications to admins, roles, or tenants",
    }),
  pendingComponent: Loading,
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
