import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const MenusView = dynamic(() =>
  import("@modules/customization/menus").then((m) => ({ default: m.MenusView })),
);

export const metadata: Metadata = {
  title: "Menu Management",
  description: "Manage sidebar navigation menus and menu items",
};

export default function MenusPage() {
  return (
    <ModuleErrorBoundary moduleName="menus.title">
      <MenusView />
    </ModuleErrorBoundary>
  );
}
