import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-admin)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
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
  pendingComponent: Loading,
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
