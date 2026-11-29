import { isValidPhoneNumber } from "react-phone-number-input";

export interface HrmsValidationResult {
  isValid: boolean;
  normalized?: string | null;
  errorEn?: string;
  errorAr?: string;
}

const ALLOWED_PHONE_CHARS = /^(\+|00)?[0-9\s\-().]+$/;
const EGYPT_GOV_CODES = new Set([
  "01", "02", "03", "04",
  "11", "12", "13", "14", "15", "16", "17", "18", "19",
  "21", "22", "23", "24", "25", "26", "27", "28", "29",
  "31", "32", "33", "34", "35",
  "88",
]);

function validateEgyptNationalDigits(
  nationalDigits: string,
  allowEgyptianLandline: boolean
): HrmsValidationResult {
  if (nationalDigits.startsWith("01")) {
    if (nationalDigits.length !== 11) {
      return {
        isValid: false,
        errorEn: "Egyptian mobile numbers must be exactly 11 digits starting with 010, 011, 012, or 015.",
        errorAr: "يجب أن يتكون رقم المحمول المصري من 11 رقمًا ويبدأ بـ 010 أو 011 أو 012 أو 015.",
      };
    }
    const third = nationalDigits[2];
    if (third !== "0" && third !== "1" && third !== "2" && third !== "5") {
      return {
        isValid: false,
        errorEn: "Invalid Egyptian mobile prefix. Valid prefixes are 010, 011, 012, and 015.",
        errorAr: "مقدمة رقم المحمول المصري غير صالحة. المقدمات المعتمدة هي 010 و 011 و 012 و 015.",
      };
    }
    return { isValid: true, normalized: `+20${nationalDigits.slice(1)}` };
  }

  if (!allowEgyptianLandline) {
    return {
      isValid: false,
      errorEn: "Egyptian mobile numbers must be exactly 11 digits starting with 010, 011, 012, or 015.",
      errorAr: "يجب أن يتكون رقم المحمول المصري من 11 رقمًا ويبدأ بـ 010 أو 011 أو 012 أو 015.",
    };
  }

  // Egyptian landlines: 02 (10 digits), 03 (9 digits), or regional area codes 04x..09x (9-10 digits)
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
    errorEn: "Invalid Egyptian phone number format.",
    errorAr: "صيغة رقم الهاتف المصري غير صالحة.",
  };
}

/**
 * Country-aware phone validation & normalization with Egypt (+20) as default.
 */
