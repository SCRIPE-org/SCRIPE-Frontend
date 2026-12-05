import { isValidPhoneNumber } from "react-phone-number-input";
import { en } from "@core/locales/en";
import { ar } from "@core/locales/ar";

export interface ValidationCheckResult {
  isValid: boolean;
  normalized?: string | null;
  errorKey?: string;
  errorEn?: string;
  errorAr?: string;
}

const ALLOWED_PHONE_CHARS = /^(\+|00)?[0-9\s\-().]+$/;
const EGYPT_GOV_CODES = new Set([
  "01",
  "02",
  "03",
  "04",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "21",
  "22",
  "23",
  "24",
  "25",
  "26",
  "27",
  "28",
  "29",
  "31",
  "32",
  "33",
  "34",
  "35",
  "88",
]);

function validateEgyptNationalDigits(
  nationalDigits: string,
  allowEgyptianLandline: boolean,
): ValidationCheckResult {
  if (nationalDigits.startsWith("01")) {
    if (nationalDigits.length !== 11) {
      return {
        isValid: false,
        errorKey: "validation.egyptPhone.egyptMobileLength",
        errorEn: en.validation.egyptPhone.egyptMobileLength,
        errorAr: ar.validation.egyptPhone.egyptMobileLength,
      };
    }
    const third = nationalDigits[2];
    if (third !== "0" && third !== "1" && third !== "2" && third !== "5") {
      return {
        isValid: false,
        errorKey: "validation.egyptPhone.egyptMobilePrefix",
        errorEn: en.validation.egyptPhone.egyptMobilePrefix,
        errorAr: ar.validation.egyptPhone.egyptMobilePrefix,
      };
    }
    return { isValid: true, normalized: `+20${nationalDigits.slice(1)}` };
  }

  if (!allowEgyptianLandline) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.egyptMobileLength",
      errorEn: en.validation.egyptPhone.egyptMobileLength,
      errorAr: ar.validation.egyptPhone.egyptMobileLength,
    };
  }

  if (
    nationalDigits.length >= 9 &&
    nationalDigits.length <= 10 &&
    nationalDigits[1] >= "2" &&
    nationalDigits[1] <= "9"
  ) {
    return { isValid: true, normalized: `+20${nationalDigits.slice(1)}` };
  }

  return {
    isValid: false,
    errorKey: "validation.egyptPhone.invalidEgyptFormat",
    errorEn: en.validation.egyptPhone.invalidEgyptFormat,
    errorAr: ar.validation.egyptPhone.invalidEgyptFormat,
  };
}

/**
 * Validates and normalizes phone numbers with Egypt (+20) defaults and E.164 international support.
 */
