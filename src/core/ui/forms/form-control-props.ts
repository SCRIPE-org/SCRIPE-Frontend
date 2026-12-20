import type { FieldConfig } from "./form-field-types";
export interface FormControlProps {
  field: FieldConfig;
  value: FieldConfig["defaultValue"];
  onChange: (value: unknown, extraKeys?: Record<string, unknown>) => void;
  required: boolean;
  fieldDisabled: boolean;
  inert: boolean;
  readOnly: boolean;
  invalid: boolean;
  describedBy?: string;
  inputHeight: string;
}
