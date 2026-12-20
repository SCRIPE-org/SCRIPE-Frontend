import { required, minLength, maxLength, custom } from "./engine";
import { url } from "./identity";
import { number, minNumber, maxNumber } from "./numbers";
import { ipAddress } from "./formats";
import { date } from "./files-and-dates";
import { employeeId, auditId } from "./business-identifiers";
import {
  apiKey,
  secretKey,
  webhookUrl,
  environment,
  featureFlag,
  configKey,
  metricName,
  alertName,
  logLevel,
} from "./technical-identifiers";
import { percentage, workflowStatus, priority, category } from "./business-rules";
import { arrayOf } from "./collections";

export const integrationSets = {
  // API & Integration Forms
  API_INTEGRATION_FORM: {
    name: [required(), minLength(2), maxLength(100)],
    apiKey: [required(), apiKey()],
    secretKey: [required(), secretKey()],
    baseUrl: [required(), url()],
    webhookUrl: [webhookUrl()],
    environment: [required(), environment()],
    rateLimit: [required(), number(), minNumber(1)],
    timeout: [required(), number(), minNumber(1000)],
  },

  WEBHOOK_FORM: {
    name: [required(), minLength(2), maxLength(100)],
    url: [required(), webhookUrl()],
    events: [
      required(),
      arrayOf([minLength(2), maxLength(50)], "All events must be 2-50 characters"),
    ],
    secret: [required(), secretKey()],
    isActive: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select a status"),
    ],
  },

  // Configuration Forms
  SYSTEM_CONFIG_FORM: {
    configKey: [required(), configKey()],
    configValue: [required(), minLength(1), maxLength(1000)],
    environment: [required(), environment()],
    description: [required(), minLength(10), maxLength(500)],
    isEncrypted: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select encryption status"),
    ],
  },

  FEATURE_FLAG_FORM: {
    featureFlag: [required(), featureFlag()],
    isEnabled: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select enable status"),
    ],
    environment: [required(), environment()],
    description: [required(), minLength(10), maxLength(500)],
    rolloutPercentage: [required(), percentage()],
  },

  // Security Forms
  USER_ROLE_FORM: {
    roleName: [required(), minLength(2), maxLength(50)],
    description: [required(), minLength(10), maxLength(500)],
    permissions: [
      required(),
      arrayOf([minLength(2), maxLength(50)], "All permissions must be 2-50 characters"),
    ],
    isActive: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select a status"),
    ],
  },

  SECURITY_AUDIT_FORM: {
    auditId: [required(), auditId()],
    auditType: [required(), category(["login", "permission", "data-access", "system"])],
    userId: [required(), employeeId()],
    ipAddress: [required(), ipAddress()],
    timestamp: [required(), date()],
    action: [required(), minLength(2), maxLength(100)],
    result: [required(), workflowStatus(["success", "failure", "blocked"])],
  },

  // Monitoring Forms
  ALERT_FORM: {
    alertName: [required(), alertName()],
    metricName: [required(), metricName()],
    threshold: [required(), number()],
    operator: [required(), workflowStatus(["greater-than", "less-than", "equals", "not-equals"])],
    severity: [required(), priority(["low", "medium", "high", "critical"])],
    isActive: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select a status"),
    ],
  },

  LOG_CONFIG_FORM: {
    loggerName: [required(), minLength(2), maxLength(100)],
    logLevel: [required(), logLevel()],
    environment: [required(), environment()],
    retentionDays: [required(), number(), minNumber(1), maxNumber(365)],
    isActive: [
      required(),
      custom((value: boolean) => typeof value === "boolean", "Please select a status"),
    ],
  },
};
