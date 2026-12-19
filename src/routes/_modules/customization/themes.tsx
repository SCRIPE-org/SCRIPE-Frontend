import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ThemeManagementView } from "@modules/customization/branding";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/themes")({
  component: ThemeManagementPage,
  head: () =>
    routeHead({
      title: "Theme Management",
      description: "Manage, create, and organize login page themes for the marketplace",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ThemeManagementPage() {
  return (
    <ModuleErrorBoundary moduleName="studio.themeManagement.title">
      <ThemeManagementView />
    </ModuleErrorBoundary>
  );
}
