import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/shell/route-head";
import Loading from "@/shell/modules/workspace-administration/media/Loading";
import PageError from "@/shell/modules/Error";
import NotFound from "@/shell/modules/NotFound";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MediaLibraryView } from "@modules/media/library/src/presentation/views/MediaLibraryView";

export const Route = createFileRoute("/_modules/(administration)/media")({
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
