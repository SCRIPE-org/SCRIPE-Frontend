"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Button } from "@core/ui/button";
import { PhoneInput, isValidPhoneNumber, type Country } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";

const NOTE_MAX_LENGTH = 2000;

interface ContactSalesStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus Enterprise Contact Sales branch styled on frosted split glass.
 */
export function ContactSalesStep({ wizard }: ContactSalesStepProps) {
  const { t, direction } = useI18n();
  const { wizardData, selectedPlan } = wizard;

  const [fullName, setFullName] = useState(wizardData.fullName ?? "");
  const [email, setEmail] = useState(wizardData.email ?? "");
  const [company, setCompany] = useState(wizardData.workspaceName ?? "");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<"fullName" | "email" | "company" | "phone", string>>
  >({});

  const validate = (): boolean => {
    const next: Partial<Record<"fullName" | "email" | "company" | "phone", string>> = {};
    if (!fullName.trim()) next.fullName = t("signup.errors.fullNameRequired");
    if (!email.trim()) next.email = t("signup.errors.emailRequired");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = t("signup.errors.emailInvalid");
    }
    if (!company.trim()) next.company = t("signup.contactSales.companyRequired");
    if (phone.trim() && !isValidPhoneNumber(phone)) {
      next.phone = t("signup.errors.phoneInvalid");
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const ok = await wizard.submitContactSalesLead({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      company: company.trim(),
      phone: phone.trim() || null,
      companySize: wizardData.teamSize ?? null,
      note: note.trim() || null,
    });
    if (ok) setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="success-wrap" dir={direction}>
        <div className="panel success-card">
          <span className="big-ck">
            <Check className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <h2>{t("signup.contactSales.successTitle")}</h2>
          <p className="mt-2 text-sm text-[var(--ink2)]">
            {t("signup.contactSales.successSubtitle")}
          </p>

          <div className="summary mt-6 text-start">
            <div className="px-5 py-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink3)]">
                {t("signup.contactSales.whatsNext")}
              </p>
              {[
                t("signup.contactSales.next1"),
                t("signup.contactSales.next2"),
                t("signup.contactSales.next3"),
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 py-1 text-sm text-[var(--ink2)]">
                  <Check className="h-4 w-4 shrink-0 text-[var(--lime-text)]" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={wizard.editPlan}
            className="campus-ghost-btn mt-6 h-11 w-full text-sm"
          >
            {t("signup.contactSales.backToPlans")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="split" dir={direction}>
      <div className="split-left">
        <span className="step-chip">{t("signup.shell.enterprise")}</span>
        <h1 className="headline">
          {t("signup.contactSales.title")}
          <span className="dot">.</span>
        </h1>
        <p className="ssub">
          {selectedPlan?.name
            ? `${t("signup.contactSales.interested")} ${selectedPlan.name}`
            : t("signup.contactSales.subtitle")}
        </p>
        <div className="feat-rows">
          <div className="fr">
            <span className="fic2" aria-hidden="true">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="ft">{t("signup.contactSales.next1")}</div>
              <div className="fd">{t("signup.contactSales.next3")}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel split-panel">
        <h2 className="text-2xl font-bold text-[var(--ink)]">{t("signup.contactSales.title")}</h2>
        <p className="mt-1 text-sm text-[var(--ink2)]">{t("signup.contactSales.subtitle")}</p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cs-fullname" className="text-[13px] font-medium text-[var(--ink2)]">
              {t("signup.account.fullName")}
            </Label>
            <Input
              id="cs-fullname"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
              }}
              placeholder={t("signup.account.fullNamePlaceholder")}
              aria-invalid={!!fieldErrors.fullName}
              maxLength={100}
              className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
            />
            {fieldErrors.fullName && (
              <p role="alert" className="text-xs font-medium text-[var(--err)]">
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cs-email" className="text-[13px] font-medium text-[var(--ink2)]">
              {t("signup.account.workEmail")}
            </Label>
            <Input
              id="cs-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder={t("signup.account.emailPlaceholder")}
              aria-invalid={!!fieldErrors.email}
              className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
            />
            {fieldErrors.email && (
              <p role="alert" className="text-xs font-medium text-[var(--err)]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cs-company" className="text-[13px] font-medium text-[var(--ink2)]">
              {t("signup.contactSales.company")}
            </Label>
            <Input
              id="cs-company"
              type="text"
              autoComplete="organization"
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                if (fieldErrors.company) setFieldErrors((p) => ({ ...p, company: undefined }));
              }}
              placeholder={t("signup.contactSales.companyPlaceholder")}
              aria-invalid={!!fieldErrors.company}
              maxLength={200}
              className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
            />
            {fieldErrors.company && (
              <p role="alert" className="text-xs font-medium text-[var(--err)]">
                {fieldErrors.company}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="cs-phone" className="text-[13px] font-medium text-[var(--ink2)]">
                {t("signup.contactSales.phone")}
              </Label>
              <span className="text-[11px] text-[var(--ink3)]">{t("signup.common.optional")}</span>
            </div>
            <PhoneInput
              id="cs-phone"
              value={phone}
              onChange={setPhone}
              className="h-12 rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
              error={fieldErrors.phone}
              defaultCountry={(wizardData.region as Country) || undefined}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="cs-note" className="text-[13px] font-medium text-[var(--ink2)]">
                {t("signup.contactSales.noteLabel")}
              </Label>
              <span className="text-[11px] text-[var(--ink3)]">{t("signup.common.optional")}</span>
            </div>
            <Textarea
              id="cs-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={NOTE_MAX_LENGTH}
              placeholder={t("signup.contactSales.notePlaceholder")}
              className="resize-none rounded-[14px] border-[var(--line2)] bg-[var(--field)] text-[var(--ink)]"
            />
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
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <>
                <span>{t("signup.contactSales.cta")}</span>
                <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={wizard.editPlan}
            disabled={wizard.isSubmitting}
            className="campus-ghost-btn inline-flex h-11 w-full items-center justify-center gap-2 text-sm"
          >
            <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
            <span>{t("signup.common.back")}</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

export default ContactSalesStep;
