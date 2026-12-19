import type { Metadata } from "@core/routing/metadata";
import { Suspense } from "react";
import { ModuleErrorBoundary } from "@core/ui/module-error-boundary";
import { ModulesLoadingSkeleton } from "@core/ui/layout/modules-loading-skeleton";
import { VenueReportsView } from "@modules/venue/reports/src/presentation/views/VenueReportsView";

export const metadata: Metadata = {
  title: "Reports & Analytics | Venue",
  description: "Operational metrics, revenue performance, and executive reports for your venue.",
};

export default function VenueReportsPage() {
  return (
    <ModuleErrorBoundary moduleName="venue.reports">
      <Suspense fallback={<ModulesLoadingSkeleton />}>
        <VenueReportsView />
      </Suspense>
    </ModuleErrorBoundary>
  );
}
