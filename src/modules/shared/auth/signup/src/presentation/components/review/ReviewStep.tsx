"use client";

import type { CSSProperties } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  Crown,
  Globe,
  Loader2,
  Lock,
  Pencil,
  ShieldCheck,
  TicketPercent,
  X,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { BRAND } from "@core/config/branding";
import { sanitizePrimaryColor } from "../../../domain/constants/signupConstants";
import {
  AuthCampusPanelHeader,
  getInstitutionInitials,
  splitInstitutionTitle,
} from "@modules/auth/core";
import { reviewCopyKeysForMode } from "../../viewmodels/helpers/reviewLogic";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";
import { SignupProgressBar } from "../common/SignupProgressBar";

interface ReviewStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus Review & Launch step (`scene="review"`).
 * Pairs a live monumental institution sign preview (using logo + selected brand
 * color) with the frosted right summary panel and real provisioning/checkout CTA.
 */
export function ReviewStep({ wizard }: ReviewStepProps) {
  const { t, language, direction } = useI18n();
  const { wizardData, selectedPlan, checkoutMode } = wizard;

  const isFree = checkoutMode === "free";
  const isTrial = checkoutMode === "trial";
  const isCheckout = checkoutMode === "checkout";
  const trialDays = selectedPlan?.trialDays ?? 14;

  const cycleIsAnnual = wizardData.billingCycle === "Annual";
  const priceAmount = cycleIsAnnual ? selectedPlan?.annualPrice : selectedPlan?.monthlyPrice;
  const perCycle = cycleIsAnnual ? t("signup.review.perYear") : t("signup.review.perMonth");
  const formattedPrice =
    priceAmount != null
      ? `${priceAmount.toLocaleString(language === "ar" ? "ar-EG" : "en-US")} ${selectedPlan?.currency ?? ""}`.trim()
      : "";

  const copy = reviewCopyKeysForMode(checkoutMode);
  const ctaLabel =
    isCheckout && formattedPrice ? t(copy.ctaKey, { price: formattedPrice }) : t(copy.ctaKey);
  const title = isTrial ? t(copy.titleKey, { days: trialDays }) : t(copy.titleKey);
  const subtitle = t(copy.subtitleKey);

  const orgDisplayName = wizardData.workspaceName.trim() || BRAND.name;
  const titleParts = splitInstitutionTitle(orgDisplayName);
  const accentHex = sanitizePrimaryColor(wizardData.primaryColor);

  return (
    <div
      className="review-shell"
      dir={direction}
      style={{ "--brand-swatch": accentHex } as CSSProperties}
    >
      {/* Left live Monumental Institution Sign */}
      <div className="review-left">
        <div className="review-sign">
          {wizard.logoPreviewUrl ? (
            <img
              className="logo"
              src={wizard.logoPreviewUrl}
              alt={orgDisplayName}
            />
          ) : (
            <span className="crest-monogram" aria-hidden="true">
              {getInstitutionInitials(orgDisplayName)}
            </span>
          )}
          <div>
            <div className="rn">{titleParts.primary}</div>
            {titleParts.secondary && <div className="rs">{titleParts.secondary}</div>}
            <div className="rrule" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Right Frosted Summary Panel */}
      <div className="panel review-panel">
        <AuthCampusPanelHeader mode="platform" />

        <div className="mt-5">
          <SignupProgressBar phase="review" variant="horizontal" />
        </div>

        {wizard.checkoutCanceled && (
          <div
            role="status"
            className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-[var(--line2)] bg-white/[0.04] px-4 py-3 text-xs text-[var(--ink2)]"
          >
            <span>{t("signup.review.checkoutCanceled")}</span>
            <Button
              type="button"
              variant="ghost"
              onClick={wizard.dismissCheckoutCanceled}
              aria-label={t("signup.review.dismiss")}
              className="inline-flex h-6 w-6 items-center justify-center p-0 text-[var(--ink3)] hover:bg-transparent hover:text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        )}

        <h2 className="mt-6 text-[28px] font-bold text-[var(--ink)]">{title}</h2>
        <p className="mt-1 text-[14px] text-[var(--ink2)]">{subtitle}</p>

        <div className="summary mt-5">
          <div className="sum-row">
            <span className="sic" aria-hidden="true">
              <Building2 className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="sl2">{t("signup.workspace.orgName")}</div>
              <div className="sv3 truncate">{orgDisplayName}</div>
            </div>
          </div>

          <div className="sum-row">
            <span className="sic" aria-hidden="true">
              <Globe className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="sl2">{t("signup.review.workspaceLabel")}</div>
              <div className="sv3 truncate" dir="ltr">
                {wizardData.subdomain}.{BRAND.domain}
              </div>
            </div>
          </div>

          <div className="sum-row">
            <span className="sic" aria-hidden="true">
              <Crown className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="sl2">{t("signup.review.planLabel")}</div>
              <div className="sv3">
                <span>{selectedPlan?.name || "—"}</span>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={wizard.editPlan}
                  className="h-auto inline-flex items-center gap-1 p-0 text-xs font-semibold text-[var(--lime-text)] hover:bg-transparent"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>{t("signup.review.editPlan")}</span>
                </Button>
              </div>
            </div>
            <div className="send">
              <div className="text-xs font-medium text-[var(--ink2)] tabular-nums">
                {isFree
                  ? `${t("signup.plans.price.free")} · ${t("signup.plans.price.forever")}`
                  : formattedPrice
                    ? `${formattedPrice}/${perCycle}`
                    : t("signup.plans.price.custom")}
              </div>
              {isTrial && (
                <div className="flex flex-col items-end">
                  <span className="trial-chip">
                    {t("signup.plan.trialDays", { days: trialDays })}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[var(--ink3)]">
                    {t("signup.review.noCardRequired")}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="sum-row">
            <span className="sic" aria-hidden="true">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="sl2">{t("signup.review.accountLabel")}</div>
              <div className="sv3">
                <span dir="ltr" className="truncate">
                  {wizardData.email}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--lime-text)]">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  <span>{t("signup.review.verified")}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {isTrial && (
          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-[var(--line)] bg-white/[0.03] p-3.5 text-xs text-[var(--ink2)]">
            <div className="flex items-start gap-2.5">
              <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
              <span>
                {t("signup.review.trialStarts", { days: trialDays })}
                {formattedPrice ? ` — ${t("signup.review.thenPrice", { price: formattedPrice, cycle: perCycle })}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
              <span>{t("signup.review.cancelAnytime")}</span>
            </div>
          </div>
        )}

        {isCheckout && formattedPrice && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--line)] bg-white/[0.03] px-4 py-3 text-sm">
            <span className="text-[var(--ink2)]">{t("signup.review.billedTotal")}</span>
            <span className="font-bold text-[var(--ink)] tabular-nums">
              {formattedPrice} / {perCycle}
            </span>
          </div>
        )}

        {!isFree && (
          <div className="mt-3 flex flex-col gap-1.5 text-[11.5px] text-[var(--ink3)]">
            <div className="flex items-center gap-2">
              <TicketPercent className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t("signup.review.promoHint")}</span>
            </div>
            {language === "ar" && (
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("signup.review.paymentPageNote")}</span>
              </div>
            )}
          </div>
        )}

        {wizard.error && (
          <div
            role="alert"
            aria-live="assertive"
            className="mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium"
            style={{ background: "var(--err-bg)", color: "var(--err)" }}
          >
            {wizard.error}
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          onClick={wizard.submitRegister}
          disabled={wizard.isSubmitting}
          aria-busy={wizard.isSubmitting}
          className="campus-lime-btn mt-5 inline-flex h-12 w-full items-center justify-center gap-2 text-[15px] disabled:opacity-60"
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

        <Button
          type="button"
          variant="ghost"
          onClick={wizard.back}
          disabled={wizard.isSubmitting}
          className="campus-ghost-btn mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 flip" aria-hidden="true" />
          <span>{t("signup.common.back")}</span>
        </Button>

        <p className="fine mt-4">
          {t("signup.review.byLaunching")}{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer">
            {t("signup.account.termsOfService")}
          </a>{" "}
          {t("signup.account.and")}{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            {t("signup.account.privacyPolicy")}
          </a>
          .
        </p>
      </div>
    </div>
  );
}

export default ReviewStep;
