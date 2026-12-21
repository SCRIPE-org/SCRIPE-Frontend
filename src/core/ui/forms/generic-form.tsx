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

import { Separator } from "@core/ui/separator";
import { ErrorMessage } from "@core/ui/error-message";

import { useSettings } from "@core/providers/settings-provider";
import { groupFormFields, sectionHeading } from "./form-sections";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { useFormErrorFocus } from "./useFormErrorFocus";
import { initializeFormData, withFieldDefaults, toSubmitData } from "./form-values";

import { usePermissions } from "@core/providers/permission-provider";

import { AlertCircle } from "lucide-react";
import { parseApiValidationError } from "@core/common/api-validation-error";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import type { FieldConfig } from "./form-field-types";
export type { FieldConfig, FieldOption } from "./form-field-types";
import { isFieldDisabled, isFieldRequired } from "./form-field-rules";
export { isFieldDisabled, isFieldRequired };
import { GenericFormField } from "./GenericFormField";
import { resolveFormLayout } from "./form-layout";
import { validateForm } from "./form-validation";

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
  onDirtyChange?: (isDirty: boolean) => void;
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
  onDirtyChange,
}: GenericFormProps) {
  const settings = useSettings();
  const { t, direction } = useI18n();
  const { hasPermission, hasAnyPermission } = usePermissions();

  const { formRef, focusFirstErrorField } = useFormErrorFocus();
  const [rawFormData, setFormData] = useState<Record<string, any>>(() =>
    initializeFormData(fields, initialValues),
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);
  /** Rejection from onSubmit. The form used to swallow these entirely. */
  const [serverError, setServerError] = useState<string | null>(null);

  const formData = withFieldDefaults(fields, rawFormData, initialValues);

  React.useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);
  const handleChange = (name: string, value: any, extraKeys?: Record<string, any>) => {
    setIsDirty(true);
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
      await onSubmit(toSubmitData(fields, formData));
      setIsDirty(false);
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

  const layout = resolveFormLayout({ spacingSize: settings.spacingSize });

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
    <div
      className={cn("w-full max-h-[70vh] overflow-y-auto", layout.container, "text-start")}
      dir={direction}
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className={layout.formSpacing}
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
          const renderedFields = group.fields.map((field) => (
            <GenericFormField
              key={field.name}
              field={field}
              formData={formData}
              error={errors[field.name]}
              gridded={gridded}
              readOnly={readOnly}
              fieldSpacing={layout.fieldSpacing}
              inputHeight={layout.inputHeight}
              handleChange={handleChange}
            />
          ));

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
                    ? cn("grid grid-cols-1 items-start sm:grid-cols-2", layout.gridGap)
                    : layout.formSpacing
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
              layout.gridGap,
              layout.separatorSpacing,
            )}
          >
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className={layout.inputHeight}
              disabled={loading || isLoading}
              size={layout.buttonSize}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              loading={loading || isLoading}
              disabled={submitDisabled || loading || isLoading}
              className={layout.inputHeight}
              size={layout.buttonSize}
            >
              {t("common.save")}
            </Button>
          </div>
        )}
        {readOnly && (
          <div className={cn("flex justify-center", layout.separatorSpacing)}>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className={layout.inputHeight}
              size={layout.buttonSize}
            >
              {t("common.close")}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
