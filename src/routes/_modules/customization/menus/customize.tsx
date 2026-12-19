import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { MenuCustomizeView } from "@modules/customization/menus/src/presentation/views/MenuCustomizeView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/menus/customize")({
  component: MenuCustomizePage,
  head: () =>
    routeHead({
      title: "Customize Menus",
      description: "Drag-and-drop menu customization with role-based visibility",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MenuCustomizePage() {
  return (
    <ModuleErrorBoundary moduleName="menus.customizePage">
      <MenuCustomizeView />
    </ModuleErrorBoundary>
  );
}
