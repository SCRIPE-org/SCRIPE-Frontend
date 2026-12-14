"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Indicates whether the current React tree is mounted inside a sandboxed/isolated
 * preview route (`/dashboard-preview` or `/studio-preview`).
 * Hooks and switchers check this to guarantee zero API requests, auth refreshes,
 * cookie writes, or Web Storage mutations occur during preview rendering.
 */
const IsolatedPreviewContext = createContext(false);

export function IsolatedPreviewProvider({ children }: { children: ReactNode }) {
  return <IsolatedPreviewContext.Provider value={true}>{children}</IsolatedPreviewContext.Provider>;
}

export function useIsIsolatedPreview(): boolean {
  return useContext(IsolatedPreviewContext);
}
