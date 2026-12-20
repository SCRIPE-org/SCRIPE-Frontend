import { VALIDATION_ERROR_CODES, type ValidationRule, pattern } from "./engine";
import { VALIDATION_PATTERNS } from "./patterns";

/**
 * API & Integration Validations
 */
export function apiKey(message: string = "Please enter a valid API key"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.API_KEY, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function secretKey(message: string = "Please enter a valid secret key"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.SECRET_KEY, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function token(message: string = "Please enter a valid token"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TOKEN, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function webhookUrl(message: string = "Please enter a valid webhook URL"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.WEBHOOK_URL, message, VALIDATION_ERROR_CODES.INVALID_URL);
}

/**
 * Database Validations
 */
export function tableName(message: string = "Please enter a valid table name"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TABLE_NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function columnName(message: string = "Please enter a valid column name"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.COLUMN_NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function indexName(message: string = "Please enter a valid index name"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.INDEX_NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Configuration Validations
 */
export function environment(
  message: string = "Please enter a valid environment (development, staging, production, test)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.ENVIRONMENT, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function featureFlag(
  message: string = "Please enter a valid feature flag name",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.FEATURE_FLAG, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function configKey(
  message: string = "Please enter a valid configuration key",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CONFIG_KEY, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Security Validations
 */
export function passwordHash(
  message: string = "Please enter a valid password hash",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PASSWORD_HASH, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function jwtToken(message: string = "Please enter a valid JWT token"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.JWT_TOKEN, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function uuid(message: string = "Please enter a valid UUID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.UUID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Performance Validations
 */
export function memorySize(
  message: string = "Please enter a valid memory size (e.g., 512MB, 2GB)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.MEMORY_SIZE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function cpuCores(
  message: string = "Please enter a valid number of CPU cores",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CPU_CORES, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function diskSize(
  message: string = "Please enter a valid disk size (e.g., 100GB, 1TB)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.DISK_SIZE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Monitoring Validations
 */
export function metricName(message: string = "Please enter a valid metric name"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.METRIC_NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function alertName(message: string = "Please enter a valid alert name"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.ALERT_NAME, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function logLevel(
  message: string = "Please enter a valid log level (DEBUG, INFO, WARN, ERROR, FATAL)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LOG_LEVEL, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}
