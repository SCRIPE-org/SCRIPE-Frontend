/**
 * Neutral Session Recovery Surface (`UX-DEC-03`)
 *
 * Rendered inside {@link RouteGuard} when session refresh or principal bootstrap
 * fails due to a transient condition (`429`, `5xx`, offline, network timeout).
 * Preserves persisted session state, offers manual retry, and never renders
 * protected children before verification completes.
 */
"use client";

import React from "react";
import { AlertTriangle, LogOut, RefreshCw, WifiOff } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import type { AuthSessionFailureReason } from "./auth-failure-classifier";

/** Props for {@link SessionRecoveryView}. */
export interface SessionRecoveryViewProps {
  /** Normalized transient failure category (`offline`, `rate_limited`, `server_error`, `network`). */
  reason: AuthSessionFailureReason;
  /** Optional sanitized error detail displayed cleanly inside a technical callout. */
  errorMessage?: string | null;
  /** Triggers an immediate fresh session verification / refresh retry. */
  onRetry: () => void;
  /** Allows the user to explicitly terminate their local session and navigate to `/login`. */
  onSignOut: () => void;
}

/**
 * Recoverable neutral gate shown instead of forcing blanket `/login` evictions
 * on transient HTTP `429`/`5xx`/offline failures during session hydration.
 */
export function SessionRecoveryView({
  reason,
  errorMessage,
  onRetry,
  onSignOut,
}: SessionRecoveryViewProps): React.ReactElement {
  const i18n = useI18n() as { t: (key: string) => string; direction?: "ltr" | "rtl" };
  const direction = i18n.direction ?? "ltr";
  const isOffline = reason === "offline";
  const descriptionKey = isOffline ? "errors.network.offline" : "errors.network.serverError";

  return (
    <div
      dir={direction}
      data-testid="session-recovery-view"
      data-recovery-reason={reason}
      className="flex min-h-screen items-center justify-center bg-nx-ground px-4 py-10 text-nx-ink"
    >
      <Card className="w-full max-w-md border border-nx-line bg-nx-surface">
        <CardHeader className="space-y-3">
          <Badge variant="outline" className="w-fit border-nx-line-hi text-nx-ink-2">
            <span>{i18n.t("errors.boundary.title")}</span>
          </Badge>
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-nx-control border border-nx-line bg-nx-raised text-nx-ink-2">
              {isOffline ? (
                <WifiOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div className="space-y-1">
              <CardTitle className="text-lg text-nx-ink">
                {i18n.t("errors.boundary.title")}
              </CardTitle>
              <CardDescription className="leading-relaxed text-nx-ink-2">
                {i18n.t(descriptionKey)}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        {errorMessage && (
          <CardContent>
            <div className="rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5 text-xs text-nx-ink-2">
              <span>{errorMessage}</span>
            </div>
          </CardContent>
        )}

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-nx-line pt-4">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={onRetry}
            data-testid="session-recovery-retry"
          >
            <RefreshCw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>{i18n.t("contextGates.common.retry")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onSignOut}
            data-testid="session-recovery-signout"
          >
            <LogOut className="me-1.5 h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{i18n.t("contextGates.common.signOut")}</span>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
