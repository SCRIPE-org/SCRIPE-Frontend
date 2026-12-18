"use client";

import React from "react";
import { AuthenticatedShellFrame } from "@core/ui/layout/shared";
import { ShellSwitchHost } from "@core/ui/layout/shell-switch-host";

/** Props for {@link DashboardLayout}. */
export interface DashboardLayoutProps {
  /** Operational page content rendered inside the active runtime operational shell. */
  children: React.ReactNode;
}

/**
 * Operational workspace layout wrapping `ShellSwitchHost` (defaulting to protected
 * `NexusLayout`) inside the shared `AuthenticatedShellFrame` bootstrap/banner frame.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <AuthenticatedShellFrame>
      <ShellSwitchHost>{children}</ShellSwitchHost>
    </AuthenticatedShellFrame>
  );
}
