"use client";

import { createContext, useContext } from "react";
import type { SetActiveWorkspaceOptions } from "@core/providers/hooks/useWorkspaceActions";

/** Contract exposed by operational shells to trigger workspace transitions. */
export interface WorkspaceTransitionContextType {
  switchWorkspace: (key: string, options?: SetActiveWorkspaceOptions) => void;
  goBackWorkspace: () => void;
}

/** Shared context bridging workspace switchers and active shell transition orchestration. */
export const WorkspaceTransitionContext = createContext<WorkspaceTransitionContextType>({
  switchWorkspace: () => {},
  goBackWorkspace: () => {},
});

/** Reads workspace transition actions from the active shell layout. */
export function useWorkspaceTransitionContext(): WorkspaceTransitionContextType {
  return useContext(WorkspaceTransitionContext);
}
