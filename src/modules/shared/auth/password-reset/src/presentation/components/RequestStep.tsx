"use client";

import * as React from "react";
import Link from "@core/routing/link";
import { Mail } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { AuthSecurityNote } from "@modules/auth/core";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface RequestStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
  totalSteps: number;
}

/**
 * Step 1 (email capture) of password recovery matching the Auth Campus Forgot screen.
 */
export function RequestStep({ vm }: RequestStepProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-1 flex-col">
      <h1>{t("auth.forgotPasswordTitle")}</h1>
      <p className="sub">{t("auth.forgotPasswordSubtitle")}</p>

      <form onSubmit={vm.submitEmail} className="recovery-form" noValidate>
        <Label htmlFor="fp-email" className="fl">
          {t("auth.email")}
        </Label>
        <div className="field">
          <Input
            id="fp-email"
            type="email"
            placeholder={t("auth.emailPlaceholder")}
            value={vm.email}
            onChange={(e) => vm.setEmail(e.target.value)}
            required
            autoFocus
            autoComplete="email"
          />
          <Mail className="ic fic" aria-hidden="true" />
        </div>

        <div className="recovery-spacer" />

        <Button type="submit" disabled={!vm.canSubmitEmail} className="btn-lime">
          {t("auth.sendResetLink")}
        </Button>

        {vm.error && (
          <p className="msg err" role="alert" aria-live="polite">
            {vm.error}
          </p>
        )}
      </form>

      <Button asChild variant="ghost" className="btn-ghost forgot-back">
        <Link href={vm.loginHref}>{t("auth.backToLogin")}</Link>
      </Button>

      <AuthSecurityNote variant="forgot">{t("auth.userResetNotice")}</AuthSecurityNote>
    </div>
  );
}
