"use client";

import React from "react";
import { ArrowRight, Building2, Check, Mail, User, XCircle } from "lucide-react";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { DEFAULT_PASSWORD_MAX_LENGTH } from "@core/common/password-policy";
import { PasswordWithPolicyField } from "@core/ui/password-policy-field";
import { PasswordInput } from "@core/ui/password-input";
import { InfoRow } from "../InfoRow";
import type { useAccountSetupViewModel } from "../../viewmodels/useAccountSetupViewModel";

export interface SetupStep1SecurityProps {
  vm: ReturnType<typeof useAccountSetupViewModel>;
}

/**
 * Step 1: Security Credentials and Password Setup on frosted Auth Campus surface.
 */
export function SetupStep1Security({ vm }: SetupStep1SecurityProps) {
  const { t } = useI18n();

  return (
    <div className="min-w-0 space-y-5">
      <div className="setup-recess min-w-0 space-y-2 p-3.5">
        <InfoRow
          icon={<Building2 className="h-4 w-4 shrink-0 text-[var(--lime-text)]" />}
          label={t("auth.accountSetup.organization")}
          value={vm.tokenData?.tenantName}
        />
        <InfoRow
          icon={<User className="h-4 w-4 shrink-0 text-[var(--ink3)]" />}
          label={t("auth.accountSetup.username")}
          value={vm.tokenData?.username}
        />
        <InfoRow
          icon={<Mail className="h-4 w-4 shrink-0 text-[var(--ink3)]" />}
          label={t("auth.accountSetup.emailAddress")}
          value={vm.tokenData?.userEmail}
        />
      </div>

      <PasswordWithPolicyField
        id="setup-password"
        label={t("auth.password")}
        value={vm.password}
        onValueChange={vm.setPassword}
        policy={vm.passwordPolicy}
        policyLoading={vm.isPasswordPolicyLoading}
        policyError={vm.passwordPolicyError}
        onRetryPolicy={vm.retryPasswordPolicy}
        placeholder={t("auth.accountSetup.passwordPlaceholder")}
        surface="vault"
        alwaysShowChecklist={
          vm.password.length > 0 || vm.isPasswordPolicyLoading || Boolean(vm.passwordPolicyError)
        }
        t={t}
        labelClassName="fl"
        autoFocus
        required
      />

      <div className="space-y-2">
        <Label htmlFor="setup-confirm" className="fl">
          {t("auth.confirmPassword")}
        </Label>
        <PasswordInput
          id="setup-confirm"
          value={vm.confirmPassword}
          onChange={(e) => vm.setConfirmPassword(e.target.value)}
          placeholder={t("auth.confirmPasswordPlaceholder")}
          autoComplete="new-password"
          maxLength={vm.passwordPolicy?.maxLength ?? DEFAULT_PASSWORD_MAX_LENGTH}
        />
        {vm.confirmPassword.length > 0 && (
          <div className="flex min-w-0 items-center gap-1.5">
            {vm.passwordChecks.matches ? (
              <Check
                className="h-3.5 w-3.5 shrink-0 text-[var(--lime-text)]"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            ) : (
              <span
                className="mx-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--line2)]"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "truncate text-xs",
                vm.passwordChecks.matches
                  ? "font-medium text-[var(--ink)]"
                  : "text-[var(--ink3)]",
              )}
            >
              {t("auth.accountSetup.passwordsMatch")}
            </span>
          </div>
        )}
      </div>

      {vm.validationErrors.length > 0 && (
        <div
          className="space-y-1.5 rounded-xl border border-[rgba(255,140,110,0.35)] bg-[var(--err-bg)] p-3"
          role="alert"
        >
          {vm.validationErrors.map((err, i) => (
            <p key={i} className="flex items-center gap-1.5 text-xs text-[var(--err)]">
              <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {err}
            </p>
          ))}
        </div>
      )}

      <Button
        className="btn-lime gap-2"
        size="lg"
        disabled={!vm.isPasswordValid}
        onClick={vm.goToNextStep}
      >
        <span>{t("auth.accountSetup.next")}</span>
        <ArrowRight className="ic auth-ic-flip" aria-hidden="true" />
      </Button>
    </div>
  );
}
