"use client";

import { Check, Clock, Loader2, LogIn, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { BRAND } from "@core/config/branding";
import { AuthCampusBackdrop, AuthCampusPanelHeader } from "@modules/auth/core";
import { useFinalizeViewModel } from "../viewmodels/useFinalizeViewModel";
import "../styles/signup-campus.css";

function StatusBadge({
  tone,
  children,
}: {
  tone: "lime" | "error" | "neutral";
  children: React.ReactNode;
}) {
  const style =
    tone === "lime"
      ? {
          borderColor: "var(--lime)",
          background: "rgba(184, 230, 46, 0.1)",
          color: "var(--lime-text)",
        }
      : tone === "error"
        ? {
            borderColor: "var(--err)",
            background: "var(--err-bg)",
            color: "var(--err)",
          }
        : {
            borderColor: "var(--line2)",
            background: "rgba(255, 255, 255, 0.06)",
            color: "var(--ink)",
          };

  return (
    <div
      className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2"
      style={style}
    >
      {children}
    </div>
  );
}

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Auth Campus post-Stripe finalize screen (`scene="success"`).
 */
export function SignupFinalizeScreen() {
  const vm = useFinalizeViewModel();
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  const isWorking = vm.phase === "processing" || vm.phase === "slow" || vm.phase === "completing";

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed flex flex-col items-center justify-center p-5"
    >
      <AuthCampusBackdrop scene="success" />

      <main className="panel success-card relative z-10 w-full max-w-lg p-7 sm:p-10">
        <div className="mb-6">
          <AuthCampusPanelHeader mode="platform" />
        </div>

        {isWorking && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="lime">
              <Loader2 className="h-7 w-7 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>
                {vm.phase === "completing"
                  ? t("signup.finalize.paymentConfirmed")
                  : t("signup.finalize.processing")}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                {vm.phase === "slow"
                  ? t("signup.finalize.slow")
                  : vm.phase === "completing"
                    ? t("signup.finalize.opening")
                    : t("signup.finalize.waiting")}
              </p>
            </div>
            {vm.phase === "slow" && (
              <Button
                type="button"
                variant="ghost"
                onClick={vm.changePlan}
                className="campus-ghost-btn mt-2 inline-flex h-11 w-full items-center justify-center gap-2 text-sm"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t("signup.finalize.changePlan")}</span>
              </Button>
            )}
          </div>
        )}

        {vm.phase === "success" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="lime">
              <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.successTitle")}</h2>
              <p className="mt-2 text-sm text-[var(--ink2)]">{t("signup.finalize.redirecting")}</p>
            </div>
          </div>
        )}

        {vm.phase === "direct_success" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="lime">
              <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.directSuccessTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                {t("signup.finalize.directSuccessSubtitle")}
              </p>
              {vm.supportReference && (
                <p className="mt-3 text-xs text-[var(--ink3)]">
                  {t("signup.finalize.supportReference", { reference: vm.supportReference })}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={vm.goToLogin}
              className="campus-lime-btn mt-2 h-12 w-full text-[15px]"
            >
              {t("auth.backToLogin")}
            </Button>
          </div>
        )}

        {vm.phase === "review_required" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="error">
              <XCircle className="h-8 w-8" aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.reviewRequiredTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                {t("signup.finalize.reviewRequiredSubtitle")}
              </p>
              {vm.supportReference && (
                <p className="mt-3 text-xs text-[var(--ink3)]">
                  {t("signup.finalize.supportReference", { reference: vm.supportReference })}
                </p>
              )}
              {vm.error && <p className="mt-2 text-xs text-[var(--err)]">{vm.error}</p>}
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={vm.goToLogin}
              className="campus-lime-btn mt-2 h-12 w-full text-[15px]"
            >
              {t("auth.backToLogin")}
            </Button>
          </div>
        )}

        {vm.phase === "failed" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="error">
              <XCircle className="h-8 w-8" aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.failed")}</h2>
              {vm.error && <p className="mt-2 text-xs text-[var(--err)]">{vm.error}</p>}
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={vm.startNewSignup}
              className="campus-lime-btn mt-2 inline-flex h-12 w-full items-center justify-center gap-2 text-[15px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t("signup.finalize.startAgain")}</span>
            </Button>
          </div>
        )}

        {vm.phase === "consumed" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="neutral">
              <LogIn className="h-7 w-7 flip" aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.consumedTitle")}</h2>
              <p className="mt-2 text-sm text-[var(--ink2)]">
                {t("signup.finalize.consumedSubtitle")}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              onClick={vm.goToLogin}
              className="campus-lime-btn mt-2 h-12 w-full text-[15px]"
            >
              {t("auth.backToLogin")}
            </Button>
          </div>
        )}

        {vm.phase === "expired" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="neutral">
              <Clock className="h-7 w-7" aria-hidden="true" />
            </StatusBadge>
            <h2>{t("signup.finalize.expired")}</h2>
            <div className="mt-2 flex w-full flex-col gap-2.5">
              <Button
                type="button"
                variant="ghost"
                onClick={vm.goToLogin}
                className="campus-lime-btn h-12 w-full text-[15px]"
              >
                {t("auth.backToLogin")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={vm.startNewSignup}
                className="campus-ghost-btn h-11 w-full text-sm"
              >
                {t("signup.finalize.startAgain")}
              </Button>
            </div>
          </div>
        )}

        {vm.phase === "timeout" && (
          <div className="flex flex-col items-center gap-4">
            <StatusBadge tone="neutral">
              <Clock className="h-7 w-7" aria-hidden="true" />
            </StatusBadge>
            <div>
              <h2>{t("signup.finalize.timeoutTitle")}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink2)]">
                {t("signup.finalize.timeoutSubtitle")}
              </p>
            </div>
            <div className="mt-2 flex w-full flex-col gap-2.5">
              <Button
                type="button"
                variant="ghost"
                onClick={vm.changePlan}
                className="campus-lime-btn inline-flex h-12 w-full items-center justify-center gap-2 text-[15px]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>{t("signup.finalize.changePlan")}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={vm.goToLogin}
                className="campus-ghost-btn h-11 w-full text-sm"
              >
                {t("auth.backToLogin")}
              </Button>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-[11px] text-[var(--ink3)]">
          © {CURRENT_YEAR} {BRAND.name} — {t("signup.copyright")}
        </p>
      </main>
    </div>
  );
}

export default SignupFinalizeScreen;
