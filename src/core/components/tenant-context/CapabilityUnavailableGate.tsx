"use client";

import React from "react";
import { Archive, ArrowLeft, Clock, FlaskConical, Home, LogIn } from "lucide-react";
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
import { useGateActions } from "./useGateActions";

export type CapabilityUnavailableStatus = "deferred" | "preview" | "retired";

export interface CapabilityUnavailableGateProps {
  /** Lifecycle status causing this route to be unavailable in the current release/environment. */
  status: CapabilityUnavailableStatus;
  /** Optional canonical route pattern displayed for support/diagnostics. */
  routePattern?: string | null;
  /** Render full viewport height inside `<main>` when mounted outside `DashboardLayout` (e.g. unauthenticated retired/dev 404). */
  standalone?: boolean;
  /** Primary recovery destination (`"hub"` for authenticated callers, `"login"` for unauthenticated standalone pages). */
  primaryAction?: "hub" | "login";
}

const STATUS_ICONS: Record<CapabilityUnavailableStatus, typeof Clock> = {
  deferred: Clock,
  preview: FlaskConical,
  retired: Archive,
};

/**
 * Neutral recovery gate for routes blocked by capability release lifecycle
 * (`deferred`, inactive `preview`, `retired`, or production-blocked `dev`).
 * Intentionally avoids false upgrade CTAs and `403` permission blame.
 */
export function CapabilityUnavailableGate({
  status,
  routePattern,
  standalone = false,
  primaryAction = "hub",
}: CapabilityUnavailableGateProps): React.ReactElement {
  const { t, direction } = useI18n();
  const { goToHub, goBack, navigateTo } = useGateActions();
  const Icon = STATUS_ICONS[status];
  const localeBase = `contextGates.capabilityUnavailable.${status}`;
  const Container = standalone ? "main" : "div";

  return (
    <Container
      dir={direction}
      data-testid="capability-unavailable-gate"
      data-availability={status}
      className={`flex items-center justify-center bg-nx-ground px-4 py-10 text-nx-ink ${
        standalone ? "min-h-screen" : "min-h-[calc(100vh-4rem)]"
      }`}
    >
      <Card className="w-full max-w-xl border border-nx-line bg-nx-surface hover:border-nx-line-hi">
        <CardHeader className="space-y-3">
          <Badge variant="secondary" className="w-fit">
            <span>{t(`${localeBase}.badge`)}</span>
          </Badge>
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-nx-control border border-nx-line bg-nx-raised text-nx-ink-2">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-lg text-nx-ink">{t(`${localeBase}.title`)}</CardTitle>
              <CardDescription className="leading-relaxed text-nx-ink-2">
                {t(`${localeBase}.description`)}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        {routePattern && (
          <CardContent>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-raised px-3.5 py-2.5 text-xs">
              <span className="font-medium text-nx-ink-3">
                {t("contextGates.common.routeLabel")}
              </span>
              <code
                dir="ltr"
                className="max-w-full break-all rounded-nx-sm bg-nx-surface px-2 py-0.5 font-mono text-nx-ink"
              >
                {routePattern}
              </code>
            </div>
          </CardContent>
        )}

        <CardFooter className="flex flex-wrap items-center gap-2 border-t border-nx-line pt-4">
          {primaryAction === "login" ? (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="min-h-11 lg:min-h-9"
              onClick={() => navigateTo("/login")}
              data-testid="gate-go-login"
            >
              <LogIn className="me-1.5 h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>{t("contextGates.common.returnToSignIn")}</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="default"
              size="sm"
              className="min-h-11 lg:min-h-9"
              onClick={goToHub}
              data-testid="gate-go-hub"
            >
              <Home className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("contextGates.common.returnToHub")}</span>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 lg:min-h-9"
            onClick={goBack}
            data-testid="gate-go-back"
          >
            <ArrowLeft className="me-1.5 h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{t("contextGates.common.goBack")}</span>
          </Button>
        </CardFooter>
      </Card>
    </Container>
  );
}
