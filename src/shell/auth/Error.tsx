"use client";

import type { ErrorComponentProps } from "@tanstack/react-router";
import { routeError } from "@/shell/route-error";
import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { appLogger } from "@core/common/logger";
import { Button } from "@core/ui/button";
import { AuthCampusBackdrop } from "@modules/auth/core";

/**
 * Auth Campus route-group error boundary for `(auth)` surfaces so an unhandled
 * error on login/signup/recovery renders on the frosted Campus shell rather than
 * a generic flat error screen.
 */
export default function AuthError({ error: cause, reset }: ErrorComponentProps) {
  const error = routeError(cause);
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    appLogger.error("Auth route boundary error", error);
  }, [error]);

  return (
    <div
      data-auth-campus=""
      data-theme={resolvedTheme}
      dir={direction}
      className="flex min-h-[100dvh] w-full flex-col items-center justify-center p-6"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <main className="auth-campus-panel flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
        <div className="ring-ic" aria-hidden="true">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div className="space-y-1.5">
          <h1
            className="text-3xl font-medium leading-tight text-[var(--ink)]"
            style={{ fontFamily: "var(--serif)" }}
          >
            {t("errors.boundary.title", { defaultValue: "Something went wrong" })}
          </h1>
          <p className="text-sm text-[var(--ink2)]">
            {t("errors.module.description", { defaultValue: "Please try again." })}
          </p>
        </div>
        <Button type="button" onClick={reset} className="btn-lime mt-2">
          {t("errors.boundary.retry", { defaultValue: "Try again" })}
        </Button>
        {process.env.NODE_ENV === "development" && (
          <pre className="mt-2 max-h-40 w-full overflow-auto rounded-xl border border-[var(--line)] bg-[var(--g-recess)] p-3 text-start text-xs text-[var(--ink3)]">
            {error.message}
          </pre>
        )}
      </main>
    </div>
  );
}
