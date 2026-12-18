"use client";

import { createContext, useContext } from "react";
import type { SetActiveWorkspaceOptions } from "@core/providers/hooks/useWorkspaceActions";

/** Contract exposed by operational shells to trigger workspace transitions. */
export interface WorkspaceTransitionContextType {
  switchWorkspace: (key: string, options?: SetActiveWorkspaceOptions) => void;
  goBackWorkspace: () => void;
  /** True when a persistent parent host (`ShellSwitchHost`) already renders the transition overlay. */
  isHostManaged?: boolean;
}

/** Shared context bridging workspace switchers and active shell transition orchestration. */
export const WorkspaceTransitionContext = createContext<WorkspaceTransitionContextType>({
  switchWorkspace: () => {},
  goBackWorkspace: () => {},
  isHostManaged: false,
});

/** Reads workspace transition actions from the active shell layout. */
export function useWorkspaceTransitionContext(): WorkspaceTransitionContextType {
  return useContext(WorkspaceTransitionContext);
}
