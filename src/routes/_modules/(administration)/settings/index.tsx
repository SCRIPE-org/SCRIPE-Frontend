import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { SettingsView } from "@core/settings/presentation/views/SettingsView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/(administration)/settings/")({
  component: SettingsPage,
  head: () =>
    routeHead({
      title: "Settings",
      description: "Manage your account and platform settings",
    }),
  pendingComponent: SettingsPending,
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
