import { toDateInputValue, fromDateInputValue } from "@core/common/utils";
import type { FieldConfig } from "./form-field-types";

type Values = Record<string, unknown>;
const temporalTypes: ReadonlySet<FieldConfig["type"]> = new Set([
  "date",
  "datetime",
  "datetime-local",
  "time",
  "month",
  "week",
]);

function inputValue(field: FieldConfig, value: unknown) {
  if (!value || !temporalTypes.has(field.type)) return value;
  return typeof value === "string" || value instanceof Date ? toDateInputValue(value) : "";
}

export function initializeFormData(fields: readonly FieldConfig[], initial: Values) {
  const data = { ...initial };
  for (const field of fields) {
    const value = data[field.name] === undefined ? field.defaultValue : data[field.name];
    if (value !== undefined) data[field.name] = inputValue(field, value);
  }
  return data;
}

// Fields can appear after mount. Preserve edits, including explicit nulls,
// and allocate a new record only when a missing value can be supplied.
export function withFieldDefaults(
  fields: readonly FieldConfig[],
  current: Values,
  initial: Values,
) {
  let data = current;
  for (const field of fields) {
    if (data[field.name] !== undefined) continue;
    const value = field.defaultValue === undefined ? initial[field.name] : field.defaultValue;
    if (value === undefined) continue;
    if (data === current) data = { ...current };
    data[field.name] = inputValue(field, value);
  }
  return data;
}

export function toSubmitData(fields: readonly FieldConfig[], values: Values) {
  const data = { ...values };
  for (const { name, type } of fields) {
    const raw = data[name];
    if (temporalTypes.has(type)) {
      const converted = typeof raw === "string" && raw.trim() ? fromDateInputValue(raw) : "";
      if (converted?.trim()) data[name] = converted;
      else delete data[name];
    } else if (type === "number" && raw !== "" && raw !== null && raw !== undefined) {
      const number = Number(raw);
      if (!Number.isNaN(number)) data[name] = number;
    }
  }
  return data;
}
