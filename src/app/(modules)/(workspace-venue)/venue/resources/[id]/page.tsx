import type { Metadata } from "@core/routing/metadata";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ResourceDetailView } from "@modules/venue/resources/src/presentation/views/ResourceDetailView";

export const metadata: Metadata = {
  title: "Court Details | SCRIPE Venue",
  description: "Operational space detail, working hours, booking slot, and pricing.",
};

export default function ResourceDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="resources.detail.title">
      <ResourceDetailView resourceId={id} />
    </ModuleErrorBoundary>
  );
}
