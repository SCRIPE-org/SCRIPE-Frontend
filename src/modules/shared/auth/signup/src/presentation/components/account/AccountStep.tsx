"use client";

import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  Loader2,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { PasswordWithPolicyField } from "@core/ui/password-policy-field";
import { buildAccountSchema } from "../../schemas/signupSchemas";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";
import { SignupProgressBar } from "../common/SignupProgressBar";

type FieldKey = "fullName" | "email" | "password" | "acceptTerms";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AccountStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus Account step (`scene="account"`).
 * Uses dynamic backend PasswordPolicyModel via PasswordWithPolicyField and
 * preserves enumeration-safe OTP handoff.
 */
export function AccountStep({ wizard }: AccountStepProps) {
  const { t, direction, language } = useI18n();
  const {
    wizardData,
    updateField,
    updatePassword,
    passwordPolicy,
    isPasswordPolicyLoading,
    passwordPolicyError,
    retryPasswordPolicy,
    selectedPlan,
    selectedBillingCycle,
  } = wizard;

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const isEmailValid = EMAIL_RE.test(wizardData.email.trim());

  const clearFieldError = (field: FieldKey) =>
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const ctaLabel =
    selectedPlan?.checkoutMode === "free"
      ? t("signup.account.continueFree")
      : t("signup.account.continue");

  const planDetail = (() => {
    if (!selectedPlan) return null;
    if (selectedPlan.checkoutMode === "free" || selectedPlan.priceDisplay === "free") {
      return `${t("signup.plans.price.free")} · ${t("signup.plans.price.forever")}`;
    }
    if (selectedPlan.trialDays && selectedPlan.trialDays > 0) {
      return t("signup.plan.trialDays", { days: selectedPlan.trialDays });
    }
    const raw =
      selectedBillingCycle === "annual" ? selectedPlan.annualPrice : selectedPlan.monthlyPrice;
    if (raw != null && raw > 0) {
      const monthly = selectedBillingCycle === "annual" ? Math.round(raw / 12) : raw;
      return `${monthly.toLocaleString(language === "ar" ? "ar-EG" : "en-US")} ${selectedPlan.currency}/${t("signup.plans.price.perMonth")}`;
    }
    return t("signup.plans.price.custom");
  })();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = buildAccountSchema(passwordPolicy, t).safeParse({
      fullName: wizardData.fullName,
      email: wizardData.email,
      password: wizardData.password,
      acceptTerms: wizardData.acceptTerms === true ? true : undefined,
      marketingOptIn: wizardData.marketingOptIn,
    });

    if (!result.success) {
      const next: Partial<Record<FieldKey, string>> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as FieldKey;
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    wizard.submitAccount(result.data.email.trim().toLowerCase());
  };

  return (
    <div className="split" dir={direction}>
      <div className="split-left">
        <span className="step-chip">{t("signup.account.stepChip")}</span>
        <h1 className="headline">
          <span>{t("signup.account.heroLine1")}</span>
          <br />
          <span>{t("signup.account.heroLine2")}</span>
          <span className="dot">.</span>
        </h1>
        <p className="ssub">{t("signup.account.heroSub")}</p>

        <div className="feat-rows">
          <div className="fr">
            <span className="fic2" aria-hidden="true">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="ft">{t("signup.account.featSecure")}</div>
              <div className="fd">{t("signup.account.featSecureDesc")}</div>
            </div>
          </div>
          <div className="fr">
            <span className="fic2" aria-hidden="true">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <div className="ft">{t("signup.account.featTeams")}</div>
              <div className="fd">{t("signup.account.featTeamsDesc")}</div>
            </div>
          </div>
          <div className="fr">
            <span className="fic2" aria-hidden="true">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <div className="ft">{t("signup.account.featMinutes")}</div>
              <div className="fd">{t("signup.account.featMinutesDesc")}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel split-panel acct-panel">
        <div className="acct-grid">
          <SignupProgressBar phase="account" variant="vertical" />

          <div className="acct-form">
            <h2 className="text-[26px] font-bold text-[var(--ink)]">{t("signup.account.title")}</h2>
            <p className="mt-1 text-[14px] text-[var(--ink2)]">{t("signup.account.subtitle")}</p>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4" noValidate>
              {/* Full name */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="signup-fullname" className="text-[13px] font-medium text-[var(--ink2)]">
                  {t("signup.account.fullName")}
                </Label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink3)]"
                    aria-hidden="true"
                  />
                  <Input
                    id="signup-fullname"
                    type="text"
                    autoComplete="name"
                    autoFocus
                    placeholder={t("signup.account.fullNamePlaceholder")}
                    value={wizardData.fullName}
                    onChange={(e) => {
                      updateField("fullName", e.target.value);
                      clearFieldError("fullName");
                    }}
                    aria-invalid={!!fieldErrors.fullName}
                    aria-describedby={fieldErrors.fullName ? "signup-fullname-error" : undefined}
                    className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] ps-10 text-[var(--ink)]"
                  />
                </div>
                {fieldErrors.fullName && (
                  <p id="signup-fullname-error" role="alert" className="text-xs font-medium text-[var(--err)]">
                    {t(fieldErrors.fullName)}
                  </p>
                )}
              </div>

              {/* Work email */}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="signup-email" className="text-[13px] font-medium text-[var(--ink2)]">
                  {t("signup.account.workEmail")}
                </Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink3)]"
                    aria-hidden="true"
                  />
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder={t("signup.account.emailPlaceholder")}
                    value={wizardData.email}
                    onChange={(e) => {
                      updateField("email", e.target.value);
                      clearFieldError("email");
                    }}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? "signup-email-error" : undefined}
                    className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] pe-10 ps-10 text-[var(--ink)]"
                  />
                  {isEmailValid && (
                    <span
                      aria-hidden="true"
                      className="absolute end-3.5 top-1/2 -translate-y-1/2 text-[var(--lime-text)]"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                {fieldErrors.email && (
                  <p id="signup-email-error" role="alert" className="text-xs font-medium text-[var(--err)]">
                    {t(fieldErrors.email)}
                  </p>
                )}
              </div>

              {/* Policy-driven password */}
              <PasswordWithPolicyField
                id="signup-password"
                label={t("signup.account.password")}
                labelClassName="text-[13px] font-medium text-[var(--ink2)]"
                className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
                value={wizardData.password}
                onValueChange={(value) => {
                  updatePassword(value);
                  clearFieldError("password");
                }}
                policy={passwordPolicy}
                policyLoading={isPasswordPolicyLoading}
                policyError={passwordPolicyError}
                onRetryPolicy={retryPasswordPolicy}
                error={fieldErrors.password}
                surface="signup"
                alwaysShowChecklist={
                  wizardData.password.length > 0 ||
                  isPasswordPolicyLoading ||
                  Boolean(passwordPolicyError)
                }
                placeholder={t("signup.account.passwordPlaceholder")}
                autoComplete="new-password"
                t={t}
                required
              />

              {/* Terms & Privacy */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="signup-terms"
                    checked={wizardData.acceptTerms === true}
                    onCheckedChange={(checked) => {
                      updateField("acceptTerms", checked === true);
                      clearFieldError("acceptTerms");
                    }}
                    disabled={wizard.isSubmitting}
                    className="mt-0.5"
                    aria-invalid={!!fieldErrors.acceptTerms}
                  />
                  <label
                    htmlFor="signup-terms"
                    className="cursor-pointer select-none text-[13px] leading-5 text-[var(--ink2)]"
                  >
                    {t("signup.account.acceptTerms")}{" "}
                    <a
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--ink)] underline underline-offset-2"
                    >
                      {t("signup.account.termsOfService")}
                    </a>{" "}
                    {t("signup.account.and")}{" "}
                    <a
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--ink)] underline underline-offset-2"
                    >
                      {t("signup.account.privacyPolicy")}
                    </a>
                  </label>
                </div>
                {fieldErrors.acceptTerms && (
                  <p role="alert" className="text-xs font-medium text-[var(--err)]">
                    {t(fieldErrors.acceptTerms)}
                  </p>
                )}
              </div>

              {wizard.error && (
                <div
                  role="alert"
                  className="rounded-xl px-3.5 py-2.5 text-xs font-medium"
                  style={{ background: "var(--err-bg)", color: "var(--err)" }}
                >
                  {wizard.error}
                </div>
              )}

              <Button
                type="submit"
                variant="ghost"
                disabled={wizard.isSubmitting}
                aria-busy={wizard.isSubmitting}
                className="campus-lime-btn inline-flex h-12 w-full items-center justify-center gap-2 text-[15px] disabled:opacity-60"
              >
                {wizard.isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span className="sr-only">{t("signup.common.loading")}</span>
                  </>
                ) : (
                  <>
                    <span>{ctaLabel}</span>
                    <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
                  </>
                )}
              </Button>
            </form>

            <div className="acct-foot">
              <Button
                type="button"
                variant="ghost"
                onClick={wizard.back}
                disabled={wizard.isSubmitting}
                className="campus-ghost-btn inline-flex h-10 items-center gap-1.5 px-4 text-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5 flip" aria-hidden="true" />
                <span>{t("signup.account.back")}</span>
              </Button>

              {selectedPlan && (
                <div className="plan-chip">
                  <img src={SCRIPE_MARK_SRC} alt="" width={28} height={28} />
                  <div>
                    <div className="pcn">{selectedPlan.name}</div>
                    {planDetail && <div className="pcd">{planDetail}</div>}
                  </div>
                  <span className="inc">{t("signup.account.planIncluded")}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountStep;
