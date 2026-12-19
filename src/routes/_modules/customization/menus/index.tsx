import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