export function validateEgyptPhone(
  rawPhone: string | null | undefined,
  options?: { allowEgyptianLandline?: boolean },
): ValidationCheckResult {
  const allowEgyptianLandline = options?.allowEgyptianLandline ?? true;
  if (rawPhone === null || rawPhone === undefined || rawPhone === "") {
    return { isValid: true, normalized: null };
  }

  const trimmed = rawPhone.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.whitespace",
      errorEn: en.validation.egyptPhone.whitespace,
      errorAr: ar.validation.egyptPhone.whitespace,
    };
  }

  if (trimmed.length > 50 || !ALLOWED_PHONE_CHARS.test(trimmed)) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.allowedChars",
      errorEn: en.validation.egyptPhone.allowedChars,
      errorAr: ar.validation.egyptPhone.allowedChars,
    };
  }

  let hasPlus = trimmed.startsWith("+");
  const body = hasPlus ? trimmed.slice(1) : trimmed;
  if (body.includes("+")) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.invalidFormat",
      errorEn: en.validation.egyptPhone.invalidFormat,
      errorAr: ar.validation.egyptPhone.invalidFormat,
    };
  }

  let digits = body.replace(/\D/g, "");
  if (!digits) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.invalidFormat",
      errorEn: en.validation.egyptPhone.invalidFormat,
      errorAr: ar.validation.egyptPhone.invalidFormat,
    };
  }

  if (!hasPlus && digits.startsWith("00")) {
    digits = digits.slice(2);
    hasPlus = true;
  }

  if (hasPlus) {
    if (digits.length < 7 || digits.length > 15 || digits.startsWith("0")) {
      return {
        isValid: false,
        errorKey: "validation.egyptPhone.invalidInternational",
        errorEn: en.validation.egyptPhone.invalidInternational,
        errorAr: ar.validation.egyptPhone.invalidInternational,
      };
    }

    if (digits.startsWith("20")) {
      const rest = digits.slice(2);
      if (!rest || rest.startsWith("00")) {
        return {
          isValid: false,
          errorKey: "validation.egyptPhone.invalidEgyptFormat",
          errorEn: en.validation.egyptPhone.invalidEgyptFormat,
          errorAr: ar.validation.egyptPhone.invalidEgyptFormat,
        };
      }
      const national = rest.startsWith("0") ? rest : `0${rest}`;
      return validateEgyptNationalDigits(national, allowEgyptianLandline);
    }

    const e164 = `+${digits}`;
    if (!isValidPhoneNumber(e164) && (digits.length < 7 || digits.length > 15)) {
      return {
        isValid: false,
        errorKey: "validation.egyptPhone.invalidInternationalGeneric",
        errorEn: en.validation.egyptPhone.invalidInternationalGeneric,
        errorAr: ar.validation.egyptPhone.invalidInternationalGeneric,
      };
    }

    return { isValid: true, normalized: e164 };
  }

  if (digits.startsWith("20") && (digits.length === 11 || digits.length === 12)) {
    const rest = digits.slice(2);
    if (rest.startsWith("00")) {
      return {
        isValid: false,
        errorKey: "validation.egyptPhone.invalidEgyptFormat",
        errorEn: en.validation.egyptPhone.invalidEgyptFormat,
        errorAr: ar.validation.egyptPhone.invalidEgyptFormat,
      };
    }
    const national = rest.startsWith("0") ? rest : `0${rest}`;
    return validateEgyptNationalDigits(national, allowEgyptianLandline);
  }

  if (!digits.startsWith("0")) {
    return {
      isValid: false,
      errorKey: "validation.egyptPhone.egyptStartZero",
      errorEn: en.validation.egyptPhone.egyptStartZero,
      errorAr: ar.validation.egyptPhone.egyptStartZero,
    };
  }

  return validateEgyptNationalDigits(digits, allowEgyptianLandline);
}

/** Checks whether the nationality string represents Egypt or defaults to Egypt when empty. */
export function isEgyptianNationality(nationality: string | null | undefined): boolean {
  if (!nationality || !nationality.trim()) return true;
  const n = nationality.trim().toLowerCase();
  return (
    n === "egypt" ||
    n === "egyptian" ||
    n === "eg" ||
    n === "egy" ||
    nationality.trim() === "مصر" ||
    nationality.trim() === "مصري" ||
    nationality.trim() === "مصرية"
  );
}

/**
 * Validates Egyptian 14-digit National ID when nationality is Egyptian or unspecified.
 */
export function validateEgyptNationalId(
  rawNationalId: string | null | undefined,
  nationality?: string | null,
): ValidationCheckResult {
  if (rawNationalId === null || rawNationalId === undefined || rawNationalId === "") {
    return { isValid: true, normalized: null };
  }

  const trimmed = rawNationalId.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.whitespace",
      errorEn: en.validation.egyptNationalId.whitespace,
      errorAr: ar.validation.egyptNationalId.whitespace,
    };
  }

  if (trimmed.length > 50) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.maxLength",
      errorEn: en.validation.egyptNationalId.maxLength,
      errorAr: ar.validation.egyptNationalId.maxLength,
    };
  }

  if (!isEgyptianNationality(nationality)) {
    return { isValid: true, normalized: trimmed };
  }

  if (!/^\d{14}$/.test(trimmed)) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.length14",
      errorEn: en.validation.egyptNationalId.length14,
      errorAr: ar.validation.egyptNationalId.length14,
    };
  }

  const century = trimmed[0];
  if (century !== "2" && century !== "3") {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.centuryDigit",
      errorEn: en.validation.egyptNationalId.centuryDigit,
      errorAr: ar.validation.egyptNationalId.centuryDigit,
    };
  }

  const yy = Number(trimmed.slice(1, 3));
  const mm = Number(trimmed.slice(3, 5));
  const dd = Number(trimmed.slice(5, 7));
  const fullYear = (century === "2" ? 1900 : 2000) + yy;

  if (mm < 1 || mm > 12) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.invalidMonth",
      errorEn: en.validation.egyptNationalId.invalidMonth,
      errorAr: ar.validation.egyptNationalId.invalidMonth,
    };
  }

  const daysInMonth = new Date(Date.UTC(fullYear, mm, 0)).getUTCDate();
  if (dd < 1 || dd > daysInMonth) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.invalidDate",
      errorEn: en.validation.egyptNationalId.invalidDate,
      errorAr: ar.validation.egyptNationalId.invalidDate,
    };
  }

  const dobUtc = Date.UTC(fullYear, mm - 1, dd);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (dobUtc > todayUtc) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.futureDate",
      errorEn: en.validation.egyptNationalId.futureDate,
      errorAr: ar.validation.egyptNationalId.futureDate,
    };
  }

  const govCode = trimmed.slice(7, 9);
  if (!EGYPT_GOV_CODES.has(govCode)) {
    return {
      isValid: false,
      errorKey: "validation.egyptNationalId.invalidGovernorate",
      errorEn: en.validation.egyptNationalId.invalidGovernorate,
      errorAr: ar.validation.egyptNationalId.invalidGovernorate,
    };
  }

  return { isValid: true, normalized: trimmed };
}

