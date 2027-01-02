"use client";

import Link from "@core/routing/link";
import { ArrowLeft, CheckCircle, ShieldAlert, UserX } from "lucide-react";
import { Button } from "@core/ui/button";
import { LoadingRegion } from "@core/ui/loading-region";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { AuthCampusBackdrop, AuthCampusPanelHeader } from "@modules/auth/core";
import type { SsoCallbackError, SsoCallbackState } from "../viewmodels/useSsoCallbackHandler";
import { PostCredentialWorkspaceSelector } from "./PostCredentialWorkspaceSelector";
import { TwoFactorForm } from "./TwoFactorForm";
import type { WorkspaceChoice } from "@modules/auth/core/domain/errors/AuthErrors";
import "../styles/signin-campus.css";

interface SsoCallbackContentProps {
  state: SsoCallbackState;
  errorInfo: SsoCallbackError | null;
  errorCode?: string | null;
  workspaceData?: { workspaces: WorkspaceChoice[]; token: string } | null;
  workspaceEmail?: string;
  isSelectingWorkspace?: boolean;
  selectionError?: string;
  handleSelectWorkspace?: (workspace: WorkspaceChoice) => Promise<void> | void;
  handleBack?: () => void;
  twoFactorCode?: string;
  setTwoFactorCode?: (code: string) => void;
  useBackupCode?: boolean;
  isVerifying2FA?: boolean;
  twoFactorError?: string;
  handleVerify2FA?: () => void;
  toggleBackupCode?: () => void;
}

/**
 * Auth Campus SSO callback view shared by OIDC, SAML ACS, and `/sso/continue`.
 */
export function SsoCallbackContent({
  state,
  errorInfo,
  errorCode,
  workspaceData,
  workspaceEmail,
  isSelectingWorkspace,
  selectionError,
  handleSelectWorkspace,
  handleBack,
  twoFactorCode = "",
  setTwoFactorCode,
  useBackupCode = false,
  isVerifying2FA = false,
  twoFactorError = "",
  handleVerify2FA,
  toggleBackupCode,
}: SsoCallbackContentProps) {
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();
  const isRTL = direction === "rtl";

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />

      <main className="auth-campus-panel lifecycle-panel w-full max-w-[460px] text-start">
        <AuthCampusPanelHeader mode="platform" />

        <div className="pt-6">
          {state === "processing" && (
            <LoadingRegion loading={true} label={t("auth.sso.callbackProcessing")}>
              <div className="flex flex-col items-center gap-5 py-4 text-center">
                <span className="ring-ic">
                  <span className="spinner" aria-hidden="true" />
                </span>
                <div>
                  <h1>{t("auth.sso.callbackProcessing")}</h1>
                  <p className="mt-2 text-sm" style={{ color: "var(--ink2)" }}>
                    {t("auth.sso.callbackProcessingDesc")}
                  </p>
                </div>
              </div>
            </LoadingRegion>
          )}

          {state === "success" && (
            <div className="flex flex-col items-center gap-5 py-2 text-center">
              <div className="status-ring">
                <CheckCircle className="h-7 w-7 text-nx-success" aria-hidden="true" />
              </div>
              <div>
                <h1>{t("auth.sso.loginSuccess")}</h1>
                <p className="mt-2 text-sm" style={{ color: "var(--ink2)" }}>
                  {t("auth.sso.redirecting")}
                </p>
              </div>
            </div>
          )}

          {state === "no_linked_account" && (
            <div
              role="alert"
              aria-live="polite"
              className="flex flex-col items-center gap-5 py-2 text-center"
            >
              <div className="status-ring">
                <UserX className="h-7 w-7 text-nx-warning-strong" aria-hidden="true" />
              </div>
              <div>
                <h1>{errorInfo?.title}</h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--ink2)" }}>
                  {errorInfo?.message}
                </p>
                {errorCode && (
                  <code
                    dir="ltr"
                    className="mt-3 inline-block rounded-md border px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      borderColor: "var(--line)",
                      background: "rgba(255,255,255,0.04)",
                      color: "var(--ink3)",
                    }}
                  >
                    {errorCode}
                  </code>
                )}
              </div>
              <Button variant="ghost" className="btn-ghost w-full gap-2" asChild>
                <Link href="/login">
                  <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
                  {t("auth.sso.backToLogin")}
                </Link>
              </Button>
            </div>
          )}

          {state === "error" && (
            <div
              role="alert"
              aria-live="assertive"
              className="flex flex-col items-center gap-5 py-2 text-center"
            >
              <div className="status-ring">
                <ShieldAlert className="h-7 w-7 text-nx-danger" aria-hidden="true" />
              </div>
              <div>
                <h1>{errorInfo?.title}</h1>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--ink2)" }}>
                  {errorInfo?.message}
                </p>
                {errorCode && (
                  <code
                    dir="ltr"
                    className="mt-3 inline-block rounded-md border px-2.5 py-0.5 font-mono text-[11px]"
                    style={{
                      borderColor: "var(--line)",
                      background: "rgba(255,255,255,0.04)",
                      color: "var(--ink3)",
                    }}
                  >
                    {errorCode}
                  </code>
                )}
              </div>
              <div className="flex w-full flex-col gap-2">
                <Button variant="ghost" className="btn-ghost w-full gap-2" asChild>
                  <Link href="/login">
                    <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
                    {t("auth.sso.backToLogin")}
                  </Link>
                </Button>
                {(errorCode === "account_locked" ||
                  errorCode === "auth_account_locked" ||
                  errorCode === "invalid_credentials") && (
                  <Button variant="ghost" className="w-full" asChild>
                    <Link href="/forgot-password">{t("auth.forgotPassword")}</Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {state === "workspace_selection" && workspaceData && (
            <PostCredentialWorkspaceSelector
              email={workspaceEmail || ""}
              workspaces={workspaceData.workspaces}
              onSelect={(ws) => {
                void Promise.resolve(handleSelectWorkspace?.(ws)).catch(() => {});
              }}
              onBack={handleBack || (() => {})}
              isLoading={isSelectingWorkspace}
              error={selectionError}
            />
          )}

          {state === "two_factor" && (
            <TwoFactorForm
              twoFactorCode={twoFactorCode}
              setTwoFactorCode={setTwoFactorCode || (() => {})}
              useBackupCode={useBackupCode}
              isVerifying2FA={isVerifying2FA}
              error={twoFactorError}
              isRTL={isRTL}
              handleVerify2FA={handleVerify2FA || (() => {})}
              toggleBackupCode={toggleBackupCode || (() => {})}
              goBackToCredentials={handleBack || (() => {})}
            />
          )}
        </div>
      </main>
    </div>
  );
}
