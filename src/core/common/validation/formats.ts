import { VALIDATION_ERROR_CODES, type ValidationRule, pattern } from "./engine";
import { VALIDATION_PATTERNS } from "./patterns";

/**
 * Credit card validation
 */
export function creditCard(
  message: string = "Please enter a valid credit card number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CREDIT_CARD, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * CVV validation
 */
export function cvv(message: string = "Please enter a valid CVV"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CVV, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Expiry date validation
 */
export function expiryDate(
  message: string = "Please enter a valid expiry date (MM/YY)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.EXPIRY_DATE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * ZIP code validation (US format)
 */
export function zipCodeUS(message: string = "Please enter a valid US ZIP code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.ZIP_CODE_US, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * ZIP code validation (Canadian format)
 */
export function zipCodeCA(
  message: string = "Please enter a valid Canadian postal code",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.ZIP_CODE_CA, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * SKU validation
 */
export function sku(
  message: string = "SKU must contain only uppercase letters, numbers, and hyphens",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.SKU, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * ISBN validation
 */
export function isbn(message: string = "Please enter a valid ISBN"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.ISBN, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * UPC validation
 */
export function upc(message: string = "Please enter a valid UPC code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.UPC, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * EAN validation
 */
export function ean(message: string = "Please enter a valid EAN code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.EAN, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Twitter handle validation
 */
export function twitterHandle(
  message: string = "Please enter a valid Twitter handle",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.TWITTER_HANDLE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

/**
 * Instagram handle validation
 */
export function instagramHandle(
  message: string = "Please enter a valid Instagram handle",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.INSTAGRAM_HANDLE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

/**
 * LinkedIn URL validation
 */
export function linkedinUrl(
  message: string = "Please enter a valid LinkedIn profile URL",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LINKEDIN_URL, message, VALIDATION_ERROR_CODES.INVALID_URL);
}

/**
 * Hex color validation
 */
export function hexColor(message: string = "Please enter a valid hex color code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.HEX_COLOR, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * RGB color validation
 */
export function rgbColor(message: string = "Please enter a valid RGB color value"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.RGB_COLOR, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * HSL color validation
 */
export function hslColor(message: string = "Please enter a valid HSL color value"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.HSL_COLOR, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * IP address validation
 */
export function ipAddress(message: string = "Please enter a valid IP address"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.IP_ADDRESS, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * MAC address validation
 */
export function macAddress(message: string = "Please enter a valid MAC address"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.MAC_ADDRESS, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Port number validation
 */
export function portNumber(
  message: string = "Please enter a valid port number (1-65535)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PORT_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Currency validation (USD format)
 */
export function currencyUSD(message: string = "Please enter a valid USD amount"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CURRENCY_USD, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Currency validation (EUR format)
 */
export function currencyEUR(message: string = "Please enter a valid EUR amount"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CURRENCY_EUR, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Time validation (12-hour format)
 */
export function time12H(
  message: string = "Please enter a valid time in 12-hour format (HH:MM AM/PM)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TIME_12H, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Time validation (24-hour format)
 */
export function time24H(
  message: string = "Please enter a valid time in 24-hour format (HH:MM)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TIME_24H, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Latitude validation
 */
export function latitude(
  message: string = "Please enter a valid latitude (-90 to 90)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LATITUDE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Longitude validation
 */
export function longitude(
  message: string = "Please enter a valid longitude (-180 to 180)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LONGITUDE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Semantic version validation
 */
export function semanticVersion(
  message: string = "Please enter a valid semantic version (e.g., 1.0.0)",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.SEMANTIC_VERSION,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}
