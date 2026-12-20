import { type ValidationResult, VALIDATION_ERROR_CODES, type ValidationRule } from "./engine";

/**
 * Number validation
 */
export function number(message: string = "Please enter a valid number"): ValidationRule {
  return (value: any): ValidationResult => {
    if (value !== null && value !== undefined && value !== "" && isNaN(Number(value))) {
      return {
        isValid: false,
        message,
        errorCode: VALIDATION_ERROR_CODES.INVALID_NUMBER,
      };
    }
    return { isValid: true };
  };
}

/**
 * Minimum number validation
 */
export function minNumber(min: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    const num = Number(value);
    if (!isNaN(num) && num < min) {
      return {
        isValid: false,
        message: message || `Must be at least ${min}`,
        errorCode: VALIDATION_ERROR_CODES.NUMBER_TOO_SMALL,
      };
    }
    return { isValid: true };
  };
}

/**
 * Maximum number validation
 */
export function maxNumber(max: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    const num = Number(value);
    if (!isNaN(num) && num > max) {
      return {
        isValid: false,
        message: message || `Must be no more than ${max}`,
        errorCode: VALIDATION_ERROR_CODES.NUMBER_TOO_LARGE,
      };
    }
    return { isValid: true };
  };
}
