import { EMAIL, USERNAME } from "./identifier-patterns";
/**
 * Common regex patterns for validation
 */
export const VALIDATION_PATTERNS = {
  // Email validation (RFC 5322 compliant)
  EMAIL,

  // Phone number validation (international format)
  PHONE: /^[+]?[1-9][\d]{0,15}$/,

  // Username validation (alphanumeric, underscore, hyphen, 3-30 characters)
  USERNAME,

  // URL validation
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/,

  // Password strength patterns
  PASSWORD_LOWERCASE: /(?=.*[a-z])/,
  PASSWORD_UPPERCASE: /(?=.*[A-Z])/,
  PASSWORD_NUMBER: /(?=.*\d)/,
  PASSWORD_SPECIAL: /(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?])/,

  // Name validation (letters, spaces, hyphens, apostrophes)
  NAME: /^[a-zA-Z\s\-']+$/,

  // Alphanumeric with spaces
  ALPHANUMERIC_SPACES: /^[a-zA-Z0-9\s]+$/,

  // Numbers only
  NUMBERS_ONLY: /^\d+$/,

  // Decimal numbers
  DECIMAL: /^\d+(\.\d+)?$/,

  // Strong password (at least 8 chars, uppercase, lowercase, number, special char)
  STRONG_PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/,

  // Credit card patterns
  CREDIT_CARD: /^\d{4}\s?\d{4}\s?\d{4}\s?\d{4}$/,
  CVV: /^\d{3,4}$/,
  EXPIRY_DATE: /^(0[1-9]|1[0-2])\/\d{2}$/,

  // Address patterns
  ZIP_CODE_US: /^\d{5}(-\d{4})?$/,
  ZIP_CODE_CA: /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/,
  POSTAL_CODE: /^[A-Za-z0-9\s-]{3,10}$/,

  // Business patterns
  SKU: /^[A-Z0-9-]+$/,
  ISBN: /^(?:ISBN(?:-1[03])?:? )?(?=[0-9X]{10}$|(?=(?:[0-9]+[- ]){3})[- 0-9X]{13}$|97[89][0-9]{10}$|(?=(?:[0-9]+[- ]){4})[- 0-9]{17}$)(?:97[89][- ]?)?[0-9]{1,5}[- ]?[0-9]+[- ]?[0-9]+[- ]?[0-9X]$/,
  UPC: /^\d{12}$/,
  EAN: /^\d{13}$/,

  // Social patterns
  TWITTER_HANDLE: /^@?[A-Za-z0-9_]{1,15}$/,
  INSTAGRAM_HANDLE: /^@?[A-Za-z0-9._]{1,30}$/,
  LINKEDIN_URL: /^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9-]+\/?$/,

  // Technical patterns
  HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
  RGB_COLOR: /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
  HSL_COLOR: /^hsl\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*\)$/,

  // File patterns
  IMAGE_EXTENSIONS: /\.(jpg|jpeg|png|gif|bmp|webp|svg)$/i,
  DOCUMENT_EXTENSIONS: /\.(pdf|doc|docx|txt|rtf)$/i,
  VIDEO_EXTENSIONS: /\.(mp4|avi|mov|wmv|flv|webm)$/i,
  AUDIO_EXTENSIONS: /\.(mp3|wav|flac|aac|ogg)$/i,

  // Network patterns
  IP_ADDRESS:
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/,
  MAC_ADDRESS: /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/,
  PORT_NUMBER:
    /^([1-9][0-9]{0,3}|[1-5][0-9]{4}|6[0-4][0-9]{3}|65[0-4][0-9]{2}|655[0-2][0-9]|6553[0-5])$/,

  // Currency patterns
  CURRENCY_USD: /^\$?(\d{1,3}(,\d{3})*|(\d+))(\.\d{2})?$/,
  CURRENCY_EUR: /^€?(\d{1,3}(\.\d{3})*|(\d+))(,\d{2})?$/,

  // Time patterns
  TIME_12H: /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i,
  TIME_24H: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/,

  // Coordinate patterns
  LATITUDE: /^-?([1-8]?[0-9](\.[0-9]+)?|90(\.0+)?)$/,
  LONGITUDE: /^-?((1[0-7][0-9])|([1-9]?[0-9]))(\.[0-9]+)?$/,

  // Version patterns
  SEMANTIC_VERSION:
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z][-0-9a-zA-Z]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z][-0-9a-zA-Z]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/,

  // ERP Business Patterns
  // Financial patterns
  ACCOUNT_NUMBER: /^[0-9]{4,20}$/,
  ROUTING_NUMBER: /^[0-9]{9}$/,
  SWIFT_CODE: /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/,
  IBAN: /^[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}$/,
  TAX_ID_US: /^\d{2}-?\d{7}$/,
  TAX_ID_EU: /^[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}$/,
  VAT_NUMBER: /^[A-Z]{2}[0-9A-Z]{2,12}$/,
  CURRENCY_CODE: /^[A-Z]{3}$/,
  BANK_ACCOUNT: /^[0-9]{8,20}$/,

  // Inventory patterns
  PART_NUMBER: /^[A-Z0-9-]{3,20}$/,
  SERIAL_NUMBER: /^[A-Z0-9-]{5,30}$/,
  LOT_NUMBER: /^[A-Z0-9-]{3,15}$/,
  BATCH_NUMBER: /^[A-Z0-9-]{3,15}$/,
  WAREHOUSE_CODE: /^[A-Z0-9]{2,10}$/,
  LOCATION_CODE: /^[A-Z0-9-]{3,15}$/,
  BIN_LOCATION: /^[A-Z0-9-]{2,10}$/,

  // HR patterns
  EMPLOYEE_ID: /^[A-Z0-9]{3,15}$/,
  DEPARTMENT_CODE: /^[A-Z0-9]{2,10}$/,
  POSITION_CODE: /^[A-Z0-9]{2,10}$/,
  PAYROLL_ID: /^[A-Z0-9]{3,15}$/,
  SSN_US: /^\d{3}-?\d{2}-?\d{4}$/,
  NATIONAL_ID: /^[A-Z0-9]{5,20}$/,

  // CRM patterns
  CUSTOMER_ID: /^[A-Z0-9]{3,15}$/,
  LEAD_ID: /^[A-Z0-9]{3,15}$/,
  OPPORTUNITY_ID: /^[A-Z0-9]{3,15}$/,
  CASE_NUMBER: /^[A-Z0-9]{3,15}$/,
  TICKET_NUMBER: /^[A-Z0-9]{3,15}$/,

  // Project Management patterns
  PROJECT_CODE: /^[A-Z0-9-]{3,15}$/,
  TASK_ID: /^[A-Z0-9-]{3,15}$/,
  MILESTONE_CODE: /^[A-Z0-9-]{3,15}$/,
  RESOURCE_ID: /^[A-Z0-9]{3,15}$/,

  // Manufacturing patterns
  WORK_ORDER: /^[A-Z0-9-]{3,15}$/,
  PRODUCTION_LINE: /^[A-Z0-9]{2,10}$/,
  EQUIPMENT_ID: /^[A-Z0-9-]{3,15}$/,
  QUALITY_LOT: /^[A-Z0-9-]{3,15}$/,

  // Compliance patterns
  LICENSE_NUMBER: /^[A-Z0-9-]{3,20}$/,
  PERMIT_NUMBER: /^[A-Z0-9-]{3,20}$/,
  CERTIFICATE_NUMBER: /^[A-Z0-9-]{3,20}$/,
  AUDIT_ID: /^[A-Z0-9-]{3,15}$/,

  // API patterns
  API_KEY: /^[A-Za-z0-9]{20,100}$/,
  SECRET_KEY: /^[A-Za-z0-9]{20,100}$/,
  TOKEN: /^[A-Za-z0-9._-]{20,100}$/,
  WEBHOOK_URL:
    /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/,

  // Database patterns
  TABLE_NAME: /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/,
  COLUMN_NAME: /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/,
  INDEX_NAME: /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/,

  // Configuration patterns
  ENVIRONMENT: /^(development|staging|production|test)$/,
  FEATURE_FLAG: /^[a-zA-Z_][a-zA-Z0-9_]{0,50}$/,
  CONFIG_KEY: /^[a-zA-Z_][a-zA-Z0-9_]{0,50}$/,

  // Security patterns
  PASSWORD_HASH: /^\$2[aby]\$\d{2}\$[./0-9A-Za-z]{53}$/,
  JWT_TOKEN: /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/,
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,

  // Performance patterns
  MEMORY_SIZE: /^\d+(\.\d+)?\s*(KB|MB|GB|TB)$/i,
  CPU_CORES: /^[1-9]\d*$/,
  DISK_SIZE: /^\d+(\.\d+)?\s*(KB|MB|GB|TB)$/i,

  // Monitoring patterns
  METRIC_NAME: /^[a-zA-Z_][a-zA-Z0-9_]{0,50}$/,
  ALERT_NAME: /^[a-zA-Z_][a-zA-Z0-9_]{0,50}$/,
  LOG_LEVEL: /^(DEBUG|INFO|WARN|ERROR|FATAL)$/,
} as const;
