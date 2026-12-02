"use client";

import type { ReactNode } from "react";
import { Badge } from "@core/ui/badge";
import { cn } from "@core/common/utils";
import { CrmWorkspaceMenuButton } from "./CrmWorkspaceMenuButton";

/** Props for `CrmSectionHeader`. */
export interface CrmSectionHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  actions?: ReactNode;
  hideWorkspaceMenu?: boolean;
  className?: string;
}

/**
 * Standardized CRM page header displaying title, optional badge, subtitle, action controls,
 * and compact workspace preferences menu.
 */
export function CrmSectionHeader({
  title,
  subtitle,
  badge,
  actions,
  hideWorkspaceMenu = false,
  className,
}: CrmSectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between pb-0.5",
        className
      )}
    >
      <div className="space-y-0.5 min-w-0 lg:min-w-[180px] lg:flex-1">
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl font-bold tracking-tight text-nx-ink font-heading truncate">
            {title}
          </h1>
          {badge && (
            <Badge
              variant="outline"
              className="border-nx-line bg-nx-surface text-[11px] font-semibold text-nx-ink-2 shrink-0"
            >
              {badge}
            </Badge>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-nx-ink-2 max-w-2xl leading-snug truncate">
            {subtitle}
          </p>
        )}
      </div>
      {(actions || !hideWorkspaceMenu) && (
        <div className="flex flex-wrap items-center gap-2 max-w-full min-w-0 shrink-0">
          {!hideWorkspaceMenu && <CrmWorkspaceMenuButton />}
          {actions}
        </div>
      )}
    </div>
  );
}
