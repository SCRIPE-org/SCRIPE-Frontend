import type { FieldConfig } from "./form-field-types";
import type { useI18n } from "@core/providers/i18n-provider";
import { decodeCustomFieldName } from "@core/crud/customFieldsExtension";
import { findFirstPolicyViolation } from "@core/common/password-policy";
import { isValidPhoneNumber } from "react-phone-number-input";
import { isFieldRequired, isRequiredFieldEmpty } from "./form-field-rules";

export function validateForm(
  visibleFields: readonly FieldConfig[],
  formData: Record<string, unknown>,
  formEl: HTMLFormElement,
  t: ReturnType<typeof useI18n>["t"],
) {
  const shouldDeferCustomFields = Boolean(formData.deferCustomFieldsToSetup);

  const newErrors: Record<string, string> = {};
  visibleFields.forEach((field) => {
    // Skip custom fields if deferred to the account setup phase
    if (shouldDeferCustomFields && decodeCustomFieldName(field.name) !== null) {
      return;
    }

    const val = formData[field.name];

    // Format validation for phone/tel inputs when a value is provided
    if (
      (field.type === "phone" || field.type === "tel") &&
      typeof val === "string" &&
      val.trim() !== "" &&
      !isValidPhoneNumber(val)
    ) {
      newErrors[field.name] = t("validation.invalidPhone");
      return;
    }
    // Format validation for email inputs when a value is provided
    if (
      (field.type === "email" || field.name.toLowerCase().includes("email")) &&
      typeof val === "string" &&
      val.trim() !== "" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())
    ) {
      newErrors[field.name] = t("validation.invalidEmail");
      return;
    }

    // Pattern validation for inputs with pattern attribute
    if (
      field.pattern &&
      typeof val === "string" &&
      val.trim() !== "" &&
      !new RegExp(field.pattern).test(val)
    ) {
      newErrors[field.name] =
        field.patternError || t("validation.patternMismatch") || "Invalid format";
      return;
    }

    // Policy validation for password fields backed by PasswordPolicyModel
    if (field.type === "password" && field.passwordPolicy !== undefined) {
      const required = isFieldRequired(field, formData);
      const rawPassword = typeof val === "string" ? val : "";
      if (required && isRequiredFieldEmpty(field, val)) {
        newErrors[field.name] = t("validation.required");
        return;
      }
      if (required || rawPassword.length > 0) {
        if (!field.passwordPolicy) {
          newErrors[field.name] = t("common.passwordPolicy.loadFailed");
          return;
        }
        const violation = findFirstPolicyViolation(rawPassword, field.passwordPolicy);
        if (violation) {
          newErrors[field.name] = t(violation.key, violation.params);
          return;
        }
      }
      return;
    }

    // Check required
    const required = isFieldRequired(field, formData);
    if (!required) return;

    if (isRequiredFieldEmpty(field, val)) {
      newErrors[field.name] = t("validation.required");
    }
  });

  // `<form noValidate>` prevents browser validation popups so inline errors & the accessible
  // ErrorSummary always render consistently. Bridge native HTML5 constraints (`pattern`, `min`,
  // `max`, conditional extension `required`) on visible enabled controls when React validation
  // did not already flag that field.

  let firstNativeInvalid: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null = null;
  if (formEl && typeof formEl.querySelectorAll === "function") {
    const nativeControls = formEl.querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("input, select, textarea");
    for (const control of nativeControls) {
      if (control.disabled || control.type === "hidden") continue;
      if (typeof control.checkValidity === "function" && !control.checkValidity()) {
        if (!firstNativeInvalid) firstNativeInvalid = control;
        const wrapper = control.closest("[data-field-name]");
        const ownerName = wrapper?.getAttribute("data-field-name") || control.name || control.id;
        if (ownerName && !newErrors[ownerName]) {
          newErrors[ownerName] = control.validationMessage || t("validation.required");
        }
      }
    }
  }
  return { newErrors, firstNativeInvalid };
}
