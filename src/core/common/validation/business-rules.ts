import { type ValidationResult, VALIDATION_ERROR_CODES, type ValidationRule } from "./engine";

/**
 * Business Logic Validations
 */
export function businessRule(
  rule: (value: any, context?: any) => boolean,
  message: string,
  errorCode?: string,
): ValidationRule {
  return (value: any): ValidationResult => {
    if (!rule(value)) {
      return {
        isValid: false,
        message,
        errorCode: errorCode || VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function inventoryLevel(
  minLevel: number,
  maxLevel: number,
  message?: string,
): ValidationRule {
  return (value: any): ValidationResult => {
    const numValue = Number(value);
    if (isNaN(numValue) || numValue < minLevel || numValue > maxLevel) {
      return {
        isValid: false,
        message: message || `Inventory level must be between ${minLevel} and ${maxLevel}`,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function priceRange(minPrice: number, maxPrice: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    const numValue = Number(value);
    if (isNaN(numValue) || numValue < minPrice || numValue > maxPrice) {
      return {
        isValid: false,
        message: message || `Price must be between $${minPrice} and $${maxPrice}`,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function percentage(
  message: string = "Please enter a valid percentage (0-100)",
): ValidationRule {
  return (value: any): ValidationResult => {
    const numValue = Number(value);
    if (isNaN(numValue) || numValue < 0 || numValue > 100) {
      return {
        isValid: false,
        message,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function discountRate(
  message: string = "Please enter a valid discount rate (0-100%)",
): ValidationRule {
  return percentage(message);
}

export function taxRate(
  message: string = "Please enter a valid tax rate (0-100%)",
): ValidationRule {
  return percentage(message);
}

export function commissionRate(
  message: string = "Please enter a valid commission rate (0-100%)",
): ValidationRule {
  return percentage(message);
}

/**
 * Workflow Validations
 */
export function workflowStatus(allowedStatuses: string[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (!allowedStatuses.includes(value)) {
      return {
        isValid: false,
        message: message || `Status must be one of: ${allowedStatuses.join(", ")}`,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function priority(allowedPriorities: string[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (!allowedPriorities.includes(value)) {
      return {
        isValid: false,
        message: message || `Priority must be one of: ${allowedPriorities.join(", ")}`,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}

export function category(allowedCategories: string[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (!allowedCategories.includes(value)) {
      return {
        isValid: false,
        message: message || `Category must be one of: ${allowedCategories.join(", ")}`,
        errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
      };
    }
    return { isValid: true };
  };
}
