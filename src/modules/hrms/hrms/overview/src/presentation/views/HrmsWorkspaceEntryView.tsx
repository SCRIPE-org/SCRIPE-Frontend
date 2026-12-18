"use client";

import { LoadingRegion } from "@core/ui/loading-region";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import { HrmsOverviewView } from "./HrmsOverviewView";
import { useHrmsWorkspaceEntryViewModel } from "../viewmodels/useHrmsWorkspaceEntryViewModel";

/**
 * Workspace entry view for `/hrms`, rendering overview when authorized or routing to
 * the caller's first accessible HRMS leaf page.
 */
export function HrmsWorkspaceEntryView() {
  const { overviewAuthorized } = useHrmsWorkspaceEntryViewModel();

  if (overviewAuthorized) {
    return <HrmsOverviewView />;
  }

  return (
    <LoadingRegion loading={true}>
      <ShellBootstrapSkeleton />
    </LoadingRegion>
  );
}
