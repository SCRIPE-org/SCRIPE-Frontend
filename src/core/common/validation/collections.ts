import {
  type ValidationResult,
  VALIDATION_ERROR_CODES,
  validate,
  type ValidationRule,
} from "./engine";

/**
 * Data Integrity Validations
 */
export function uniqueInList(list: any[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    const count = list.filter((item) => item === value).length;
    if (count > 1) {
      return {
        isValid: false,
        message: message || "This value must be unique",
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function existsInList(list: any[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (!list.includes(value)) {
      return {
        isValid: false,
        message: message || "This value must exist in the allowed list",
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function notExistsInList(list: any[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (list.includes(value)) {
      return {
        isValid: false,
        message: message || "This value already exists",
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

/**
 * Conditional validation - only validate if condition is true
 */
export function conditional(
  condition: (value: any) => boolean,
  rule: ValidationRule,
): ValidationRule {
  return (value: any): ValidationResult => {
    if (condition(value)) {
      return rule(value);
    }
    return { isValid: true };
  };
}

/**
 * Array validation - validate each item in an array
 */
export function arrayOf(
  rules: ValidationRule[],
  message: string = "One or more items in the array are invalid",
): ValidationRule {
  return (value: any): ValidationResult => {
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i++) {
        const result = validate(value[i], rules);
        if (!result.isValid) {
          return {
            isValid: false,
            message: `${message} (item ${i + 1})`,
            errorCode: result.errorCode,
          };
        }
      }
    }
    return { isValid: true };
  };
}

/**
 * Object validation - validate properties of an object
 */
export function objectOf(
  validators: Record<string, ValidationRule[]>,
  message: string = "One or more object properties are invalid",
): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "object" && value !== null) {
      for (const [key, rules] of Object.entries(validators)) {
        const result = validate(value[key], rules);
        if (!result.isValid) {
          return {
            isValid: false,
            message: `${message} (${key})`,
            errorCode: result.errorCode,
          };
        }
      }
    }
    return { isValid: true };
  };
}
