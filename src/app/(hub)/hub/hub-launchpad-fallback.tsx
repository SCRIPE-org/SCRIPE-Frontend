"use client";

import React from "react";
import { HubLoadingSkeleton } from "@/modules/shared/home/presentation/components/hub/HubLoadingSkeleton";

/**
 * Suspense loading fallback for the standalone `/hub` Launchpad layout.
 * Mirrors the V05.1 Adaptive Hub topbar, hero, favorites bar, and responsive card grid.
 */
export function HubLaunchpadFallback() {
  return <HubLoadingSkeleton />;
}
