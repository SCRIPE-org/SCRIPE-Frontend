import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const EditionDetailView = dynamic(() =>
  import("@modules/entitlements/editions").then((m) => ({ default: m.EditionDetailView })),
);

export const metadata: Metadata = {
  title: "Edition Features",
  description: "Manage features and limits for this subscription edition",
};

interface Props {
  params: {
    id: string;
  };
}

export default function EditionDetailPage({ params }: Props) {
  const { id } = params;

  return (
    <ModuleErrorBoundary moduleName="entitlements.editions.manageFeatures">
      <EditionDetailView editionId={id} />
    </ModuleErrorBoundary>
  );
}
