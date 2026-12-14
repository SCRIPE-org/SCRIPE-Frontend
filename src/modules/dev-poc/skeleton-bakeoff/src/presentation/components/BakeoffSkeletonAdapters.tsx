"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import styles from "../styles/skeleton-bakeoff.module.css";
import type { BakeoffContenderId, BakeoffLifecycleState } from "../types/bakeoff-types";

/**
 * Returns preview-scoped theme and contender CSS module classes so Radix portals
 * (SelectContent / SheetContent) follow PoC Light/Dark overrides without global provider mutations.
 */
export function getPreviewPortalThemeClassName(
  themeOverride?: "light" | "dark" | null,
  contender?: BakeoffContenderId,
): string {
  return cn(
    styles.harnessRoot,
    contender === "b" && styles.candBScope,
    themeOverride === "light" && styles.pocThemeLight,
    themeOverride === "dark" && cn("dark", styles.pocThemeDark),
  );
}

const SHAPE_CLASSES = {
  block: "rounded-nx-md",
  text: "h-4 rounded-nx-sm",
  title: "h-6 w-1/3 rounded-nx-sm",
  circle: "aspect-square rounded-full",
  control: "h-10 rounded-nx-control",
  chip: "h-5 w-16 rounded-full",
} as const;

/** Supported semantic skeleton silhouettes. */
export type BakeoffSkeletonShape = keyof typeof SHAPE_CLASSES;

/** Props for the unified LoadingRegion accessibility wrapper. */
export interface LoadingRegionProps {
  loading: boolean;
  label: string;
  children: React.ReactNode;
  className?: string;
  testId?: string;
}

/**
 * Single ARIA owner boundary keeping a persistent `<output>` status live region child
 * while toggling `aria-busy={loading || undefined}` on the outer wrapper (`F-A11Y-006`).
 */
export function LoadingRegion({ loading, label, children, className, testId }: LoadingRegionProps) {
  return (
    <div data-testid={testId} aria-busy={loading || undefined} className={className}>
      <output className="sr-only">{loading ? label : ""}</output>
      {children}
    </div>
  );
}

/** Props for the contender-switching BakeoffSkeleton primitive. */
export interface BakeoffSkeletonProps {
  contender: BakeoffContenderId;
  loading?: boolean;
  shape?: BakeoffSkeletonShape;
  lines?: number;
  direction?: "ltr" | "rtl";
  reducedMotion?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Renders the loading skeleton using Candidate A (`@radix-ui/react-slot` + Nexus CSS),
 * Candidate B (`@radix-ui/themes` pattern), or Candidate C (`react-loading-skeleton` pattern).
 */
export function BakeoffSkeleton({
  contender,
  loading = true,
  shape = "block",
  lines = 1,
  direction = "ltr",
  reducedMotion = false,
  className,
  children,
}: BakeoffSkeletonProps) {
  if (!loading) {
    return <>{children}</>;
  }

  const hasSingleElementChild = React.isValidElement(children) && children.type !== React.Fragment;

  if (contender === "a") {
    if (hasSingleElementChild) {
      return (
        <Slot
          aria-hidden="true"
          tabIndex={-1}
          inert={true}
          data-poc-skeleton="a-slot"
          className={cn(
            styles.candASkeleton,
            styles.candASkeletonAnimated,
            styles.candASlotHidden,
            "rounded-nx-sm text-transparent",
            className,
          )}
        >
          {children}
        </Slot>
      );
    }

    if (shape === "text" && lines > 1) {
      return (
        <div
          aria-hidden="true"
          data-poc-skeleton="a-lines"
          className={cn("flex w-full flex-col gap-2", className)}
        >
          {Array.from({ length: lines }, (_, index) => (
            <div
              key={index}
              className={cn(
                styles.candASkeleton,
                styles.candASkeletonAnimated,
                SHAPE_CLASSES.text,
                index === lines - 1 ? "w-3/5" : "w-full",
              )}
            />
          ))}
        </div>
      );
    }

    return (
      <div
        aria-hidden="true"
        data-poc-skeleton="a-box"
        className={cn(
          styles.candASkeleton,
          styles.candASkeletonAnimated,
          SHAPE_CLASSES[shape],
          className,
        )}
      />
    );
  }

  if (contender === "b") {
    if (hasSingleElementChild) {
      return (
        <Slot
          aria-hidden="true"
          tabIndex={-1}
          inert={true}
          data-poc-skeleton="b-slot"
          className={cn(styles.candBSkeleton, className)}
        >
          {children}
        </Slot>
      );
    }

    if (shape === "text" && lines > 1) {
      return (
        <div
          aria-hidden="true"
          data-poc-skeleton="b-lines"
          className={cn("flex w-full flex-col gap-2", className)}
        >
          {Array.from({ length: lines }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              data-inline-skeleton="true"
              className={cn(
                styles.candBSkeleton,
                styles.candBSkeletonInline,
                SHAPE_CLASSES.text,
                index === lines - 1 ? "w-3/5" : "w-full",
              )}
            />
          ))}
        </div>
      );
    }

    return (
      <span
        aria-hidden="true"
        data-poc-skeleton="b-box"
        data-inline-skeleton="true"
        className={cn(
          styles.candBSkeleton,
          styles.candBSkeletonInline,
          "block",
          SHAPE_CLASSES[shape],
          className,
        )}
      />
    );
  }