export function validateHrmsPhone(
  rawPhone: string | null | undefined,
  options?: { allowEgyptianLandline?: boolean }
): HrmsValidationResult {
  const allowEgyptianLandline = options?.allowEgyptianLandline ?? true;
  if (rawPhone === null || rawPhone === undefined || rawPhone === "") {
    return { isValid: true, normalized: null };
  }

  const trimmed = rawPhone.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      errorEn: "Phone number cannot be empty whitespace.",
      errorAr: "لا يمكن أن يكون رقم الهاتف مسافات فارغة فقط.",
    };
  }

  if (trimmed.length > 50 || !ALLOWED_PHONE_CHARS.test(trimmed)) {
    return {
      isValid: false,
      errorEn: "Invalid phone number format. Only digits and phone symbols are allowed.",
      errorAr: "صيغة رقم الهاتف غير صالحة. يُسمح بالأرقام وعلامات التنسيق الهاتفية فقط.",
    };
  }

  let hasPlus = trimmed.startsWith("+");
  const body = hasPlus ? trimmed.slice(1) : trimmed;
  if (body.includes("+")) {
    return {
      isValid: false,
      errorEn: "Invalid phone number format.",
      errorAr: "صيغة رقم الهاتف غير صالحة.",
    };
  }

  let digits = body.replace(/\D/g, "");
  if (!digits) {
    return {
      isValid: false,
      errorEn: "Invalid phone number format.",
      errorAr: "صيغة رقم الهاتف غير صالحة.",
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
        errorEn: "Invalid international phone number. Must contain 7 to 15 digits with country code.",
        errorAr: "رقم الهاتف الدولي غير صالح. يجب أن يحتوي على 7 إلى 15 رقمًا مع رمز الدولة.",
      };
    }

    if (digits.startsWith("20")) {
      const rest = digits.slice(2);
      if (!rest || rest.startsWith("00")) {
        return {
          isValid: false,
          errorEn: "Invalid Egyptian phone number format.",
          errorAr: "صيغة رقم الهاتف المصري غير صالحة.",
        };
      }
      const national = rest.startsWith("0") ? rest : `0${rest}`;
      return validateEgyptNationalDigits(national, allowEgyptianLandline);
    }

    const e164 = `+${digits}`;
    if (!isValidPhoneNumber(e164) && (digits.length < 7 || digits.length > 15)) {
      return {
        isValid: false,
        errorEn: "Invalid international phone number.",
        errorAr: "رقم الهاتف الدولي غير صالح.",
      };
    }

    return { isValid: true, normalized: e164 };
  }

  if (digits.startsWith("20") && (digits.length === 11 || digits.length === 12)) {
    const rest = digits.slice(2);
    if (rest.startsWith("00")) {
      return {
        isValid: false,
        errorEn: "Invalid Egyptian phone number format.",
        errorAr: "صيغة رقم الهاتف المصري غير صالحة.",
      };
    }
    const national = rest.startsWith("0") ? rest : `0${rest}`;
    return validateEgyptNationalDigits(national, allowEgyptianLandline);
  }

  if (!digits.startsWith("0")) {
    return {
      isValid: false,
      errorEn: "Egyptian mobile numbers must be 11 digits starting with 010, 011, 012, or 015.",
      errorAr: "يجب أن يبدأ رقم المحمول المصري بـ 010 أو 011 أو 012 أو 015 ويتكون من 11 رقمًا.",
    };
  }

  return validateEgyptNationalDigits(digits, allowEgyptianLandline);
}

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
 * Validates Egyptian 14-digit National ID (only when nationality is Egyptian or unspecified).
 * Checks length, century digit (2 or 3), calendar DOB <= today, and approved governorate codes.
 */
export function validateHrmsNationalId(
  rawNationalId: string | null | undefined,
  nationality?: string | null
): HrmsValidationResult {
  if (rawNationalId === null || rawNationalId === undefined || rawNationalId === "") {
    return { isValid: true, normalized: null };
  }

  const trimmed = rawNationalId.trim();
  if (trimmed.length === 0) {
    return {
      isValid: false,
      errorEn: "National ID cannot be whitespace.",
      errorAr: "لا يمكن أن يتكون الرقم القومي من مسافات فقط.",
    };
  }

  if (trimmed.length > 50) {
    return {
      isValid: false,
      errorEn: "National ID cannot exceed 50 characters.",
      errorAr: "لا يمكن أن يتجاوز رقم الهوية 50 حرفًا.",
    };
  }

  if (!isEgyptianNationality(nationality)) {
    return { isValid: true, normalized: trimmed };
  }

  if (!/^\d{14}$/.test(trimmed)) {
    return {
      isValid: false,
      errorEn: "Egyptian National ID must be exactly 14 digits.",
      errorAr: "يجب أن يتكون الرقم القومي المصري من 14 رقمًا بالضبط.",
    };
  }

  const century = trimmed[0];
  if (century !== "2" && century !== "3") {
    return {
      isValid: false,
      errorEn: "Egyptian National ID must start with century digit 2 (1900s) or 3 (2000s).",
      errorAr: "يجب أن يبدأ الرقم القومي المصري برقم القرن 2 أو 3.",
    };
  }

  const yy = Number(trimmed.slice(1, 3));
  const mm = Number(trimmed.slice(3, 5));
  const dd = Number(trimmed.slice(5, 7));
  const fullYear = (century === "2" ? 1900 : 2000) + yy;

  if (mm < 1 || mm > 12) {
    return {
      isValid: false,
      errorEn: "Egyptian National ID contains an invalid birth month.",
      errorAr: "الرقم القومي المصري يحتوي على شهر ميلاد غير صالح.",
    };
  }

  const daysInMonth = new Date(Date.UTC(fullYear, mm, 0)).getUTCDate();
  if (dd < 1 || dd > daysInMonth) {
    return {
      isValid: false,
      errorEn: "Egyptian National ID contains an invalid calendar date of birth.",
      errorAr: "الرقم القومي المصري يحتوي على تاريخ ميلاد غير صحيح.",
    };
  }

  const dobUtc = Date.UTC(fullYear, mm - 1, dd);
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (dobUtc > todayUtc) {
    return {
      isValid: false,
      errorEn: "Egyptian National ID date of birth cannot be in the future.",
      errorAr: "لا يمكن أن يكون تاريخ الميلاد في الرقم القومي في المستقبل.",
    };
  }

  const govCode = trimmed.slice(7, 9);
  if (!EGYPT_GOV_CODES.has(govCode)) {
    return {
      isValid: false,
      errorEn: "Egyptian National ID contains an unrecognized governorate code.",
      errorAr: "الرقم القومي المصري يحتوي على كود محافظة غير معتمد.",
    };
  }

  return { isValid: true, normalized: trimmed };
}

