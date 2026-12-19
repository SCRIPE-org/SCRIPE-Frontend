import type { Metadata } from "@core/routing/metadata";
import dynamic from "@core/routing/dynamic";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";

const ReportDetailView = dynamic(() =>
  import("@modules/compliance/reports").then((m) => ({ default: m.ReportDetailView })),
);

export const metadata: Metadata = {
  title: "Report Details",
  description: "View compliance report details",
};

interface ReportDetailPageProps {
  params: { id: string };
}

export default function ReportDetailPage({ params }: ReportDetailPageProps) {
  const { id } = params;
  return (
    <ModuleErrorBoundary moduleName="compliance.reportDetail">
      <ReportDetailView id={id} />
    </ModuleErrorBoundary>
  );
}
