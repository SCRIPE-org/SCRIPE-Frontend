/* eslint-disable @typescript-eslint/no-explicit-any, unused-imports/no-unused-vars */
/**
 * Generic Form Component
 *
 * A highly flexible and customizable form builder that dynamically renders various input types
 * based on field configuration. Supports internationalization, dynamic styling, and conditional
 * field visibility.
 *
 * @example
 * ```tsx
 * const fields: FieldConfig[] = [
 *   {
 *     name: "username",
 *     label: "Username",
 *     type: "text",
 *     required: true,
 *     placeholder: "Enter your username"
 *   },
 *   {
 *     name: "email",
 *     label: "Email",
 *     type: "email",
 *     required: true,
 *     placeholder: "Enter your email"
 *   }
 * ];
 *
 * <GenericForm
 *   fields={fields}
 *   initialValues={{ username: "john", email: "john@example.com" }}
 *   onSubmit={async (data) => appLogger.ui(data)}
 *   onCancel={() => appLogger.ui("Cancelled")}
 * />
 * ```
 *
 * @author Seif
 * @version 2.0.0
 * @since 1.0.0
 */
"use client";

import React, { useState } from "react";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { BilingualOptionsEditor } from "@core/ui/forms/bilingual-options-editor";
import GenericSelect from "@core/crud/components/generic-select";
import { Switch } from "@core/ui/switch";
import { Separator } from "@core/ui/separator";
import { ErrorMessage } from "@core/ui/error-message";
import { Slider } from "@core/ui/slider";
import { Checkbox } from "@core/ui/checkbox";
import { GroupedCombobox } from "@core/ui/grouped-combobox";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { useSettings } from "@core/providers/settings-provider";
import { groupFormFields, sectionHeading } from "./form-sections";
import { useI18n } from "@core/providers/i18n-provider";
import { cn, toDateInputValue, fromDateInputValue } from "@core/common/utils";
import { DatePicker } from "@core/ui/date-picker";
import { RichTextEditor } from "@core/ui/rich-text-editor";
import { ImageUploader } from "@core/ui/image-uploader";
import { PasswordInput } from "@core/ui/password-input";
import { PasswordWithPolicyField } from "@core/ui/password-policy-field";

import { PhoneInput } from "@core/ui/phone-input";
import { usePermissions } from "@core/providers/permission-provider";

import { AlertCircle } from "lucide-react";
import { parseApiValidationError } from "@core/common/api-validation-error";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import type { FieldConfig } from "./form-field-types";
export type { FieldConfig, FieldOption } from "./form-field-types";
import { isFieldDisabled, isFieldRequired } from "./form-field-rules";
export { isFieldDisabled, isFieldRequired };
import {
  CustomFieldExtensionControl,
  EXTENSION_DRAWN_FIELD_TYPES,
} from "./CustomFieldExtensionControl";
import { validateForm } from "./form-validation";

/**
 * Wave K collapse: formStyle used to re-skin the FIELDS — cyan-on-black
 * "neon", slate "elegant", green "organic", orange "retro", a glass wash and a
 * gradient card, all in raw colour literals with dark: forks. Field skin has
 * exactly one owner now (Settings inputStyle, applied inside Input / Textarea
 * / Select), so formStyle keeps only what it can honestly control: the
 * CONTAINER and the DENSITY. Retired decorative values resolve onto the
 * nearest survivor; the stored-value migration itself is Wave C's job.
 */
const FORM_CONTAINER: Record<string, "flat" | "card" | "minimal"> = {
  card: "card",
  modern: "card",
  glass: "card",
  minimal: "minimal",
};

/**
 * Props for the GenericForm component
 */
interface GenericFormProps {
  fields: FieldConfig[];
  initialValues?: Record<string, any>;
  onSubmit: (data: Record<string, any>) => Promise<void>;
  onCancel: () => void;
  readOnly?: boolean; // New prop for read-only mode
  isLoading?: boolean;
  submitDisabled?: boolean;
  showErrorSummary?: boolean; // Optional prop to render top error summary banner (default: false)
}

/**
 * Generic Form Component
 *
 * Renders a dynamic form based on field configuration with support for:
 * - Multiple input types (text, select, date, file, etc.)
 * - Conditional field visibility
 * - Internationalization
 * - Dynamic styling based on settings
 * - Form validation
 * - Read-only mode
 *
 * @param props - The component props
 * @param props.fields - Array of field configurations
 * @param props.initialValues - Initial form values
 * @param props.onSubmit - Callback when form is submitted
 * @param props.onCancel - Callback when form is cancelled
 * @param props.readOnly - Whether the form is in read-only mode
 * @returns JSX element representing the form
 */
/**
 * Stable identity for the omitted-prop case. An inline `initialValues = {}`
 * default is re-created on EVERY render of this component, so the re-init
 * effect below saw changed deps forever and re-entered itself.
 */
const NO_INITIAL_VALUES: Record<string, any> = {};