export function getValidationErrorText(res: HrmsValidationResult, language: string): string {
  return language === "ar"
    ? res.errorAr || res.errorEn || "قيمة غير صالحة"
    : res.errorEn || "Invalid input";
}

const MONETARY_FORMAT_REGEX = /^-?\d+(?:\.\d+)?$/;
const MAX_MONETARY_AMOUNT = 999_999_999_999.99;

/**
 * Validates positive monetary amounts (currency rates, allowances, bonuses, deductions, salaries).
 * Ensures finite positive value > 0, valid decimal format, at most 2 decimal places, and safe range.
 */
export function validatePositiveMonetaryAmount(
  rawValue: string | number | null | undefined,
  options?: { allowEmpty?: boolean }
): HrmsValidationResult {
  const allowEmpty = options?.allowEmpty ?? false;
  if (rawValue === null || rawValue === undefined) {
    return allowEmpty
      ? { isValid: true, normalized: null }
      : {
          isValid: false,
          errorEn: "Amount must be greater than 0.",
          errorAr: "يجب إدخال مبلغ موجب أكبر من صفر.",
        };
  }

  const trimmed = String(rawValue).trim();
  if (!trimmed) {
    return allowEmpty
      ? { isValid: true, normalized: null }
      : {
          isValid: false,
          errorEn: "Amount must be greater than 0.",
          errorAr: "يجب إدخال مبلغ موجب أكبر من صفر.",
        };
  }

  if (!MONETARY_FORMAT_REGEX.test(trimmed)) {
    return {
      isValid: false,
      errorEn: "Amount must be greater than 0.",
      errorAr: "يجب إدخال مبلغ موجب أكبر من صفر.",
    };
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return {
      isValid: false,
      errorEn: "Amount must be greater than 0.",
      errorAr: "يجب إدخال مبلغ موجب أكبر من صفر.",
    };
  }

  const decimalParts = trimmed.split(".");
  if (decimalParts[1] && decimalParts[1].length > 2) {
    return {
      isValid: false,
      errorEn: "Amount supports at most 2 decimal places.",
      errorAr: "يدعم المبلغ رقمين عشريين كحد أقصى.",
    };
  }

  if (numeric > MAX_MONETARY_AMOUNT) {
    return {
      isValid: false,
      errorEn: "Amount exceeds the maximum allowed limit.",
      errorAr: "يتجاوز المبلغ الحد الأقصى المسموح به.",
    };
  }

  return { isValid: true, normalized: String(numeric) };
}
