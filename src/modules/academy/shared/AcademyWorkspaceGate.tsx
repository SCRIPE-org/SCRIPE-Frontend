"use client";

import React from "react";
import {
  FeatureUnavailableGate,
  TenantContextRequiredGate,
} from "@core/components/tenant-context";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useAppStore } from "@core/store/useAppStore";

export interface AcademyWorkspaceGateProps {
  routePattern?: string;
  children: React.ReactNode;
}

/**
 * Wraps Academy routes and standalone views with fail-closed tenant context
 * and `Academy.Enabled` capability checks.
 *
 * - Renders `<TenantContextRequiredGate />` when authenticated outside an active tenant.
 * - Renders `<FeatureUnavailableGate featureKey="Academy.Enabled" />` when navigation
 *   explicitly marks the route `feature_disabled` for `Academy.Enabled`.
 */
export function AcademyWorkspaceGate({
  routePattern = "/academy",
  children,
}: AcademyWorkspaceGateProps) {
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const currentTenantId = useCurrentTenantId();
  const { activeTenantId } = useAdminContext();
  const descriptor = useNavigationStore((s) => s.routeDescriptors?.get(routePattern));

  const resolvedTenantId = currentTenantId ?? activeTenantId;

  if (isAuthenticated && !resolvedTenantId) {
    return <TenantContextRequiredGate routePattern={routePattern} />;
  }

  if (descriptor?.accessState === "feature_disabled") {
    return <FeatureUnavailableGate featureKey="Academy.Enabled" />;
  }

  return <>{children}</>;
}
