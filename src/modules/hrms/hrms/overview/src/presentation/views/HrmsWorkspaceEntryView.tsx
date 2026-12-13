"use client";

import { LoadingSpinner } from "@core/ui/loading-spinner";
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
    <div className="flex min-h-[240px] items-center justify-center bg-nx-ground">
      <LoadingSpinner />
    </div>
  );
}
