import { VALIDATION_ERROR_CODES, type ValidationRule, pattern } from "./engine";
import { VALIDATION_PATTERNS } from "./patterns";

/**
 * Financial Validations
 */
export function accountNumber(
  message: string = "Please enter a valid account number",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.ACCOUNT_NUMBER,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function routingNumber(
  message: string = "Please enter a valid routing number",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.ROUTING_NUMBER,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function swiftCode(message: string = "Please enter a valid SWIFT code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.SWIFT_CODE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function iban(message: string = "Please enter a valid IBAN"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.IBAN, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function taxIdUS(message: string = "Please enter a valid US Tax ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TAX_ID_US, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function vatNumber(message: string = "Please enter a valid VAT number"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.VAT_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function currencyCode(
  message: string = "Please enter a valid currency code (e.g., USD, EUR)",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CURRENCY_CODE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function bankAccount(
  message: string = "Please enter a valid bank account number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.BANK_ACCOUNT, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Inventory Validations
 */
export function partNumber(message: string = "Please enter a valid part number"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PART_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function serialNumber(
  message: string = "Please enter a valid serial number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.SERIAL_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function lotNumber(message: string = "Please enter a valid lot number"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LOT_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function batchNumber(message: string = "Please enter a valid batch number"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.BATCH_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function warehouseCode(
  message: string = "Please enter a valid warehouse code",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.WAREHOUSE_CODE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function locationCode(
  message: string = "Please enter a valid location code",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LOCATION_CODE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function binLocation(message: string = "Please enter a valid bin location"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.BIN_LOCATION, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * HR Validations
 */
export function employeeId(message: string = "Please enter a valid employee ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.EMPLOYEE_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function departmentCode(
  message: string = "Please enter a valid department code",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.DEPARTMENT_CODE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function positionCode(
  message: string = "Please enter a valid position code",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.POSITION_CODE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function payrollId(message: string = "Please enter a valid payroll ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PAYROLL_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function ssnUS(
  message: string = "Please enter a valid US Social Security Number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.SSN_US, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function nationalId(message: string = "Please enter a valid national ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.NATIONAL_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * CRM Validations
 */
export function customerId(message: string = "Please enter a valid customer ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CUSTOMER_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function leadId(message: string = "Please enter a valid lead ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.LEAD_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function opportunityId(
  message: string = "Please enter a valid opportunity ID",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.OPPORTUNITY_ID,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function caseNumber(message: string = "Please enter a valid case number"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.CASE_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function ticketNumber(
  message: string = "Please enter a valid ticket number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TICKET_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Project Management Validations
 */
export function projectCode(message: string = "Please enter a valid project code"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PROJECT_CODE, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function taskId(message: string = "Please enter a valid task ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.TASK_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function milestoneCode(
  message: string = "Please enter a valid milestone code",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.MILESTONE_CODE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function resourceId(message: string = "Please enter a valid resource ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.RESOURCE_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Manufacturing Validations
 */
export function workOrder(message: string = "Please enter a valid work order"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.WORK_ORDER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function productionLine(
  message: string = "Please enter a valid production line",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.PRODUCTION_LINE,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function equipmentId(message: string = "Please enter a valid equipment ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.EQUIPMENT_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function qualityLot(message: string = "Please enter a valid quality lot"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.QUALITY_LOT, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

/**
 * Compliance Validations
 */
export function licenseNumber(
  message: string = "Please enter a valid license number",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.LICENSE_NUMBER,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function permitNumber(
  message: string = "Please enter a valid permit number",
): ValidationRule {
  return pattern(VALIDATION_PATTERNS.PERMIT_NUMBER, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}

export function certificateNumber(
  message: string = "Please enter a valid certificate number",
): ValidationRule {
  return pattern(
    VALIDATION_PATTERNS.CERTIFICATE_NUMBER,
    message,
    VALIDATION_ERROR_CODES.INVALID_FORMAT,
  );
}

export function auditId(message: string = "Please enter a valid audit ID"): ValidationRule {
  return pattern(VALIDATION_PATTERNS.AUDIT_ID, message, VALIDATION_ERROR_CODES.INVALID_FORMAT);
}
