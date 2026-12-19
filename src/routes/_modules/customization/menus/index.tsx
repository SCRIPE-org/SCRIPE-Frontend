import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-admin/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { MenusView } from "@modules/customization/menus";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/menus/")({
  component: MenusPage,
  head: () =>
    routeHead({
      title: "Menu Management",
      description: "Manage sidebar navigation menus and menu items",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MenusPage() {
  return (
    <ModuleErrorBoundary moduleName="menus.title">
      <MenusView />
    </ModuleErrorBoundary>
  );
}
