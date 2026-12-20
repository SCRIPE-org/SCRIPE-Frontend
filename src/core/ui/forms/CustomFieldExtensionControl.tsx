import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import {
  getCustomFieldsExtension,
  type CustomFieldFormControlProps,
} from "@core/crud/customFieldsExtension";
import type { FieldConfig } from "./form-field-types";
import { isFieldRequired } from "./form-field-rules";
export const EXTENSION_DRAWN_FIELD_TYPES: ReadonlySet<FieldConfig["type"]> = new Set<
  FieldConfig["type"]
>(["entity-reference", "currency", "duration", "media-file", "media-image", "rich-text"]);
// Registered controls own their labels. The fallback uses core translations
// and keeps values out of the DOM because they may contain opaque record IDs.
export function CustomFieldExtensionControl({
  field,
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
}: CustomFieldFormControlProps) {
  const { t } = useI18n();
  // Read at render, not through a hook: this is a plain module-level variable
  // lookup (the same way buildCustomFieldColumn reads it), and registration
  // happens once from the app's composition root before any screen mounts.
  const FieldControl = getCustomFieldsExtension()?.FieldControl;

  if (FieldControl) {
    return (
      <FieldControl
        field={field}
        value={value}
        onChange={onChange}
        disabled={disabled}
        invalid={invalid}
        describedBy={describedBy}
      />
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={field.name} className="text-start">
        {field.label}
        {isFieldRequired(field) && (
          <span className="ms-1 text-nx-danger" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      <fieldset
        id={field.name}
        aria-label={field.label ?? field.name}
        aria-disabled="true"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        // Matches Input's own disabled skin (input.tsx: border-nx-line,
        // bg-nx-raised, text-nx-ink-3, no shadow) so it reads as a field that
        // is present but inoperable, not as a paragraph that lost its box.
        // Uses semantic <fieldset> (implicit `group` role) and keeps `aria-invalid`
        // per WAI-ARIA 1.2 §6.5 global states so required-field validation stays
        // screen-reader announced.
        className="flex min-h-10 w-full min-w-0 cursor-not-allowed items-center rounded-nx-control border border-nx-line bg-nx-raised px-3 py-2 text-sm text-nx-ink-3"
      >
        {t("errors.module.description", { module: t("errors.module.unnamed") })}
      </fieldset>
    </div>
  );
}
