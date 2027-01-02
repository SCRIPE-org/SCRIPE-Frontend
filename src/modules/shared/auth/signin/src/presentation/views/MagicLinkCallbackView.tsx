/**
 * MagicLinkCallbackView — Auth Campus magic-link sign-in verification page (pure render).
 *
 * All business logic is in `useMagicLinkCallbackViewModel`.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { CheckCircle, AlertTriangle } from "lucide-react";
import Link from "@core/routing/link";
import { AuthCampusBackdrop } from "@modules/auth/core";
import { useMagicLinkCallbackViewModel } from "../viewmodels/useMagicLinkCallbackViewModel";
import { PostCredentialWorkspaceSelector } from "../components/PostCredentialWorkspaceSelector";
import { TwoFactorForm } from "../components/TwoFactorForm";
import "../styles/signin-campus.css";

/**
 * Presentation UI component rendering the magic link callback verification screen.
 */
export function MagicLinkCallbackView() {
  const { t } = useI18n();
  const { resolvedTheme } = useTheme();
  const vm = useMagicLinkCallbackViewModel();
  const isRTL = vm.direction === "rtl";

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={vm.direction}
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />

      <main
        className={`auth-campus-panel lifecycle-panel ${
          vm.state === "workspace-selection" ? "max-w-[480px]" : "max-w-[440px]"
        } ${
          vm.state === "workspace-selection" || vm.state === "two-factor"
            ? "text-start"
            : "text-center"
        }`}
      >
        {vm.state === "verifying" && (
          <div className="flex flex-col items-center gap-5 py-4">
            <span className="spinner" aria-label={t("auth.magicLink.verifying")} />
            <p className="text-[14px]" style={{ color: "var(--ink2)" }}>
              {t("auth.magicLink.verifying")}
            </p>
          </div>
        )}

        {vm.state === "success" && (
          <div className="flex flex-col items-center gap-5">
            <div className="status-ring">
              <CheckCircle className="h-7 w-7 text-nx-success" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h1>{t("auth.magicLink.successTitle")}</h1>
              <p className="text-[14px]" style={{ color: "var(--ink2)" }}>
                {t("auth.redirecting")}
              </p>
            </div>
          </div>
        )}

        {vm.state === "workspace-selection" && (
          <PostCredentialWorkspaceSelector
            email=""
            workspaces={vm.availableWorkspaces}
            onSelect={vm.selectWorkspace}
            onBack={vm.goBackToLogin}
            isLoading={vm.isSelectingWorkspace}
            error={vm.workspaceSelectionError}
          />
        )}

        {vm.state === "two-factor" && (
          <TwoFactorForm
            twoFactorCode={vm.twoFactorCode}
            setTwoFactorCode={vm.setTwoFactorCode}
            useBackupCode={vm.useBackupCode}
            isVerifying2FA={vm.isVerifying2FA}
            error={vm.twoFactorError}
            isRTL={isRTL}
            handleVerify2FA={() => void vm.handleVerify2FA()}
            toggleBackupCode={vm.toggleBackupCode}
            goBackToCredentials={vm.goBackToLogin}
          />
        )}

        {vm.state === "error" && (
          <div className="flex flex-col items-center gap-5">
            <div className="status-ring">
              <AlertTriangle className="h-7 w-7 text-nx-warning-strong" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1>{t("auth.magicLink.expiredTitle")}</h1>
              <p className="text-[14px] leading-relaxed" style={{ color: "var(--ink2)" }}>
                {t("auth.magicLink.expiredDesc")}
              </p>
            </div>
            <Button asChild className="auth-campus-btn-lime">
              <Link href="/login">{t("auth.magicLink.requestNew")}</Link>
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
