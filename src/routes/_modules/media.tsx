import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(modules)/(workspace-media)/loading";
import PageError from "@/app/(modules)/error";
import NotFound from "@/app/(modules)/not-found";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MediaLibraryView } from "@modules/media/library/src/presentation/views/MediaLibraryView";

export const Route = createFileRoute("/_modules/media")({
  component: MediaPage,
  head: () =>
    routeHead({
      title: "Media Library",
      description: "Browse and manage media assets and folders",
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
  notFoundComponent: NotFound,
});

function MediaPage() {
  return (
    <ModuleErrorBoundary moduleName="media.title">
      <MediaLibraryView />
    </ModuleErrorBoundary>
  );
}
