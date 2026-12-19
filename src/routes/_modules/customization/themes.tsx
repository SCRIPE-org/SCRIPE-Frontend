import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
