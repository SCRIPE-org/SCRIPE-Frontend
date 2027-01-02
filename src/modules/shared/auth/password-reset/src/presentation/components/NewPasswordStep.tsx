"use client";

import * as React from "react";
import { Check, RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { PasswordInput } from "@core/ui/password-input";
import {
  DEFAULT_PASSWORD_MAX_LENGTH,
  evaluatePasswordPolicy,
  type PasswordPolicyRuleKey,
} from "@core/common/password-policy";
import { StepDots } from "./StepDots";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface NewPasswordStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
  totalSteps?: number;
  showStepDots?: boolean;
}

const RULE_LOCALE_KEYS: Record<PasswordPolicyRuleKey, string> = {
  minLength: "common.passwordPolicy.minLength",
  maxLength: "common.passwordPolicy.maxLengthExceeded",
  uppercase: "common.passwordPolicy.uppercase",
  lowercase: "common.passwordPolicy.lowercase",
  number: "common.passwordPolicy.number",
  special: "common.passwordPolicy.special",
};

/**
 * Auth Campus new-password creation step featuring the handover 4-bar strength meter
 * and live rules checklist driven dynamically from the backend `PasswordPolicyModel`.
 * Fails closed when policy cannot be loaded.
 */
export function NewPasswordStep({ vm, totalSteps = 5, showStepDots = true }: NewPasswordStepProps) {
  const { t } = useI18n();

  const resolveError = (err: string) => {
    if (!err) return "";
    if (err.startsWith("auth.")) {
      try {
        const translated = t(err as Parameters<typeof t>[0]);
        return translated ?? err;
      } catch {
        return err;
      }
    }
    return err;
  };

  const policy = vm.effectivePolicy;
  const maxLength = policy?.maxLength ?? DEFAULT_PASSWORD_MAX_LENGTH;
  const evaluation = policy ? evaluatePasswordPolicy(vm.newPassword, policy) : null;
  const checklistRules = evaluation
    ? evaluation.rules.filter((rule) => rule.key !== "maxLength" || !rule.met)
    : [];

  const filledBars =
    !vm.newPassword || !evaluation
      ? 0
      : evaluation.strengthPercent >= 90
        ? 4
        : evaluation.strengthPercent >= 70
          ? 3
          : evaluation.strengthPercent >= 40
            ? 2
            : 1;

  const strengthLabel =
    filledBars === 0
      ? ""
      : filledBars === 4
        ? t("auth.passwordStrengthStrong")
        : filledBars === 3
          ? t("auth.passwordStrengthGood")
          : filledBars === 2
            ? t("auth.passwordStrengthFair")
            : t("auth.passwordStrengthWeak");

  const barTone = filledBars <= 1 ? "weak" : filledBars === 2 ? "fair" : "";

  return (
    <div className="flex flex-1 flex-col">
      <h1>{t("auth.resetPassword")}</h1>
      {vm.selectedWorkspaces.length > 0 ? (
        <p className="sub">
          {vm.selectedWorkspaces.length === 1
            ? t("auth.resetPasswordFor").replace(
                "{{workspace}}",
                vm.selectedWorkspaces[0].tenantName,
              )
            : t("auth.resetPasswordForCount").replace(
                "{{count}}",
                String(vm.selectedWorkspaces.length),
              )}
        </p>
      ) : (
        <p className="sub">{t("auth.resetPasswordDesc")}</p>
      )}

      {showStepDots && <StepDots current={5} total={totalSteps} />}

      <form onSubmit={vm.submitNewPassword} className="recovery-form mt-4" noValidate>
        <Label htmlFor="fp-new-password" className="fl">
          {t("auth.newPassword")}
        </Label>
        <div className="field recovery-field-toggle">
          <PasswordInput
            id="fp-new-password"
            value={vm.newPassword}
            onChange={(e) => vm.setNewPassword(e.target.value)}
            placeholder={t("auth.newPasswordPlaceholder")}
            autoFocus
            required
            maxLength={maxLength}
            autoComplete="new-password"
          />
        </div>

        {vm.isPolicyLoading && !policy ? (
          <output className="recovery-policy-box block" aria-live="polite">
            {t("common.passwordPolicy.loadingPolicy")}
          </output>
        ) : !policy ? (
          <div className="recovery-policy-box err" role="alert">
            <span>{vm.policyError || t("common.passwordPolicy.loadFailed")}</span>
            <Button
              type="button"
              variant="ghost"
              onClick={vm.retryPolicy}
              className="btn-ghost h-8 gap-1.5 px-2.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("common.passwordPolicy.retryPolicy")}</span>
            </Button>
          </div>
        ) : (
          <>
            <div className="strength" aria-live="polite">
              <span className="sl">{t("auth.accountSetup.passwordStrength")}</span>
              <span className="bars" aria-hidden="true">
                {[1, 2, 3, 4].map((idx) => (
                  <i
                    key={idx}
                    className={cn(idx <= filledBars && "on", idx <= filledBars && barTone)}
                  />
                ))}
              </span>
              {strengthLabel ? <span className="sv2">{strengthLabel}</span> : null}
            </div>

            <ul className="pw-checks m-0 list-none p-0">
              {checklistRules.map((rule) => (
                <li
                  key={rule.key}
                  className={cn("pc", rule.met && "ok")}
                >
                  <span className="ckc" aria-hidden="true">
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                  <span>
                    {t(RULE_LOCALE_KEYS[rule.key] as Parameters<typeof t>[0], rule.params)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}

        <Label htmlFor="fp-confirm-password" className="fl mt-4">
          {t("auth.confirmPassword")}
        </Label>
        <div className="field recovery-field-toggle">
          <PasswordInput
            id="fp-confirm-password"
            value={vm.confirmPassword}
            onChange={(e) => vm.setConfirmPassword(e.target.value)}
            placeholder={t("auth.confirmPasswordPlaceholder")}
            required
            maxLength={maxLength}
            autoComplete="new-password"
          />
        </div>
        {vm.confirmPassword.length > 0 && (
          <p className={cn("recovery-match-hint", vm.passwordsMatch ? "ok" : "err")}>
            {vm.passwordsMatch ? t("auth.passwordsMatch") : t("auth.passwordsDoNotMatch")}
          </p>
        )}

        {vm.error && (
          <p className="msg err" role="alert" aria-live="assertive">
            {resolveError(vm.error)}
          </p>
        )}

        <div className="recovery-spacer" />

        <Button
          type="submit"
          disabled={!vm.canSubmitNewPassword || vm.isLoading}
          loading={vm.isLoading}
          className="btn-lime"
        >
          {t("auth.resetPasswordAction")}
        </Button>
      </form>
    </div>
  );
}
