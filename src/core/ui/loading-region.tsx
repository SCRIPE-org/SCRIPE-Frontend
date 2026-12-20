"use client";

import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import type { ResolvedQueryUiState, SemanticQueryUiState } from "@core/query/queryUiStateTypes";
import { EmptyState } from "@core/ui/empty-state";
import { ErrorMessage } from "@core/ui/error-message";
import styles from "./loading-region.module.css";

/** Props for the single-ARIA-owner {@link LoadingRegion} container. */
export interface LoadingRegionProps {
  /** Whether initial or blocking loading is active. */
  loading: boolean;
  /** Accessible status announcement emitted when `loading` is true. Defaults to localized `"Loading..."`. */
  label?: string;
  /** Optional non-blocking background refresh flag (announces subtle refresh status while keeping `children` mounted). */
  refreshing?: boolean;
  /** Accessible status announcement emitted when `refreshing` is true. */
  refreshingLabel?: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  testId?: string;
}

/**
 * Single ARIA owner boundary keeping a persistent `<output>` live status node child
 * while toggling `aria-busy={loading || refreshing || undefined}` on the outer wrapper (`F-A11Y-006`).
 */
export function LoadingRegion({
  loading,
  label,
  refreshing = false,
  refreshingLabel,
  children,
  className,
  style,
  testId,
}: LoadingRegionProps) {
  const { t } = useI18n();
  const resolvedLoadingLabel = label ?? t("common.loading", { defaultValue: "Loading..." });
  const resolvedRefreshingLabel = refreshingLabel ?? t("common.refreshing");

  const announcement = loading ? resolvedLoadingLabel : refreshing ? resolvedRefreshingLabel : "";

  return (
    <div
      data-testid={testId}
      aria-busy={loading || refreshing || undefined}
      className={className}
      style={style}
    >
      <output className="sr-only">{announcement}</output>
      {children}
    </div>
  );
}

/** Supported input states for {@link QueryUiStateFrame} (hyphenated UX-DEC-02 + underscore aliases). */
export type QueryUiFrameStateInput =
  | SemanticQueryUiState
  | "waiting_context"
  | "idle"
  | "initial_loading"
  | "scope_switching"
  | "background_refresh"
  | "confirmed_empty"
  | "offline_cache";

/** Props for the canonical {@link QueryUiStateFrame} async state shell. */
export interface QueryUiStateFrameProps {
  /** Either a semantic state string or the full object returned by `useQueryUiState`. */
  state: QueryUiFrameStateInput | Pick<ResolvedQueryUiState<unknown, unknown>, "state" | "error">;
  /** Structural shape-matched skeleton rendered during initial load / context wait / scope switch. */
  skeleton: React.ReactNode;
  /** Optional custom empty state node overriding default `<EmptyState />` on confirmed empty results. */
  empty?: React.ReactNode;
  /** Optional headline for default `<EmptyState />` when confirmed empty. */
  emptyTitle?: string;
  /** Optional description for default `<EmptyState />` when confirmed empty. */
  emptyDescription?: string;
  /** Optional CTA rendered inside default `<EmptyState />` when confirmed empty. */
  emptyAction?: React.ReactNode;
  /** Explicit error message or Error object (overrides `state.error` when object form is passed). */
  error?: unknown;
  /** Fallback error message when no explicit error string is available. */
  errorTitle?: string;
  /** Retry callback wired to `<ErrorMessage onRetry={...} />`. */
  onRetry?: () => void;
  /** Optional custom node rendered when `state` resolves to `"denied"`. */
  denied?: React.ReactNode;
  loadingLabel?: string;
  refreshingLabel?: string;
  className?: string;
  testId?: string;
  children: React.ReactNode;
}

function normalizeFrameState(input: QueryUiFrameStateInput): SemanticQueryUiState {
  switch (input) {
    case "waiting_context":
      return "waiting-context";
    case "idle":
      return "idle-disabled";
    case "initial_loading":
      return "initial-loading";
    case "scope_switching":
      return "scope-switch";
    case "background_refresh":
      return "background-refresh";
    case "confirmed_empty":
      return "confirmed-empty";
    case "offline_cache":
      return "offline-cache";
    default:
      return input;
  }
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (typeof err === "string" && err.trim().length > 0) return err;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string" && msg.trim().length > 0) return msg;
  }
  return fallback;
}

/**
 * Shared UX-DEC-02 lifecycle frame rendering:
 * - Shape-matched `skeleton` inside a single `<LoadingRegion>` on `initial-loading`,
 *   `waiting-context`, and `scope-switch`
 * - Non-blocking top 2px hairline indicator + live `children` preserved on `background-refresh`
 * - `<EmptyState />` ONLY on `confirmed-empty` (never prematurely during initial loading)
 * - `<ErrorMessage />` on `error`
 */
export function QueryUiStateFrame({
  state,
  skeleton,
  empty,
  emptyTitle,
  emptyDescription,
  emptyAction,
  error,
  errorTitle,
  onRetry,
  denied,
  loadingLabel,
  refreshingLabel,
  className,
  testId,
  children,
}: QueryUiStateFrameProps) {
  const { t } = useI18n();
  const rawState = typeof state === "string" ? state : state.state;
  const resolvedState = normalizeFrameState(rawState);
  const resolvedError = error ?? (typeof state === "object" && state !== null ? state.error : null);

  const isBlockingLoad =
    resolvedState === "initial-loading" ||
    resolvedState === "waiting-context" ||
    resolvedState === "scope-switch";
  const isRefreshing = resolvedState === "background-refresh";

  if (resolvedState === "error") {
    const message = extractErrorMessage(
      resolvedError,
      errorTitle ?? t("common.error", { defaultValue: "An error occurred" }),
    );
    return (
      <LoadingRegion loading={false} className={className} testId={testId}>
        <ErrorMessage size="sm" message={message} onRetry={onRetry} />
      </LoadingRegion>
    );
  }

  if (resolvedState === "denied") {
    return (
      <LoadingRegion loading={false} className={className} testId={testId}>
        {denied ?? (
          <EmptyState
            size="sm"
            bare
            variant="error"
            title={t("notAuthorized.title", { defaultValue: "Access Denied" })}
            description={t("notAuthorized.accessDeniedMessage", {
              defaultValue: "You don't have the required permissions to view this page.",
            })}
          />
        )}
      </LoadingRegion>
    );
  }

  if (resolvedState === "confirmed-empty") {
    return (
      <LoadingRegion loading={false} className={className} testId={testId}>
        {empty ?? (
          <EmptyState
            size="sm"
            bare
            icon={Inbox}
            title={emptyTitle ?? t("common.noData", { defaultValue: "No data available" })}
            description={emptyDescription}
            action={emptyAction}
          />
        )}
      </LoadingRegion>
    );
  }

  if (resolvedState === "idle-disabled") {
    return (
      <LoadingRegion loading={false} className={className} testId={testId}>
        {null}
      </LoadingRegion>
    );
  }

  if (isBlockingLoad) {
    return (
      <LoadingRegion loading={true} label={loadingLabel} className={className} testId={testId}>
        {skeleton}
      </LoadingRegion>
    );
  }

  return (
    <LoadingRegion
      loading={false}
      refreshing={isRefreshing}
      refreshingLabel={refreshingLabel}
      className={cn("relative", className)}
      testId={testId}
    >
      {isRefreshing && (
        <div
          aria-hidden="true"
          data-testid="background-refresh-hairline"
          className={cn("mb-2 block", styles.refreshHairline)}
        />
      )}
      {children}
    </LoadingRegion>
  );
}
