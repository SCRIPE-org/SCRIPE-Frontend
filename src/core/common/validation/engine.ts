/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  message?: string;
  errorCode?: string;
}

/**
 * Common validation error codes
 */
export const VALIDATION_ERROR_CODES = {
  REQUIRED_FIELD: "VALIDATION_REQUIRED_FIELD",
  INVALID_FORMAT: "VALIDATION_INVALID_FORMAT",
  CONSTRAINT_VIOLATION: "VALIDATION_CONSTRAINT_VIOLATION",
  PASSWORD_TOO_SHORT: "VALIDATION_PASSWORD_TOO_SHORT",
  PASSWORD_MISSING_LOWERCASE: "VALIDATION_PASSWORD_MISSING_LOWERCASE",
  PASSWORD_MISSING_UPPERCASE: "VALIDATION_PASSWORD_MISSING_UPPERCASE",
  PASSWORD_MISSING_NUMBER: "VALIDATION_PASSWORD_MISSING_NUMBER",
  PASSWORD_MISSING_SPECIAL: "VALIDATION_PASSWORD_MISSING_SPECIAL",
  PASSWORDS_DO_NOT_MATCH: "VALIDATION_PASSWORDS_DO_NOT_MATCH",
  INVALID_EMAIL: "VALIDATION_INVALID_EMAIL",
  INVALID_PHONE: "VALIDATION_INVALID_PHONE",
  INVALID_USERNAME: "VALIDATION_INVALID_USERNAME",
  INVALID_URL: "VALIDATION_INVALID_URL",
  TEXT_TOO_SHORT: "VALIDATION_TEXT_TOO_SHORT",
  TEXT_TOO_LONG: "VALIDATION_TEXT_TOO_LONG",
  INVALID_NUMBER: "VALIDATION_INVALID_NUMBER",
  NUMBER_TOO_SMALL: "VALIDATION_NUMBER_TOO_SMALL",
  NUMBER_TOO_LARGE: "VALIDATION_NUMBER_TOO_LARGE",
} as const;

/**
 * Generic validation function
 */
export function validate(value: any, rules: ValidationRule[]): ValidationResult {
  for (const rule of rules) {
    const result = rule(value);
    if (!result.isValid) {
      return result;
    }
  }
  return { isValid: true };
}

/**
 * Validation rule type
 */
export type ValidationRule = (value: any) => ValidationResult;

/**
 * Required field validation
 */
export function required(message: string = "This field is required"): ValidationRule {
  return (value: any): ValidationResult => {
    if (
      value === null ||
      value === undefined ||
      value === "" ||
      (typeof value === "string" && value.trim() === "")
    ) {
      return {
        isValid: false,
        message,
        errorCode: VALIDATION_ERROR_CODES.REQUIRED_FIELD,
      };
    }
    return { isValid: true };
  };
}

/**
 * Minimum length validation
 */
export function minLength(min: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string" && value.length < min) {
      return {
        isValid: false,
        message: message || `Must be at least ${min} characters long`,
        errorCode: VALIDATION_ERROR_CODES.TEXT_TOO_SHORT,
      };
    }
    return { isValid: true };
  };
}

/**
 * Maximum length validation
 */
export function maxLength(max: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string" && value.length > max) {
      return {
        isValid: false,
        message: message || `Must be no more than ${max} characters long`,
        errorCode: VALIDATION_ERROR_CODES.TEXT_TOO_LONG,
      };
    }
    return { isValid: true };
  };
}

/**
 * Pattern validation using regex
 */
export function pattern(regex: RegExp, message: string, errorCode?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string" && !regex.test(value)) {
      return {
        isValid: false,
        message,
        errorCode: errorCode || VALIDATION_ERROR_CODES.INVALID_FORMAT,
      };
    }
    return { isValid: true };
  };
}

/**
 * Custom validation function
 */
export function custom(
  validator: (value: any) => boolean,
  message: string,
  errorCode?: string,
): ValidationRule {
  return (value: any): ValidationResult => {
    if (!validator(value)) {
      return {
        isValid: false,
        message,
        errorCode: errorCode || VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

/**
 * Validate a form using predefined validation sets
 */
export function validateForm(
  formData: Record<string, any>,
  validationSet: Record<string, ValidationRule[]>,
): Record<string, ValidationResult> {
  const results: Record<string, ValidationResult> = {};

  for (const [fieldName, rules] of Object.entries(validationSet)) {
    results[fieldName] = validate(formData[fieldName], rules);
  }

  return results;
}

/**
 * Check if a form is valid
 */
export function isFormValid(validationResults: Record<string, ValidationResult>): boolean {
  return Object.values(validationResults).every((result) => result.isValid);
}

/**
 * Get all validation errors from a form
 */
export function getFormErrors(
  validationResults: Record<string, ValidationResult>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const [fieldName, result] of Object.entries(validationResults)) {
    if (!result.isValid && result.message) {
      errors[fieldName] = result.message;
    }
  }

  return errors;
}

/**
 * Get the first validation error from a form
 */
export function getFirstFormError(
  validationResults: Record<string, ValidationResult>,
): string | null {
  for (const result of Object.values(validationResults)) {
    if (!result.isValid && result.message) {
      return result.message;
    }
  }
  return null;
}
