import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import ComposerFormPending from "@/shell/modules/pending/ComposerFormPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { MenuCustomizeView } from "@modules/customization/menus/src/presentation/views/MenuCustomizeView";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/menus/customize")({
  component: MenuCustomizePage,
  head: () =>
    routeHead({
      title: "Customize Menus",
      description: "Drag-and-drop menu customization with role-based visibility",
    }),
  pendingComponent: ComposerFormPending,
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
