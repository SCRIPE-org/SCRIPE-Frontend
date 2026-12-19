import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { SettingsView } from "@core/settings/presentation/views/SettingsView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/settings/")({
  component: SettingsPage,
  head: () =>
    routeHead({
      title: "Settings",
      description: "Manage your account and platform settings",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function SettingsPage() {
  return (
    <ModuleErrorBoundary moduleName="settings.pageTitle">
      <SettingsView />
    </ModuleErrorBoundary>
  );
}