export function GenericForm({
  fields,
  initialValues = NO_INITIAL_VALUES,
  onSubmit,
  onCancel,
  readOnly = false,
  isLoading = false,
  submitDisabled = false,
  showErrorSummary = false,
}: GenericFormProps) {
  const settings = useSettings();
  const { t, direction } = useI18n();
  const { hasPermission, hasAnyPermission } = usePermissions();

  const tr = React.useCallback(
    (key: string, fallback: string) => {
      const resolved = t(key, { defaultValue: fallback });
      return resolved === key ? fallback : resolved;
    },
    [t],
  );

  const focusTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(focusTimer.current), []);
  const focusFirstErrorField = React.useCallback((fieldName: string) => {
    clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => {
      const escaped =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(fieldName)
          : fieldName.replace(/["\\]/g, "\\$&");
      const container = document.querySelector<HTMLElement>(`[data-field-name="${escaped}"]`);
      const byId = document.getElementById(fieldName);
      const byName = document.querySelector<HTMLElement>(`[name="${escaped}"]`);
      const isFocusableControl = (node: Element | null): node is HTMLElement => {
        if (!(node instanceof HTMLElement)) return false;
        if (node.hasAttribute("aria-hidden") && node.getAttribute("aria-hidden") === "true") {
          return false;
        }
        if (node.tabIndex < 0) return false;
        if (node.classList.contains("sr-only") || node.classList.contains("hidden")) {
          return false;
        }
        if ("disabled" in node && (node as HTMLInputElement).disabled) return false;
        return true;
      };

      const rawTarget = byId || byName || container;
      const anchor = container || rawTarget;
      anchor?.scrollIntoView?.({ behavior: "smooth", block: "center" });

      let focusTarget: HTMLElement | null = null;
      if (
        isFocusableControl(byId) &&
        (byId instanceof HTMLInputElement ||
          byId instanceof HTMLTextAreaElement ||
          byId instanceof HTMLSelectElement ||
          byId instanceof HTMLButtonElement ||
          byId.getAttribute("role") === "combobox" ||
          byId.getAttribute("role") === "button")
      ) {
        focusTarget = byId;
      } else {
        const searchRoot = container ?? rawTarget;
        focusTarget =
          searchRoot?.querySelector<HTMLElement>(
            "input:not([type='hidden']):not([tabindex='-1']):not([disabled]):not(.sr-only):not(.hidden), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [role='combobox']:not([tabindex='-1']), [role='button']:not([tabindex='-1']), [tabindex]:not([tabindex='-1'])",
          ) ?? (isFocusableControl(rawTarget) ? rawTarget : null);
      }

      if (focusTarget && typeof focusTarget.focus === "function") {
        focusTarget.focus({ preventScroll: true });
      }
    }, 50);
  }, []);

  // Helper function to initialize form data with default values
  const initializeFormData = React.useCallback(
    (currentFields: FieldConfig[], currentInitialValues: Record<string, any>) => {
      const data = { ...currentInitialValues };
      // Set default values for fields that have them and convert dates for HTML inputs
      currentFields.forEach((field) => {
        if (field.defaultValue !== undefined && data[field.name] === undefined) {
          data[field.name] = field.defaultValue;
        }
        // Convert date fields from API format to HTML input format
        if (
          (field.type === "date" ||
            field.type === "datetime" ||
            field.type === "datetime-local" ||
            field.type === "time" ||
            field.type === "month" ||
            field.type === "week") &&
          data[field.name]
        ) {
          data[field.name] = toDateInputValue(data[field.name]);
        }
      });
      return data;
    },
    [],
  );

  const [rawFormData, setFormData] = useState<Record<string, any>>(() =>
    initializeFormData(fields, initialValues),
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Rejection from onSubmit. The form used to swallow these entirely. */
  const [serverError, setServerError] = useState<string | null>(null);

  // Derive defaults for dynamically revealed fields without overwriting
  // user edits or calling setState synchronously inside render or useEffect.
  const formData: Record<string, any> = (() => {
    let added = false;
    const merged: Record<string, any> = { ...rawFormData };
    for (const field of fields) {
      if (merged[field.name] === undefined) {
        let initialVal: any;
        if (field.defaultValue !== undefined) {
          initialVal = field.defaultValue;
        } else if (initialValues[field.name] !== undefined) {
          initialVal = initialValues[field.name];
        }
        if (initialVal !== undefined) {
          if (
            (field.type === "date" ||
              field.type === "datetime" ||
              field.type === "datetime-local" ||
              field.type === "time" ||
              field.type === "month" ||
              field.type === "week") &&
            initialVal
          ) {
            initialVal = toDateInputValue(initialVal);
          }
          merged[field.name] = initialVal;
          added = true;
        }
      }
    }
    return added ? merged : rawFormData;
  })();

  const handleChange = (name: string, value: any, extraKeys?: Record<string, any>) => {
    // Clear error when user changes the field
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    setFormData((prev) => {
      // `extraKeys` lets ONE control own more than one form key -- used by the bilingual options
      // editor, whose two newline lists are positionally aligned and must be written together or
      // every option after an edit shifts onto the wrong translation. Merged before the field's own
      // onChange runs, so a caller can still override.
      const newData = { ...formData, ...prev, [name]: value, ...(extraKeys ?? {}) };

      // Find the field that changed and call its onChange callback if it exists
      const field = fields.find((f) => f.name === name);
      if (field?.onChange) {
        const result = field.onChange(value, newData);
        // If onChange returns an object, merge it into newData to update multiple fields
        if (result && typeof result === "object" && !Array.isArray(result)) {
          return { ...newData, ...result };
        }
      }

      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Re-entrancy guard: the fields stay editable while a submit is in flight,
    // and Enter in any of them re-fires this handler.
    if (loading || isLoading || submitDisabled) return;
    setServerError(null);

    const { newErrors, firstNativeInvalid } = validateForm(
      visibleFields,
      formData,
      e.currentTarget,
      t,
    );

    if (Object.keys(newErrors).length > 0 || firstNativeInvalid) {
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
      }
      // Auto-scroll and focus first invalid field in DOM order
      const firstErrorField = visibleFields.find((f) => newErrors[f.name]);
      if (firstErrorField) {
        focusFirstErrorField(firstErrorField.name);
      } else {
        firstNativeInvalid?.focus?.();
      }
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      // Convert date fields back to ISO format for API
      const submitData = { ...formData };
      fields.forEach((field) => {
        if (
          field.type === "date" ||
          field.type === "datetime" ||
          field.type === "datetime-local" ||
          field.type === "time" ||
          field.type === "month" ||
          field.type === "week"
        ) {
          // The value is only a string when it came through the date-input
          // conversion. `initialValues` and `defaultValue` bypass that on the
          // re-init path, so a Date object or a number can land here — and
          // calling .trim() on it threw inside an async handler, which React
          // does not surface: the form just sat there while the rejection
          // escaped as an unhandled promise.
          const raw = submitData[field.name];
          const asString = typeof raw === "string" ? raw : "";
          if (asString.trim() !== "") {
            const converted = fromDateInputValue(asString);
            // Only set if conversion was successful (not empty string)
            if (converted && converted.trim() !== "") {
              submitData[field.name] = converted;
            } else {
              // Remove if conversion failed or resulted in empty
              delete submitData[field.name];
            }
          } else {
            // Remove empty strings or undefined values for date fields
            delete submitData[field.name];
          }
        }

        // A number field submitted its raw input string, so consumers received
        // "12" where the API expects 12 — and every caller had to remember to
        // coerce. Empty stays empty rather than becoming 0.
        if (field.type === "number") {
          const raw = submitData[field.name];
          if (raw !== "" && raw !== null && raw !== undefined) {
            const asNumber = Number(raw);
            if (!Number.isNaN(asNumber)) submitData[field.name] = asNumber;
          }
        }
      });
      await onSubmit(submitData);
    } catch (error) {
      // Sudo cancellation aborts elevation cleanly via info toast without showing a destructive form banner.
      if (isSudoCancelledError(error)) {
        return;
      }
      // Parse ASP.NET RFC 7807/9110 and standard API validation errors into field-level errors
      const parsed = parseApiValidationError(
        error,
        fields.map((f) => f.name),
      );
      if (parsed.hasFieldErrors) {
        setErrors((prev) => ({ ...prev, ...parsed.fieldErrors }));
        const firstErrorField = visibleFields.find((f) => parsed.fieldErrors[f.name]);
        if (firstErrorField) {
          focusFirstErrorField(firstErrorField.name);
        }
      }
      setServerError(
        parsed.summaryMessage || (error instanceof Error ? error.message : String(error)),
      );
    } finally {
      setLoading(false);
    }
  };

  const getFormSpacing = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "space-y-3";
      case "comfortable":
        return "space-y-6";
      case "spacious":
        return "space-y-8";
      default:
        return "space-y-4";
    }
  };

  const getFieldSpacing = () => {
    // Use formStyle for spacing if available, otherwise fallback to spacingSize
    const style = settings.formStyle || settings.spacingSize;
    switch (style) {
      case "compact":
        return "space-y-1";
      case "spacious":
        return "space-y-4";
      case "inline":
        return "flex items-center gap-4";
      case "modern":
        return "space-y-3";
      case "glass":
        return "space-y-3";
      case "minimal":
        return "space-y-2";
      case "card":
        return "space-y-3";
      default:
        // Handle spacingSize fallback for comfortable
        if (settings.spacingSize === "comfortable") {
          return "space-y-3";
        }
        return "space-y-2";
    }
  };

  const getGridGap = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "gap-3";
      case "comfortable":
        return "gap-6";
      case "spacious":
        return "gap-8";
      default:
        return "gap-4";
    }
  };

  const getInputHeight = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "h-9";
      case "comfortable":
        return "h-12";
      case "spacious":
        return "h-14";
      default:
        return "h-10";
    }
  };

  const getButtonSize = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "sm";
      case "comfortable":
      case "spacious":
        return "lg";
      default:
        return "default";
    }
  };

  const getSeparatorSpacing = () => {
    switch (settings.spacingSize) {
      case "compact":
        return "pt-4 mt-4";
      case "comfortable":
        return "pt-8 mt-8";
      case "spacious":
        return "pt-10 mt-10";
      default:
        return "pt-6 mt-6";
    }
  };

  const getFormContainerClasses = () => {
    const baseClasses = "w-full max-h-[70vh] overflow-y-auto";

    switch (FORM_CONTAINER[settings.formStyle] ?? "flat") {
      case "card":
        // a real slab: hairline frame, surface fill, one radius step off the
        // ladder — no gradient, no blur, no coloured shadow
        return cn(baseClasses, "rounded-nx-lg border border-nx-line bg-nx-surface p-6");
      case "minimal":
        return cn(baseClasses, "p-4");
      default:
        return cn(baseClasses, "p-6");
    }
  };

  // Label styling belongs to the Label primitive (ink step, size ladder,
  // disabled ink). The form only decides whether a run of fields is a section.
  const getLabelClasses = () => "";

  // The field surface is Input/Textarea/Select's own business; the form only
  // hands down the height its density asks for.
  const getInputClasses = (baseInputClasses: string) => baseInputClasses;

  // Visibility and permission rules are unchanged; they run before section grouping
  const visibleFields = fields.filter((field) => {
    // Check visibility function
    if (field.isVisible && !field.isVisible(formData)) return false;
    // Check permissions
    if (field.requiredPermission && !hasPermission(field.requiredPermission)) return false;
    if (
      field.requiredPermissions &&
      field.requiredPermissions.length > 0 &&
      !hasAnyPermission(field.requiredPermissions)
    )
      return false;
    return true;
  });

  const fieldGroups = groupFormFields(visibleFields);

  return (
    <div className={cn(getFormContainerClasses(), "text-start")} dir={direction}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className={getFormSpacing()}
        aria-busy={loading || undefined}
        autoComplete="off"
        data-1p-ignore="true"
        data-bwignore="true"
        data-lpignore="true"
        data-protonpass-ignore="true"
        data-dashlane-ignore="true"
      >
        {showErrorSummary && Object.keys(errors).length > 0 && (
          <div
            role="alert"
            className="rounded-nx-md border border-destructive/40 bg-destructive/10 p-3.5 text-nx-ink"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-nx-danger" aria-hidden="true" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-nx-danger">{t("validation.correctErrorsTitle")}</p>
                <ul className="list-disc space-y-0.5 ps-4 text-[11px] text-nx-ink-2">
                  {Object.entries(errors).map(([fieldName, errMsg]) => {
                    const f = fields.find((item) => item.name === fieldName);
                    const label = f?.label ? t(f.label) : fieldName;
                    return (
                      <li key={fieldName}>
                        <span className="font-medium text-nx-ink">{label}:</span> {errMsg}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        )}

        {fieldGroups.map((group, groupIndex) => {
          // The two-column grid engages only when a grouped field opts in via colSpan
          const { gridded } = group;
          const renderedFields = group.fields.map((field) => {
            // Field anatomy, one shape for every type: label → control →
            // hint/error. The ids wire the control to whichever of the two it
            // actually has, so a screen reader reads the hint and the error in
            // that order and never announces an empty node.
            const hintId = field.description ? `${field.name}-hint` : undefined;
            const errorId = errors[field.name] ? `${field.name}-error` : undefined;
            // The error REPLACES the hint in the row below, so the description
            // points at whichever one is actually on screen — a dangling
            // aria-describedby is worse than none.
            const describedBy = errorId ?? hintId;
            const invalid = Boolean(errors[field.name]);
            // Read-only is NOT disabled: text fields stay focusable and
            // selectable so a value can be copied out of a view dialog, while
            // pickers and toggles (which have nothing to copy) go inert.
            const fieldDisabled = isFieldDisabled(field, formData);
            const inert = fieldDisabled || readOnly;
            // Boolean, not the number itself — a bare `maxLength &&` would
            // render a literal 0 into the form when a caller passes 0.
            const counted = Boolean(
              field.maxLength &&
              (!field.type || field.type === "text" || field.type === "textarea"),
            );

            return field.type === "hidden" ? (
              <input
                key={field.name}
                type="hidden"
                name={field.name}
                value={formData[field.name] ?? ""}
              />
            ) : (
              <div
                key={field.name}
                data-field-name={field.name}
                className={cn(
                  "relative",
                  getFieldSpacing(),
                  gridded && field.colSpan === 2 && "sm:col-span-2",
                )}
              >
                {/* Switch and checkbox label themselves on their own row.
                    Extension-drawn types are excluded because every one of
                    their controls renders its own `<Label htmlFor={name}>` over
                    its own control — verified per control, not assumed, and the
                    failure keeping this label would cause is NOT the same for
                    all three: see `EXTENSION_DRAWN_FIELD_TYPES` above for the
                    reference control's un-nameable `role="combobox"` div, for
                    Duration's doubled native `for`/`id` accessible name, and for
                    Currency's purely visual duplicate. The label is not lost: it
                    moves into whichever branch of
                    `CustomFieldExtensionControl` actually renders. */}
                {field.type !== "switch" &&
                  field.type !== "checkbox" &&
                  !EXTENSION_DRAWN_FIELD_TYPES.has(field.type) && (
                    <div className="flex items-center gap-1">
                      <Label
                        htmlFor={field.name}
                        className={cn(
                          getLabelClasses(),
                          "text-start",
                          invalid && "text-nx-danger",
                          fieldDisabled && "text-nx-ink-3",
                        )}
                      >
                        {field.label}
                      </Label>
                      {isFieldRequired(field, formData) && (
                        <span className="text-sm font-medium text-nx-danger" aria-hidden="true">
                          *
                        </span>
                      )}
                    </div>
                  )}
                {field.type === "select" ? (
                  <GenericSelect
                    id={field.name}
                    // Task 7b a11y fix (Wave 2 Step 2.2, T1): the trigger is a
                    // role="combobox" div, not a labelable HTML element, so
                    // the <Label htmlFor> above computes NO accessible name
                    // for it. Same `label ?? name` fallback as
                    // renderCustomFieldControl.tsx's Select branch.
                    aria-label={field.label ?? field.name}
                    invalid={invalid}
                    required={isFieldRequired(field, formData)}
                    describedBy={describedBy}
                    // `loading` reached only the searchable branch, so a plain
                    // select waiting on its options rendered as an empty list
                    // rather than as loading.
                    loading={field.loading}
                    type="single"
                    options={
                      field.options?.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        disabled: opt.disabled,
                      })) || []
                    }
                    value={formData[field.name] ?? ""}
                    onValueChange={(value: string | string[]) =>
                      handleChange(field.name, typeof value === "string" ? value : value[0])
                    }
                    placeholder={field.placeholder}
                    disabled={inert}
                    className={getInputClasses(getInputHeight())}
                  />
                ) : field.type === "grouped-select" ? (
                  <GroupedCombobox
                    id={field.name}
                    aria-label={field.label ?? field.name}
                    invalid={invalid}
                    describedBy={describedBy}
                    loading={field.loading}
                    options={
                      field.options?.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        disabled: opt.disabled,
                        groupKey: opt.groupKey ?? "default",
                        groupLabel: opt.groupLabel ?? "",
                        displayPrefix: opt.displayPrefix,
                        pathSegments: opt.pathSegments,
                        route: opt.route,
                        isUnavailable: opt.isUnavailable,
                      })) || []
                    }
                    value={formData[field.name] ?? ""}
                    onValueChange={(value) => handleChange(field.name, value)}
                    placeholder={field.placeholder}
                    searchPlaceholder={field.searchPlaceholder}
                    emptyText={field.noResultsText}
                    disabled={inert}
                    className={getInputClasses(getInputHeight())}
                  />
                ) : field.type === "searchable-select" || field.type === "server-select" ? (
                  <GenericSelect
                    id={field.name}
                    aria-label={field.label ?? field.name}
                    invalid={invalid}
                    required={isFieldRequired(field, formData)}
                    describedBy={describedBy}
                    type="searchable"
                    options={
                      field.options?.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        disabled: opt.disabled,
                      })) || []
                    }
                    value={formData[field.name] ?? ""}
                    onValueChange={(value: string | string[]) =>
                      handleChange(field.name, typeof value === "string" ? value : value[0])
                    }
                    placeholder={field.placeholder}
                    searchPlaceholder={field.searchPlaceholder}
                    searchType={field.searchType || "client"}
                    onServerSearch={
                      field.onServerSearch
                        ? async (query: string) => {
                            const results = await field.onServerSearch!(query);
                            return results.map((r) => ({
                              value: r.value,
                              label: r.label,
                            }));
                          }
                        : undefined
                    }
                    searchEndpoint={field.searchEndpoint}
                    debounceMs={field.debounceMs}
                    loading={field.loading}
                    noResultsText={field.noResultsText}
                    searchingText={field.searchingText}
                    disabled={inert}
                    className={getInputClasses(getInputHeight())}
                    // Stable key to avoid remounting (which closes dropdown) on each selection
                    key={`searchable-select-${field.name}`}
                  />
                ) : field.type === "multi-select" ? (
                  <GenericSelect
                    id={field.name}
                    aria-label={field.label ?? field.name}
                    invalid={invalid}
                    required={isFieldRequired(field, formData)}
                    describedBy={describedBy}
                    loading={field.loading}
                    type="multi"
                    options={
                      field.options?.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        uniqueKey: opt.uniqueKey,
                      })) || []
                    }
                    value={formData[field.name] || []}
                    onValueChange={(value: string | string[]) => handleChange(field.name, value)}
                    placeholder={field.placeholder}
                    searchPlaceholder={field.searchPlaceholder}
                    searchType={field.searchType}
                    onServerSearch={
                      field.onServerSearch
                        ? async (query: string) => {
                            const results = await field.onServerSearch!(query);
                            return results.map((r) => ({
                              value: r.value,
                              label: r.label,
                              uniqueKey: r.uniqueKey,
                            }));
                          }
                        : undefined
                    }
                    searchEndpoint={field.searchEndpoint}
                    debounceMs={field.debounceMs}
                    allowClear={field.allowClear}
                    noResultsText={field.noResultsText}
                    searchingText={field.searchingText}
                    maxSelectedDisplay={3}
                    disabled={inert}
                    className={getInputClasses(getInputHeight())}
                    // Stable key to avoid remounting (which closes dropdown) on each selection
                    key={`multi-select-${field.name}`}
                  />
                ) : field.type === "tree" ? (
                  <GenericSelect
                    id={field.name}
                    aria-label={field.label ?? field.name}
                    invalid={invalid}
                    required={isFieldRequired(field, formData)}
                    describedBy={describedBy}
                    loading={field.loading}
                    type="tree"
                    treeData={field.treeData || []}
                    value={formData[field.name] ?? ""}
                    onValueChange={(value: string | string[]) =>
                      handleChange(field.name, typeof value === "string" ? value : value[0])
                    }
                    placeholder={field.placeholder}
                    searchPlaceholder={field.searchPlaceholder}
                    disabled={inert}
                    className={getInputClasses(getInputHeight())}
                  />
                ) : EXTENSION_DRAWN_FIELD_TYPES.has(field.type) ? (
                  // The whole field, label included, comes from the CustomFields
                  // module through the extension registry — or, when no module is
                  // registered, from the explicit inert state
                  // `CustomFieldExtensionControl` renders instead. What must never
                  // happen here is falling through to the text `<Input>` below.
                  //
                  // `formData[field.name]` is passed RAW, with no `?? ""`
                  // normalisation: the fallthrough's `?? ""` is precisely what
                  // turned an absent object value into an empty string the server
                  // then refused. Absent stays `undefined`, and the control decides
                  // what "no value" means for its own type — which for Currency is
                  // `null` (both pieces blank) and for Duration is `""`, two
                  // different answers that only the controls can give.
                  <CustomFieldExtensionControl
                    field={field}
                    value={formData[field.name]}
                    onChange={(next) => handleChange(field.name, next)}
                    disabled={inert}
                    invalid={invalid}
                    describedBy={describedBy}
                  />
                ) : field.type === "bilingual-options" ? (
                  <BilingualOptionsEditor
                    id={field.name}
                    value={formData[field.name] ?? ""}
                    valueAr={field.pairedName ? (formData[field.pairedName] ?? "") : ""}
                    // Writes BOTH halves in one update. handleChange merges an object returned by
                    // the field's own onChange, so the paired key travels with the primary one and
                    // the two lists can never be persisted out of step.
                    onChange={(next) =>
                      handleChange(
                        field.name,
                        next.en,
                        field.pairedName ? { [field.pairedName]: next.ar } : undefined,
                      )
                    }
                    disabled={fieldDisabled || inert}
                    readOnly={readOnly}
                    labelEn={field.placeholder ?? tr("language.english", "English")}
                    labelAr={field.searchPlaceholder ?? tr("language.arabic", "Arabic")}
                    addLabel={
                      field.addLabel ?? tr("components.bilingualOptions.addOption", "Add option")
                    }
                    removeLabel={field.removeLabel ?? tr("common.remove", "Remove")}
                    emptyHint={field.emptyHint ?? ""}
                  />
                ) : field.type === "phone" || field.type === "tel" ? (
                  <PhoneInput
                    id={field.name}
                    value={formData[field.name] ?? ""}
                    onChange={(value) => handleChange(field.name, value)}
                    placeholder={field.placeholder}
                    disabled={inert}
                    required={isFieldRequired(field, formData)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    defaultCountry={field.defaultCountry as any}
                    error={errors[field.name]}
                    className={cn(getInputHeight(), "text-start")}
                  />
                ) : field.type === "textarea" ? (
                  <Textarea
                    id={field.name}
                    value={formData[field.name] ?? ""}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    required={isFieldRequired(field, formData)}
                    className={cn(
                      getInputClasses("min-h-20"),
                      "text-start",
                      invalid && "border-nx-danger",
                    )}
                    placeholder={field.placeholder}
                    rows={field.rows || 4}
                    disabled={fieldDisabled}
                    readOnly={readOnly}
                    minLength={field.minLength}
                    maxLength={field.maxLength}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    dir={direction}
                  />
                ) : field.type === "richtext" ? (
                  <RichTextEditor
                    id={field.name}
                    ariaLabel={field.label ?? field.name}
                    ariaDescribedBy={describedBy}
                    ariaInvalid={invalid || undefined}
                    error={invalid}
                    value={formData[field.name] ?? ""}
                    onChange={(value) => handleChange(field.name, value)}
                    placeholder={field.placeholder}
                    // TipTap editor exposes readOnly (not disabled); honour both the
                    // per-field flag and the form-level read-only mode
                    readOnly={fieldDisabled || readOnly}
                    // px string — the editor feeds this into a CSS custom property
                    minHeight={field.rows ? `${field.rows * 20}px` : "200px"}
                    className="text-start"
                  />
                ) : field.type === "switch" ? (
                  // A switch labels itself on the row; the hint lands in the
                  // shared row below, like every other field type.
                  <div className="flex items-center justify-between gap-3">
                    <Label
                      htmlFor={field.name}
                      className={cn(
                        "text-start",
                        invalid && "text-nx-danger",
                        fieldDisabled && "text-nx-ink-3",
                      )}
                    >
                      {field.label}
                      {isFieldRequired(field, formData) && (
                        <span className="ms-1 text-nx-danger" aria-hidden="true">
                          *
                        </span>
                      )}
                    </Label>
                    <Switch
                      id={field.name}
                      checked={formData[field.name] || false}
                      onCheckedChange={(checked) => handleChange(field.name, checked)}
                      disabled={fieldDisabled}
                      readOnly={readOnly}
                      aria-required={isFieldRequired(field, formData) || undefined}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                    />
                  </div>
                ) : field.type === "checkbox" ? (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id={field.name}
                      checked={formData[field.name] || false}
                      onCheckedChange={(checked) => handleChange(field.name, checked)}
                      disabled={inert}
                      design={settings.checkboxStyle}
                      aria-required={isFieldRequired(field, formData) || undefined}
                      aria-describedby={describedBy}
                      aria-invalid={invalid || undefined}
                    />
                    <Label
                      htmlFor={field.name}
                      className={cn(
                        "cursor-pointer text-start",
                        inert && "cursor-not-allowed text-nx-ink-3",
                        invalid && "text-nx-danger",
                      )}
                    >
                      {field.label}
                      {isFieldRequired(field, formData) && (
                        <span className="ms-1 text-nx-danger" aria-hidden="true">
                          *
                        </span>
                      )}
                    </Label>
                  </div>
                ) : field.type === "radio" ? (
                  <RadioGroup
                    id={field.name}
                    aria-label={field.label ?? field.name}
                    value={formData[field.name] ?? ""}
                    onValueChange={(value) => handleChange(field.name, value)}
                    disabled={inert}
                    design={settings.radioStyle}
                    aria-required={isFieldRequired(field, formData) || undefined}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                  >
                    {field.options?.map((option) => (
                      <div key={option.value} className="flex items-center gap-2">
                        <RadioGroupItem
                          value={option.value}
                          id={`${field.name}-${option.value}`}
                          design={settings.radioStyle}
                        />
                        <Label
                          htmlFor={`${field.name}-${option.value}`}
                          className="cursor-pointer text-start"
                        >
                          {option.label}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                ) : field.type === "slider" || field.type === "range" ? (
                  <div className="space-y-2">
                    <Slider
                      aria-label={field.label ?? field.name}
                      aria-valuetext={String(formData[field.name] ?? field.min ?? 0)}
                      value={[formData[field.name] ?? field.min ?? 0]}
                      onValueChange={(value) => handleChange(field.name, value[0])}
                      min={Number(field.min) || 0}
                      max={Number(field.max) || 100}
                      step={Number(field.step) || 1}
                      disabled={inert}
                      className="w-full"
                      aria-describedby={describedBy}
                    />
                    {/* the read-out is data: tertiary ink, tabular figures so
                        the number stops jittering as it counts */}
                    <div className="flex items-baseline justify-between text-xs text-nx-ink-3">
                      <span>{t("common.value")}</span>
                      <span className="font-medium tabular-nums text-nx-ink-2">
                        {formData[field.name] ?? field.min ?? 0}
                      </span>
                    </div>
                  </div>
                ) : field.type === "date" ||
                  field.type === "datetime" ||
                  field.type === "datetime-local" ||
                  field.type === "time" ||
                  field.type === "month" ||
                  field.type === "week" ? (
                  <DatePicker
                    id={field.name}
                    type={field.type === "datetime" ? "datetime-local" : (field.type as any)}
                    value={formData[field.name] ?? ""}
                    onChange={(value) => handleChange(field.name, value)}
                    required={isFieldRequired(field, formData)}
                    aria-label={field.label ?? field.name}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className={cn(
                      getInputClasses(getInputHeight()),
                      invalid &&
                        "[&_[role=combobox]]:border-nx-danger [&_[role=combobox]]:focus-visible:shadow-[inset_0_0_0_1px_var(--nx-danger),0_0_0_3px_color-mix(in_srgb,var(--nx-danger)_18%,transparent)]",
                    )}
                    placeholder={field.placeholder}
                    disabled={inert}
                  />
                ) : field.type === "image" ? (
                  <ImageUploader
                    id={field.name}
                    value={formData[field.name] ?? ""}
                    onChange={(base64) => handleChange(field.name, base64)}
                    onRemove={() => handleChange(field.name, "")}
                    placeholder={field.placeholder}
                    required={isFieldRequired(field, formData)}
                    disabled={inert}
                    aria-label={field.label ?? field.name}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className={cn(
                      getInputClasses(getInputHeight()),
                      invalid && "ring-1 ring-nx-danger rounded-nx-control",
                    )}
                    accept={field.accept || "image/*"}
                    maxSize={field.maxSize}
                    showPreview={field.showPreview !== false}
                    aspectRatio={field.aspectRatio}
                  />
                ) : field.type === "file" ? (
                  <Input
                    id={field.name}
                    type="file"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (field.multiple) {
                        handleChange(field.name, files ? Array.from(files) : []);
                      } else {
                        handleChange(field.name, files?.[0] || null);
                      }
                    }}
                    required={isFieldRequired(field, formData)}
                    className={cn(
                      getInputClasses(getInputHeight()),
                      "text-start",
                      invalid && "border-nx-danger",
                    )}
                    accept={field.accept}
                    multiple={field.multiple}
                    disabled={inert}
                    aria-required={isFieldRequired(field, formData) || undefined}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    dir={direction}
                  />
                ) : field.type === "password" && field.passwordPolicy !== undefined ? (
                  <div className="relative w-full">
                    <PasswordWithPolicyField
                      id={field.name}
                      value={formData[field.name] ?? ""}
                      onValueChange={(val) => handleChange(field.name, val)}
                      policy={field.passwordPolicy}
                      policyLoading={field.passwordPolicyLoading}
                      policyError={field.passwordPolicyError}
                      onRetryPolicy={field.onRetryPasswordPolicy}
                      required={isFieldRequired(field, formData)}
                      className={cn(
                        getInputClasses(getInputHeight()),
                        "text-start",
                        invalid && "border-nx-danger",
                      )}
                      placeholder={field.placeholder}
                      disabled={fieldDisabled}
                      readOnly={readOnly}
                      autoComplete={field.autoComplete ?? "new-password"}
                      aria-describedby={describedBy}
                      aria-invalid={invalid || undefined}
                      alwaysShowChecklist={
                        Boolean(formData[field.name]) ||
                        Boolean(field.passwordPolicyLoading) ||
                        Boolean(field.passwordPolicyError)
                      }
                      showStrengthBar={true}
                      surface="nexus"
                      t={t}
                    />
                  </div>
                ) : field.type === "password" ? (
                  <div className="relative w-full">
                    <PasswordInput
                      id={field.name}
                      value={formData[field.name] ?? ""}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      required={isFieldRequired(field, formData)}
                      className={cn(
                        getInputClasses(getInputHeight()),
                        "text-start",
                        invalid && "border-nx-danger",
                      )}
                      placeholder={field.placeholder}
                      disabled={fieldDisabled}
                      readOnly={readOnly}
                      autoComplete={field.autoComplete ?? "new-password"}
                      data-1p-ignore="true"
                      data-bwignore="true"
                      data-lpignore="true"
                      data-protonpass-ignore="true"
                      data-dashlane-ignore="true"
                      aria-describedby={describedBy}
                      aria-invalid={invalid || undefined}
                      showStrengthIndicator={true} // Enable for admin forms
                    />
                  </div>
                ) : (
                  <div className="relative w-full">
                    <Input
                      id={field.name}
                      type={field.type}
                      value={formData[field.name] ?? ""}
                      onChange={(e) => handleChange(field.name, e.target.value)}
                      required={isFieldRequired(field, formData)}
                      className={cn(
                        getInputClasses(getInputHeight()),
                        "text-start",
                        invalid && "border-nx-danger",
                      )}
                      placeholder={field.placeholder}
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      pattern={field.pattern}
                      minLength={field.minLength}
                      maxLength={field.maxLength}
                      disabled={fieldDisabled}
                      readOnly={readOnly}
                      autoComplete={field.autoComplete ?? "off"}
                      data-1p-ignore="true"
                      data-bwignore="true"
                      data-lpignore="true"
                      data-protonpass-ignore="true"
                      data-dashlane-ignore="true"
                      aria-describedby={describedBy}
                      aria-invalid={invalid || undefined}
                      dir={direction}
                    />
                  </div>
                )}

                {/* Hint and error share one row with the character counter, so
                    the block never jumps as messages come and go. The hint is
                    always available (it used to render for switches only); the
                    error replaces it when the field goes invalid. */}
                {(field.description || errors[field.name] || counted) && (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {errors[field.name] ? (
                        <p
                          id={errorId}
                          className="flex items-center gap-1.5 text-xs font-medium text-nx-danger"
                        >
                          <AlertCircle
                            className="h-3.5 w-3.5 shrink-0 text-nx-danger"
                            aria-hidden="true"
                          />
                          <span>{errors[field.name]}</span>
                        </p>
                      ) : field.description ? (
                        <p id={hintId} className="text-xs leading-relaxed text-nx-ink-2">
                          {field.description}
                        </p>
                      ) : null}
                    </div>
                    {counted && (
                      <span className="shrink-0 text-xs tabular-nums text-nx-ink-3">
                        {(formData[field.name] ?? "").length}/{field.maxLength}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          });

          // Position-based key: a legacy flat form is always one group ("flat:0"),
          // so reconciliation stays identical to the pre-section render
          const groupKey = `${group.section ?? "flat"}:${groupIndex}`;

          // Absent section and colSpan = exactly the legacy flat single-column flow
          if (!group.section && !gridded) {
            return <React.Fragment key={groupKey}>{renderedFields}</React.Fragment>;
          }

          return (
            <section key={groupKey} className="space-y-3">
              {group.section && (
                <h3 className="border-b border-nx-line pb-2 text-sm font-medium text-nx-ink">
                  {sectionHeading(group, t)}
                </h3>
              )}
              <div
                className={
                  gridded
                    ? cn("grid grid-cols-1 items-start sm:grid-cols-2", getGridGap())
                    : getFormSpacing()
                }
              >
                {renderedFields}
              </div>
            </section>
          );
        })}

        {serverError && (
          <div role="alert" className="pt-2">
            <ErrorMessage message={serverError} size="sm" />
          </div>
        )}

        <Separator />

        {/* Actions read in DOM order (cancel, then save) and the row is
            reversed once so the primary always lands on the inline END — no
            per-direction order forks, and no gradient on the submit: Button
            owns its own paint. */}
        {!readOnly && (
          <div
            className={cn(
              "flex flex-col-reverse sm:flex-row sm:justify-end",
              getGridGap(),
              getSeparatorSpacing(),
            )}
          >
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className={getInputHeight()}
              disabled={loading || isLoading}
              size={getButtonSize()}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              loading={loading || isLoading}
              disabled={submitDisabled || loading || isLoading}
              className={getInputHeight()}
              size={getButtonSize()}
            >
              {t("common.save")}
            </Button>
          </div>
        )}
        {readOnly && (
          <div className={cn("flex justify-center", getSeparatorSpacing())}>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className={getInputHeight()}
              size={getButtonSize()}
            >
              {t("common.close")}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
