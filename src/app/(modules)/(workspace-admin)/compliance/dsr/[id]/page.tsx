import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const DsrDetailView = dynamic(() =>
  import("@modules/compliance/dsr").then((m) => ({ default: m.DsrDetailView })),
);

export const metadata: Metadata = {
  title: "DSR Details",
  description: "View and process Data Subject Request details",
};

interface DsrDetailPageProps {
  params: { id: string };
}

export default function DsrDetailPage({ params }: DsrDetailPageProps) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="compliance.dsrDetailTitle">
      <DsrDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
