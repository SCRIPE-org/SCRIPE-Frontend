"use client";

import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { useRouter } from "@core/routing/navigation";

interface StateViewProps {
  errorMessage?: string;
  tokenData?: { username?: string } | null;
  onRetry?: () => void;
}

/**
 * Auth Campus frosted loading state card while validating setup credentials.
 */
export function SetupLoadingView() {
  const { t } = useI18n();
  return (
    <output
      aria-live="polite"
      className="auth-campus-panel flex w-full max-w-md flex-col items-center justify-center gap-4 px-8 py-14 text-center"
    >
      <span className="spinner" aria-hidden="true" />
      <p className="text-sm text-[var(--ink2)]">{t("auth.accountSetup.validating")}</p>
    </output>
  );
}

/**
 * Frosted state card shown when a setup link is invalid, expired, or already used.
 */
export function SetupInvalidView({ errorMessage }: StateViewProps) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="auth-campus-panel flex w-full max-w-md flex-col items-center gap-4 px-8 py-12 text-center">
      <div className="ring-ic" aria-hidden="true">
        <XCircle className="h-6 w-6 text-[var(--err)]" />
      </div>
      <h2 className="setup-title text-3xl">{t("auth.accountSetup.invalidTitle")}</h2>
      <p className="max-w-xs text-sm text-[var(--ink2)]">{errorMessage}</p>
      <Button
        variant="ghost"
        className="btn-ghost mt-2 w-full"
        onClick={() => router.push("/login")}
      >
        {t("auth.goToLogin")}
      </Button>
    </div>
  );
}

/**
 * Frosted success card confirming account activation completion.
 */
export function SetupSuccessView({ tokenData }: StateViewProps) {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="auth-campus-panel flex w-full max-w-md flex-col items-center gap-4 px-8 py-12 text-center">
      <div className="ring-ic done" aria-hidden="true">
        <CheckCircle2 className="h-6 w-6" />
      </div>
      <h2 className="setup-title text-3xl">{t("auth.accountSetup.successTitle")}</h2>
      <p className="max-w-xs text-sm text-[var(--ink2)]">
        {t("auth.accountSetup.successDescription")}
      </p>
      <div className="setup-recess px-4 py-2 text-sm font-medium text-[var(--ink)]">
        {tokenData?.username}
      </div>
      <Button className="btn-lime mt-2" onClick={() => router.push("/login")}>
        {t("auth.loginButton")}
      </Button>
    </div>
  );
}

/**
 * Frosted error card offering retry when activation fails.
 */
export function SetupErrorView({ errorMessage, onRetry }: StateViewProps) {
  const { t } = useI18n();
  return (
    <div className="auth-campus-panel flex w-full max-w-md flex-col items-center gap-4 px-8 py-12 text-center">
      <div className="ring-ic" aria-hidden="true">
        <AlertTriangle className="h-6 w-6 text-[var(--err)]" />
      </div>
      <h2 className="setup-title text-3xl">{t("auth.accountSetup.activationFailedTitle")}</h2>
      <p className="max-w-xs text-sm text-[var(--ink2)]">{errorMessage}</p>
      <Button variant="ghost" className="btn-ghost mt-2 w-full" onClick={onRetry}>
        {t("auth.accountSetup.tryAgain")}
      </Button>
    </div>
  );
}

/**
 * Validation constraint checklist item.
 */
export function PasswordCheck({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 text-xs ${ok ? "text-[var(--lime-text)]" : "text-[var(--ink3)]"}`}>
      {ok ? (
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <span className="h-3 w-3 rounded-full border border-[var(--line2)]" aria-hidden="true" />
      )}
      {label}
    </div>
  );
}