const MONETARY_FORMAT_REGEX = /^-?\d+(?:\.\d+)?$/;
const MAX_MONETARY_AMOUNT = 999_999_999_999.99;

/**
 * Validates finite positive monetary amounts with at most 2 decimal places.
 */
export function validatePositiveMonetaryAmount(
  rawValue: string | number | null | undefined,
  options?: { allowEmpty?: boolean },
): ValidationCheckResult {
  const allowEmpty = options?.allowEmpty ?? false;
  if (rawValue === null || rawValue === undefined) {
    return allowEmpty
      ? { isValid: true, normalized: null }
      : {
          isValid: false,
          errorKey: "validation.monetary.positive",
          errorEn: en.validation.monetary.positive,
          errorAr: ar.validation.monetary.positive,
        };
  }

  const trimmed = String(rawValue).trim();
  if (!trimmed) {
    return allowEmpty
      ? { isValid: true, normalized: null }
      : {
          isValid: false,
          errorKey: "validation.monetary.positive",
          errorEn: en.validation.monetary.positive,
          errorAr: ar.validation.monetary.positive,
        };
  }

  if (!MONETARY_FORMAT_REGEX.test(trimmed)) {
    return {
      isValid: false,
      errorKey: "validation.monetary.positive",
      errorEn: en.validation.monetary.positive,
      errorAr: ar.validation.monetary.positive,
    };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      isValid: false,
      errorKey: "validation.monetary.positive",
      errorEn: en.validation.monetary.positive,
      errorAr: ar.validation.monetary.positive,
    };
  }

  const decimalParts = trimmed.split(".");
  if (decimalParts[1] && decimalParts[1].length > 2) {
    return {
      isValid: false,
      errorKey: "validation.monetary.maxDecimals",
      errorEn: en.validation.monetary.maxDecimals,
      errorAr: ar.validation.monetary.maxDecimals,
    };
  }

  if (numeric > MAX_MONETARY_AMOUNT) {
    return {
      isValid: false,
      errorKey: "validation.monetary.maxLimit",
      errorEn: en.validation.monetary.maxLimit,
      errorAr: ar.validation.monetary.maxLimit,
    };
  }

  return { isValid: true, normalized: String(numeric) };
}

/** Resolves a localized error string from a ValidationCheckResult (or translator callback). */
export function getValidationErrorText(
  res: ValidationCheckResult,
  language: string,
  t?: (key: string) => string,
): string {
  if (t && res.errorKey) {
    const translated = t(res.errorKey);
    if (translated && translated !== res.errorKey) return translated;
  }
  return language === "ar"
    ? res.errorAr || res.errorEn || ar.validation.patternMismatch
    : res.errorEn || en.validation.patternMismatch;
}

export const validateHrmsPhone = validateEgyptPhone;
export const validateHrmsNationalId = validateEgyptNationalId;
export type HrmsValidationResult = ValidationCheckResult;