  // Candidate C: react-loading-skeleton@3.5.0 faithful pattern (aria-live per span + <br> line stacks)
  const countCeil = Math.max(1, shape === "text" ? lines : 1);
  const hasFullHeight = countCeil === 1 && /\bh-full\b/.test(className ?? "");
  return (
    <span
      data-poc-skeleton="c-root"
      aria-live="polite"
      aria-busy={reducedMotion ? false : true}
      className={cn(
        "inline-block w-full",
        shape === "circle" && "w-auto",
        hasFullHeight && "block h-full",
      )}
    >
      {Array.from({ length: countCeil }, (_, index) => {
        const isLast = countCeil > 1 && index === countCeil - 1;
        return (
          <React.Fragment key={index}>
            <span
              data-rtl={direction === "rtl" ? "true" : "false"}
              className={cn(
                styles.candCSkeleton,
                SHAPE_CLASSES[shape],
                isLast ? "w-3/5" : undefined,
                className,
              )}
            >
              {"\u200C"}
            </span>
            {countCeil > 1 && <br />}
          </React.Fragment>
        );
      })}
    </span>
  );
}

/** Props for surface state wrapper handling loading, refresh, empty, and error states. */
export interface BakeoffStateFrameProps {
  state: BakeoffLifecycleState;
  emptyTitle: string;
  errorTitle: string;
  retryLabel: string;
  refreshingLabel: string;
  onRetry: () => void;
  children: React.ReactNode;
}

/**
 * Shared UX-DEC-02 lifecycle frame separating `confirmed_empty` and `error` from `initial_loading`
 * while preserving live content during `background_refresh`.
 */
export function BakeoffStateFrame({
  state,
  emptyTitle,
  errorTitle,
  retryLabel,
  refreshingLabel,
  onRetry,
  children,
}: BakeoffStateFrameProps) {
  if (state === "error") {
    return (
      <div className="py-6" data-retry-label={retryLabel}>
        <div
          role="alert"
          className="flex flex-col items-center justify-center px-6 py-6 text-center"
        >
          <div
            className="grid h-9 w-9 place-items-center rounded-nx-md border border-destructive/30 bg-destructive/10 text-destructive"
            aria-hidden="true"
          >
            <AlertCircle className="h-4 w-4" />
          </div>
          <p className="mt-2.5 max-w-[46ch] text-pretty text-sm font-medium leading-snug text-nx-ink">
            {errorTitle}
          </p>
          <Button onClick={onRetry} variant="outline" size="sm" className="mt-3">
            <RefreshCw className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />
            {retryLabel}
          </Button>
        </div>
      </div>
    );
  }

  if (state === "confirmed_empty") {
    return (
      <div className="py-6">
        <EmptyState size="sm" bare icon={Inbox} title={emptyTitle} />
      </div>
    );
  }

  return (
    <div className="relative">
      {state === "background_refresh" && (
        <output data-testid="background-refresh-hairline" className="mb-2 block space-y-1">
          <span className={cn("block", styles.refreshHairline)} aria-hidden="true" />
          <span className="block text-xs text-nx-ink-3">{refreshingLabel}</span>
        </output>
      )}
      {children}
    </div>
  );
}
