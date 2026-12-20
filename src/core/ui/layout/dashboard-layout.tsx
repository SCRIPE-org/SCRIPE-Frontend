"use client";

import React from "react";
import { ScripeMainLayout } from "@core/ui/layout/scripe-main-layout";
import { AuthenticatedShellFrame } from "@core/ui/layout/shared";

/** Props for {@link DashboardLayout}. */
export interface DashboardLayoutProps {
  /** Operational page content rendered inside the active runtime operational shell. */
  children: React.ReactNode;
}

/**
 * Operational workspace layout wrapping {@link ScripeMainLayout} inside the shared
 * {@link AuthenticatedShellFrame} bootstrap and banner frame.
 */
export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <AuthenticatedShellFrame>
      <ScripeMainLayout>{children}</ScripeMainLayout>
    </AuthenticatedShellFrame>
  );
}
