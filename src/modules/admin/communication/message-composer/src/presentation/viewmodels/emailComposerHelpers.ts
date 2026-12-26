import type { EmailRecipient } from "../../domain/entities/Email";
import type { SendManualEmailPayload } from "../../domain/entities/EmailRequests";
import type { VariableValuesMap } from "@core/ui/rich-text-editor/VariableValuesPanel";
import type { VariableDefinition } from "@core/ui/rich-text-editor/VariablePicker";

/** Maps frontend recipient kinds to canonical backend `RecipientType` wire strings. */
export const RECIPIENT_WIRE_TYPES = {
  user: "User",
  customerAccount: "CustomerAccount",
  custom: "Custom",
} satisfies Record<EmailRecipient["type"], SendManualEmailPayload["recipientType"]>;

/** Type guard verifying that a recipient carries a supported canonical wire type. */
export function isSupportedRecipientType(
  type: string,
): type is keyof typeof RECIPIENT_WIRE_TYPES {
  return Object.hasOwn(RECIPIENT_WIRE_TYPES, type);
}

/**
 * Resolve `{{ variableKey }}` and `{{ variableKey | "fallback" }}` patterns
 * using the provided values map. Unresolved variables use sample values or stay as-is.
 */
export function resolveTemplateVariables(
  text: string,
  values: VariableValuesMap,
  variables: VariableDefinition[],
): string {
  if (!text) return text;
  return text.replace(
    /\{\{\s*(\w+)(?:\s*\|\s*"([^"]*)")?\s*\}\}/g,
    (_match, key: string, fallback?: string) => {
      if (values[key]?.trim()) return values[key];
      if (fallback) return fallback;
      const def = variables.find((v) => v.key === key);
      if (def?.sample) return def.sample;
      return `{{${key}}}`;
    },
  );
}

/** Builds backend Scriban placeholder payload from entered values and sample defaults. */
export function buildTemplatePlaceholders(
  values: VariableValuesMap,
  variables: VariableDefinition[],
): Record<string, unknown> | undefined {
  const placeholders: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value?.trim()) {
      placeholders[key] = value;
    }
  }
  for (const varDef of variables) {
    if (!placeholders[varDef.key] && (varDef.sample || varDef.defaultValue)) {
      placeholders[varDef.key] = varDef.defaultValue || varDef.sample;
    }
  }
  return Object.keys(placeholders).length > 0 ? placeholders : undefined;
}
