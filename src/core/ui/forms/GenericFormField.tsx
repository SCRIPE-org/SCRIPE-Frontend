import { Input } from "@core/ui/input";
import { cn } from "@core/common/utils";
import { Label } from "@core/ui/label";
import { BilingualOptionsEditor } from "@core/ui/forms/bilingual-options-editor";
import { useI18n } from "@core/providers/i18n-provider";
import { AlertCircle } from "lucide-react";
import type { FieldConfig } from "./form-field-types";
import { isFieldDisabled, isFieldRequired } from "./form-field-rules";
import {
  CustomFieldExtensionControl,
  EXTENSION_DRAWN_FIELD_TYPES,
} from "./CustomFieldExtensionControl";
import type { FormControlProps } from "./form-control-props";
import { FormChoiceControl } from "./FormChoiceControl";
import { FormSelectControl } from "./FormSelectControl";
import { FormTextControl } from "./FormTextControl";
import { FormMediaDateControl } from "./FormMediaDateControl";

interface FieldProps {
  field: FieldConfig;
  formData: Record<string, unknown>;
  error?: string;
  gridded: boolean;
  readOnly: boolean;
  fieldSpacing: string;
  inputHeight: string;
  handleChange: (name: string, value: unknown, extraKeys?: Record<string, unknown>) => void;
}
function BilingualControl({
  field,
  value,
  onChange,
  inert,
  readOnly,
  pairedValue,
}: FormControlProps & { pairedValue: string }) {
  const { t } = useI18n();
  const tr = (key: string, fallback: string) => {
    const result = t(key, { defaultValue: fallback });
    return result === key ? fallback : result;
  };
  return (
    <BilingualOptionsEditor
      id={field.name}
      value={value ?? ""}
      valueAr={pairedValue}
      // Writes BOTH halves in one update. handleChange merges an object returned by
      // the field's own onChange, so the paired key travels with the primary one and
      // the two lists can never be persisted out of step.
      onChange={(next) =>
        onChange(next.en, field.pairedName ? { [field.pairedName]: next.ar } : undefined)
      }
      disabled={inert}
      readOnly={readOnly}
      labelEn={field.placeholder ?? tr("language.english", "English")}
      labelAr={field.searchPlaceholder ?? tr("language.arabic", "Arabic")}
      addLabel={field.addLabel ?? tr("components.bilingualOptions.addOption", "Add option")}
      removeLabel={field.removeLabel ?? tr("common.remove", "Remove")}
      emptyHint={field.emptyHint ?? ""}
    />
  );
}
function renderControl(props: FormControlProps, error?: string, pairedValue = "") {
  const { field, value, onChange, inert, invalid, describedBy } = props;
  if (EXTENSION_DRAWN_FIELD_TYPES.has(field.type)) {
    // Preserve absent extension values as undefined.
    return (
      <CustomFieldExtensionControl
        field={field}
        value={value}
        onChange={(next) => onChange(next)}
        disabled={inert}
        invalid={invalid}
        describedBy={describedBy}
      />
    );
  }
  switch (field.type) {
    case "select":
    case "grouped-select":
    case "searchable-select":
    case "server-select":
    case "multi-select":
    case "tree":
      return <FormSelectControl {...props} />;
    case "switch":
    case "checkbox":
    case "radio":
    case "slider":
    case "range":
      return <FormChoiceControl {...props} />;
    case "date":
    case "datetime":
    case "datetime-local":
    case "time":
    case "month":
    case "week":
    case "image":
    case "file":
      return <FormMediaDateControl {...props} />;
    case "bilingual-options":
      return <BilingualControl {...props} pairedValue={pairedValue} />;
    default:
      return <FormTextControl {...props} error={error} />;
  }
}
export function GenericFormField({
  field,
  formData,
  error,
  gridded,
  readOnly,
  fieldSpacing,
  inputHeight,
  handleChange,
}: FieldProps) {
  const value: FormControlProps["value"] = formData[field.name];
  if (field.type === "hidden") return <Input type="hidden" name={field.name} value={value ?? ""} />;
  const required = isFieldRequired(field, formData);
  const hintId = field.description ? `${field.name}-hint` : undefined;
  const errorId = error ? `${field.name}-error` : undefined;
  // The error REPLACES the hint in the row below, so the description
  // points at whichever one is actually on screen — a dangling
  // aria-describedby is worse than none.
  const describedBy = errorId ?? hintId;
  const invalid = Boolean(error);
  // Read-only is NOT disabled: text fields stay focusable and
  // selectable so a value can be copied out of a view dialog, while
  // pickers and toggles (which have nothing to copy) go inert.
  const fieldDisabled = isFieldDisabled(field, formData);
  const inert = fieldDisabled || readOnly;
  // Boolean, not the number itself — a bare `maxLength &&` would
  // render a literal 0 into the form when a caller passes 0.
  const counted = Boolean(
    field.maxLength && (!field.type || field.type === "text" || field.type === "textarea"),
  );
  const control = {
    field,
    value,
    required,
    fieldDisabled,
    inert,
    readOnly,
    invalid,
    describedBy,
    inputHeight,
    onChange: (next: unknown, extra?: Record<string, unknown>) =>
      handleChange(field.name, next, extra),
  };
  return (
    <div
      data-field-name={field.name}
      className={cn("relative", fieldSpacing, gridded && field.colSpan === 2 && "sm:col-span-2")}
    >
      {field.type !== "switch" &&
        field.type !== "checkbox" &&
        !EXTENSION_DRAWN_FIELD_TYPES.has(field.type) && (
          <div className="flex items-center gap-1">
            <Label
              htmlFor={field.name}
              className={cn(
                "text-start",
                invalid && "text-nx-danger",
                fieldDisabled && "text-nx-ink-3",
              )}
            >
              {field.label}
            </Label>
            {required && (
              <span className="text-sm font-medium text-nx-danger" aria-hidden="true">
                *
              </span>
            )}
          </div>
        )}
      {renderControl(
        control,
        error,
        field.pairedName ? ((formData[field.pairedName] ?? "") as string) : "",
      )}
      {/* Hint and error share one row with the character counter, so
                    the block never jumps as messages come and go. The hint is
                    always available (it used to render for switches only); the
                    error replaces it when the field goes invalid. */}
      {(field.description || error || counted) && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {error ? (
              <p
                id={errorId}
                className="flex items-center gap-1.5 text-xs font-medium text-nx-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-nx-danger" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : field.description ? (
              <p id={hintId} className="text-xs leading-relaxed text-nx-ink-2">
                {field.description}
              </p>
            ) : null}
          </div>
          {counted && (
            <span className="shrink-0 text-xs tabular-nums text-nx-ink-3">
              {(value ?? "").length}/{field.maxLength}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
