import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const NotificationSenderView = dynamic(() =>
  import("@modules/communication/send").then((m) => ({
    default: m.NotificationSenderView,
  })),
);

export const metadata: Metadata = {
  title: "Notification Sender",
  description: "Send push notifications to admins, roles, or tenants",
};

export default function NotificationSenderPage() {
  return (
    <ModuleErrorBoundary moduleName="messaging.notifications.title">
      <NotificationSenderView />
    </ModuleErrorBoundary>
  );
}
