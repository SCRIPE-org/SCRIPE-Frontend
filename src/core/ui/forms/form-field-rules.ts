import type { FieldConfig } from "./form-field-types";
/**
 * Determines whether a field is required, evaluating dynamic predicates against formData if provided.
 */
export function isFieldRequired(field: FieldConfig, formData?: Record<string, unknown>): boolean {
  if (typeof field.required === "function") {
    return Boolean(field.required(formData ?? {}));
  }
  return Boolean(field.required);
}

/**
 * Determines whether a field is disabled, evaluating dynamic predicates against formData if provided.
 */
export function isFieldDisabled(field: FieldConfig, formData?: Record<string, unknown>): boolean {
  if (typeof field.disabled === "function") {
    return Boolean(field.disabled(formData ?? {}));
  }
  return Boolean(field.disabled);
}

// Check presence only. The backend validates reference IDs and currency formats.
// Zero is valid for amounts and duration. Media uses the same references as entities.
const OBJECT_VALUED_EMPTINESS_CHECKS: Partial<
  Record<FieldConfig["type"], (value: object) => boolean>
> = {
  "entity-reference": referenceEnvelopeIsEmpty,

  currency: (value) => {
    const money = value as { amount?: unknown; currencyCode?: unknown };
    const amountMissing =
      money.amount === undefined ||
      money.amount === null ||
      (typeof money.amount === "string" && money.amount.trim() === "");
    const codeMissing = typeof money.currencyCode !== "string" || money.currencyCode.trim() === "";
    return amountMissing || codeMissing;
  },

  "media-file": referenceEnvelopeIsEmpty,
  "media-image": referenceEnvelopeIsEmpty,

  "rich-text": (value) => {
    const rich = value as { html?: unknown };
    return typeof rich.html !== "string" || rich.html.trim() === "";
  },
};

function referenceEnvelopeIsEmpty(value: object): boolean {
  const ref = value as { entityTypeKey?: unknown; entityId?: unknown };
  return (
    typeof ref.entityTypeKey !== "string" ||
    ref.entityTypeKey.trim() === "" ||
    typeof ref.entityId !== "string" ||
    ref.entityId.trim() === ""
  );
}
export function isRequiredFieldEmpty(field: FieldConfig, val: unknown): boolean {
  if (val === undefined || val === null || val === "") return true;
  if (typeof val === "string" && val.trim() === "") return true;
  if (Array.isArray(val)) return val.length === 0;

  const isEnvelopeEmpty = OBJECT_VALUED_EMPTINESS_CHECKS[field.type];
  if (isEnvelopeEmpty) {
    if (typeof val !== "object") return true;
    return isEnvelopeEmpty(val);
  }

  return false;
}
