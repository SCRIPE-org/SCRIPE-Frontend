import { EMAIL, USERNAME } from "./identifier-patterns";
import {
  type ValidationResult,
  VALIDATION_ERROR_CODES,
  type ValidationRule,
  pattern,
} from "./engine";
import { VALIDATION_PATTERNS } from "./patterns";

/**
 * Email validation
 */
export function email(message: string = "Please enter a valid email address"): ValidationRule {
  return pattern(EMAIL, message, VALIDATION_ERROR_CODES.INVALID_EMAIL);
}

/**
 * Phone number validation
 */
export function phone(message: string = "Please enter a valid phone number"): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string") {
      const cleanPhone = value.replace(/\s/g, "");
      if (!VALIDATION_PATTERNS.PHONE.test(cleanPhone)) {
        return {
          isValid: false,
          message,
          errorCode: VALIDATION_ERROR_CODES.INVALID_PHONE,
        };
      }
    }
    return { isValid: true };
  };
}

/**
 * Username validation
 */
export function username(
  message: string = "Username must be 3-30 characters long and contain only letters, numbers, underscores, and hyphens",
): ValidationRule {
  return pattern(USERNAME, message, VALIDATION_ERROR_CODES.INVALID_USERNAME);
}

/**
 * Email or Username validation — accepts either format.
 * Used for login forms where the identifier can be a username or email.
 */
export function emailOrUsername(
  message: string = "Please enter a valid username or email address",
): ValidationRule {
  return (value: any): ValidationResult => {
    if (value === null || value === undefined || value === "") {
      return { isValid: true }; // Let required() handle empty
    }
    const str = String(value).trim();
    // Accept if it matches either username pattern OR email pattern
    const isValidUsername = USERNAME.test(str);
    const isValidEmail = EMAIL.test(str);
    if (!isValidUsername && !isValidEmail) {
      return {
        isValid: false,
        message,
        errorCode: VALIDATION_ERROR_CODES.INVALID_FORMAT,
      };
    }
    return { isValid: true };
  };
}

/**
 * URL validation
 */
export function url(message: string = "Please enter a valid URL"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.URL, message, VALIDATION_ERROR_CODES.INVALID_URL);
}

/**
 * Name validation (for first name, last name, etc.)
 */
export function name(
  message: string = "Name can only contain letters, spaces, hyphens, and apostrophes",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Password strength validation
 */
export function passwordStrength(
  options: {
    minLength?: number;
    requireLowercase?: boolean;
    requireUppercase?: boolean;
    requireNumber?: boolean;
    requireSpecial?: boolean;
    customMessage?: string;
  } = {},
): ValidationRule {
  const {
    minLength: minLen = 6,
    requireLowercase = true,
    requireUppercase = true,
    requireNumber = true,
    requireSpecial = false,
    customMessage,
  } = options;

  return (value: any): ValidationResult => {
    if (typeof value !== "string") {
      return {
        isValid: false,
        message: customMessage || "Password must be a string",
        errorCode: VALIDATION_ERROR_CODES.INVALID_FORMAT,
      };
    }

    // Check minimum length
    if (value.length < minLen) {
      return {
        isValid: false,
        message: customMessage || `Password must be at least ${minLen} characters long`,
        errorCode: VALIDATION_ERROR_CODES.PASSWORD_TOO_SHORT,
      };
    }

    // Check lowercase requirement
    if (requireLowercase && !VALIDATION_PATTERNS.PASSWORD_LOWERCASE.test(value)) {
      return {
        isValid: false,
        message: customMessage || "Password must contain at least one lowercase letter",
        errorCode: VALIDATION_ERROR_CODES.PASSWORD_MISSING_LOWERCASE,
      };
    }

    // Check uppercase requirement
    if (requireUppercase && !VALIDATION_PATTERNS.PASSWORD_UPPERCASE.test(value)) {
      return {
        isValid: false,
        message: customMessage || "Password must contain at least one uppercase letter",
        errorCode: VALIDATION_ERROR_CODES.PASSWORD_MISSING_UPPERCASE,
      };
    }

    // Check number requirement
    if (requireNumber && !VALIDATION_PATTERNS.PASSWORD_NUMBER.test(value)) {
      return {
        isValid: false,
        message: customMessage || "Password must contain at least one number",
        errorCode: VALIDATION_ERROR_CODES.PASSWORD_MISSING_NUMBER,
      };
    }

    // Check special character requirement
    if (requireSpecial && !VALIDATION_PATTERNS.PASSWORD_SPECIAL.test(value)) {
      return {
        isValid: false,
        message: customMessage || "Password must contain at least one special character",
        errorCode: VALIDATION_ERROR_CODES.PASSWORD_MISSING_SPECIAL,
      };
    }

    return { isValid: true };
  };
}

/**
 * Password confirmation validation
 */
export function passwordConfirmation(
  password: string,
  message: string = "Passwords do not match",
): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string" && value !== password) {
      return {
        isValid: false,
        message,
        errorCode: VALIDATION_ERROR_CODES.PASSWORDS_DO_NOT_MATCH,
      };
    }
    return { isValid: true };
  };
}
