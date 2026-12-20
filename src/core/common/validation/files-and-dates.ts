import { type ValidationResult, VALIDATION_ERROR_CODES, type ValidationRule } from "./engine";

/**
 * File type validation
 */
export function fileType(allowedTypes: string[], message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (value instanceof File) {
      if (!allowedTypes.includes(value.type)) {
        return {
          isValid: false,
          message: message || `File type must be one of: ${allowedTypes.join(", ")}`,
          errorCode: VALIDATION_ERROR_CODES.INVALID_FORMAT,
        };
      }
    }
    return { isValid: true };
  };
}

/**
 * File size validation
 */
export function fileSize(maxSizeInMB: number, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (value instanceof File) {
      const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
      if (value.size > maxSizeInBytes) {
        return {
          isValid: false,
          message: message || `File size must be less than ${maxSizeInMB}MB`,
          errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
        };
      }
    }
    return { isValid: true };
  };
}

/**
 * Image file validation
 */
export function imageFile(message: string = "Please select an image file"): ValidationRule {
  return fileType(
    [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "image/bmp",
      "image/webp",
      "image/svg+xml",
    ],
    message,
  );
}

/**
 * Document file validation
 */
export function documentFile(message: string = "Please select a document file"): ValidationRule {
  return fileType(
    [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
      "application/rtf",
    ],
    message,
  );
}

/**
 * Date validation
 */
export function date(message: string = "Please enter a valid date"): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string" && !isNaN(Date.parse(value))) {
      return { isValid: true };
    }
    return {
      isValid: false,
      message,
      errorCode: VALIDATION_ERROR_CODES.INVALID_FORMAT,
    };
  };
}

/**
 * Future date validation
 */
export function futureDate(message: string = "Date must be in the future"): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string") {
      const date = new Date(value);
      if (!isNaN(date.getTime()) && date > new Date()) {
        return { isValid: true };
      }
    }
    return {
      isValid: false,
      message,
      errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
    };
  };
}

/**
 * Past date validation
 */
export function pastDate(message: string = "Date must be in the past"): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string") {
      const date = new Date(value);
      if (!isNaN(date.getTime()) && date < new Date()) {
        return { isValid: true };
      }
    }
    return {
      isValid: false,
      message,
      errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
    };
  };
}

/**
 * Age validation
 */
export function age(minAge: number, maxAge: number = 120, message?: string): ValidationRule {
  return (value: any): ValidationResult => {
    if (typeof value === "string") {
      const birthDate = new Date(value);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      const actualAge =
        monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate()) ? age - 1 : age;

      if (actualAge >= minAge && actualAge <= maxAge) {
        return { isValid: true };
      }
    }
    return {
      isValid: false,
      message: message || `Age must be between ${minAge} and ${maxAge} years`,
      errorCode: VALIDATION_ERROR_CODES.CONSTRAINT_VIOLATION,
    };
  };
}
