/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * CreateTenantStep2 — Operator Setup
 *
 * Collects: user full name, email, username, and contact phone.
 * Automatically aligns phone dial code with the country selected in Step 1.
 *
 * @module tenants/presentation/components
 */
"use client";

import React from "react";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { PhoneInput } from "@core/ui/phone-input";
import { Switch } from "@core/ui/switch";
import { UserPlus, Mail, Shield, User, Sliders, AlertCircle } from "lucide-react";
import { cn } from "@core/common/utils";
import { CustomFieldsSection } from "@core/components/custom-fields";
import type { CreateTenantVM } from "../../viewmodels/useCreateTenantViewModel";

interface CreateTenantStep2Props {
  vm: CreateTenantVM;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Documentation for module export
 */
export function CreateTenantStep2({ vm, t }: CreateTenantStep2Props) {
  const touched = vm.stepTouched[2];
  const errors = vm.stepErrors[2];
  const firstNameEmpty = touched && errors.includes("userFirstName");
  const emailEmpty = touched && errors.includes("userEmail");
  const emailFormatError = errors.includes("userEmailFormat");
  const emailError = emailEmpty || emailFormatError;

  const deferUserCustomFieldsToSetup = vm.deferUserCustomFieldsToSetup;
  const userFieldConfigs = vm.userCustomFieldsQuery.fieldConfigs;
  const customFieldErrors = React.useMemo(() => {
    const errMap: Record<string, string> = {};
    if (!deferUserCustomFieldsToSetup && touched) {
      for (const err of errors) {
        if (err.startsWith("customField_")) {
          const fieldName = err.replace("customField_", "");
          const config = userFieldConfigs.find((c) => c.name === fieldName);
          const label = config?.label || fieldName;
          errMap[fieldName] = t("validation.requiredFieldNamed", { name: label });
        }
      }
    }
    return errMap;
  }, [errors, touched, userFieldConfigs, deferUserCustomFieldsToSetup, t]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-2 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-nx-md bg-info/10">
          <UserPlus className="h-5 w-5 text-info" />
        </div>
        <div>
          <h2 className="text-lg font-semibold">{t("tenant.stepOperator")}</h2>
          <p className="text-sm text-nx-ink-2">{t("tenant.stepOperatorDesc")}</p>
        </div>
      </div>

      {/* Security Callout */}
      <div className="rounded-nx-md border border-info/20 bg-info/5 p-4">
        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-info" />
          <div className="space-y-1 text-sm text-nx-ink-2">
            <p className="font-semibold text-nx-ink">{t("tenant.secureOnboarding")}</p>
            <p>{t("tenant.secureOnboardingDesc")}</p>
          </div>
        </div>
      </div>

      {/* Validation Error Banner */}
      {touched && errors.length > 0 && (
        <div
          role="alert"
          className="rounded-nx-md border border-destructive/30 bg-destructive/10 p-3.5 text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="space-y-1 text-xs">
              <p className="font-semibold">{t("validation.correctErrorsTitle")}</p>
              <ul className="list-disc space-y-0.5 ps-4 text-[11px] text-destructive/90">
                {firstNameEmpty && <li>{t("tenant.userFirstNameRequired")}</li>}
                {emailEmpty && <li>{t("validation.invalidUserEmail")}</li>}
                {emailFormatError && <li>{t("validation.invalidEmail")}</li>}
                {Object.values(customFieldErrors).map((errMsg, idx) => (
                  <li key={idx}>{errMsg}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* User Name: First Name & Last Name */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-first-name">
            {t("tenant.userFirstName")} <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <User
              className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nx-ink-2"
              aria-hidden="true"
            />
            <Input
              id="user-first-name"
              value={vm.form.userFirstName}
              onChange={(e) => vm.updateField("userFirstName", e.target.value)}
              placeholder={t("tenant.userFirstNamePlaceholder")}
              className={cn(
                "ps-10",
                firstNameEmpty && "border-destructive focus-visible:ring-destructive",
              )}
              maxLength={100}
              aria-invalid={firstNameEmpty || undefined}
              aria-describedby={firstNameEmpty ? "tenant-user-firstname-error" : undefined}
              autoFocus
            />
          </div>
          {firstNameEmpty && (
            <p
              id="tenant-user-firstname-error"
              className="flex items-center gap-1 text-xs text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t("tenant.userFirstNameRequired")}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-last-name">{t("tenant.userLastName")}</Label>
          <div className="relative">
            <User
              className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nx-ink-2"
              aria-hidden="true"
            />
            <Input
              id="user-last-name"
              value={vm.form.userLastName}
              onChange={(e) => vm.updateField("userLastName", e.target.value)}
              placeholder={t("tenant.userLastNamePlaceholder")}
              className="ps-10"
              maxLength={100}
            />
          </div>
        </div>
      </div>

      {/* User Email & Username */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-email">
            {t("tenant.userEmail")} <span className="text-destructive">*</span>
          </Label>
          <div className="relative" dir="ltr">
            <Mail
              className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nx-ink-2"
              aria-hidden="true"
            />
            <Input
              id="user-email"
              type="email"
              value={vm.form.userEmail}
              onChange={(e) => vm.updateField("userEmail", e.target.value)}
              placeholder={t("tenant.userEmailPlaceholder")}
              className={cn(
                "ps-10",
                emailError && "border-destructive focus-visible:ring-destructive",
              )}
              aria-invalid={emailError || undefined}
              aria-describedby={emailError ? "tenant-user-email-error" : undefined}
              dir="ltr"
            />
          </div>
          {emailEmpty && (
            <p
              id="tenant-user-email-error"
              className="flex items-center gap-1 text-xs text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t("validation.invalidUserEmail")}</span>
            </p>
          )}
          {emailFormatError && !emailEmpty && (
            <p
              id="tenant-user-email-error"
              className="flex items-center gap-1 text-xs text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{t("validation.invalidEmail")}</span>
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="user-username">{t("tenant.operationalUsername")}</Label>
          <Input
            id="user-username"
            value={vm.form.operationalUsername}
            onChange={(e) => vm.updateField("operationalUsername", e.target.value)}
            placeholder={t("tenant.autoGenerated")}
            className="font-mono"
            dir="ltr"
          />
          <p className="text-xs text-nx-ink-2">{t("tenant.usernameHint")}</p>
        </div>
      </div>

      {/* Phone Number */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="user-phone">{t("tenant.userPhone")}</Label>
          <PhoneInput
            value={vm.form.userPhone}
            onChange={(val) => vm.updateField("userPhone", val)}
            defaultCountry={(vm.form.countryCode as any) || "SA"}
          />
        </div>
      </div>

      {/* Operator Custom Fields */}
      {(vm.userCustomFieldsQuery.isLoading ||
        vm.userCustomFieldsQuery.fieldConfigs.length > 0) && (
        <div className="space-y-4 border-t border-nx-line pt-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-nx-md bg-info/10 text-info">
              <Sliders className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-nx-ink">{t("tenant.userCustomFields")}</h3>
              <p className="text-xs text-nx-ink-2">{t("tenant.userCustomFieldsDesc")}</p>
            </div>
          </div>

          {/* Defer Custom Fields to Setup Switch */}
          <div className="flex items-center justify-between gap-4 rounded-nx-md border border-nx-line bg-nx-surface p-3.5">
            <div className="space-y-0.5">
              <Label
                htmlFor="defer-user-custom-fields"
                className="cursor-pointer text-xs font-semibold text-nx-ink"
              >
                {t("tenant.deferUserCustomFieldsToSetup")}
              </Label>
              <p className="text-[11px] text-nx-ink-2">
                {t("tenant.deferUserCustomFieldsToSetupDesc")}
              </p>
            </div>
            <Switch
              id="defer-user-custom-fields"
              checked={vm.deferUserCustomFieldsToSetup}
              onCheckedChange={vm.setDeferUserCustomFieldsToSetup}
            />
          </div>

          {vm.deferUserCustomFieldsToSetup ? (
            <div className="rounded-nx-md border border-info/20 bg-info/5 p-3 text-xs text-nx-ink-2">
              <p>{t("tenant.customFieldsDeferredNotice")}</p>
            </div>
          ) : (
            <CustomFieldsSection
              configs={vm.userCustomFieldsQuery.fieldConfigs}
              values={vm.userCustomFieldValues}
              onChange={vm.updateUserCustomFieldValue}
              isLoading={vm.userCustomFieldsQuery.isLoading}
              errors={customFieldErrors}
              touched={touched}
              emptyMessage={t("tenant.noUserCustomFields")}
              entityTypeKey="identity.user"
              entityDisplayName={t("tenant.operator")}
              onFieldCreated={vm.userCustomFieldsQuery.refetch}
              className="space-y-4"
            />
          )}
        </div>
      )}
    </div>
  );
}
