import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import SettingsPending from "@/shell/modules/pending/SettingsPending";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ThemeGalleryView } from "@modules/customization/branding";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

export const Route = createFileRoute("/_modules/customization/gallery")({
  component: ThemeGalleryPage,
  head: () =>
    routeHead({
      title: "Theme Gallery",
      description:
        "Browse, preview, and apply stunning login page themes from the SCRIPE theme marketplace",
    }),
  pendingComponent: SettingsPending,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function ThemeGalleryPage() {
  return (
    <ModuleErrorBoundary moduleName="studio.marketplace.title">
      <ThemeGalleryView />
    </ModuleErrorBoundary>
  );
}
