import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { MediaLibraryView } from "@modules/media/library/src/presentation/views/MediaLibraryView";

export const metadata: Metadata = {
  title: "Media Library",
  description: "Browse and manage media assets and folders",
};

export default function MediaPage() {
  return (
    <ModuleErrorBoundary moduleName="media.title">
      <MediaLibraryView />
    </ModuleErrorBoundary>
  );
}
