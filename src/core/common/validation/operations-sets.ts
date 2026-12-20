import { required, minLength, maxLength } from "./engine";
import { email, phone, name } from "./identity";
import { number, minNumber } from "./numbers";
import { zipCodeUS } from "./formats";
import { date, futureDate } from "./files-and-dates";
import {
  partNumber,
  batchNumber,
  employeeId,
  customerId,
  leadId,
  opportunityId,
  projectCode,
  taskId,
  workOrder,
  productionLine,
  qualityLot,
  licenseNumber,
  auditId,
} from "./business-identifiers";
import { percentage, workflowStatus, priority, category } from "./business-rules";

export const operationsSets = {
  // CRM Forms
  CUSTOMER_FORM: {
    customerId: [required(), customerId()],
    companyName: [required(), minLength(2), maxLength(200)],
    contactName: [required(), name(), minLength(2), maxLength(100)],
    email: [required(), email()],
    phone: [required(), phone()],
    address: [required(), minLength(10), maxLength(200)],
    city: [required(), name(), minLength(2), maxLength(100)],
    state: [required(), name(), minLength(2), maxLength(100)],
    zipCode: [required(), zipCodeUS()],
    country: [required(), name(), minLength(2), maxLength(100)],
    industry: [
      required(),
      category(["technology", "manufacturing", "retail", "healthcare", "finance"]),
    ],
  },

  LEAD_FORM: {
    leadId: [required(), leadId()],
    firstName: [required(), name(), minLength(2), maxLength(50)],
    lastName: [required(), name(), minLength(2), maxLength(50)],
    email: [required(), email()],
    phone: [phone()],
    company: [minLength(2), maxLength(200)],
    source: [required(), category(["website", "referral", "cold-call", "email", "social"])],
    status: [required(), workflowStatus(["new", "contacted", "qualified", "proposal", "closed"])],
    priority: [required(), priority(["low", "medium", "high", "urgent"])],
  },

  OPPORTUNITY_FORM: {
    opportunityId: [required(), opportunityId()],
    customerId: [required(), customerId()],
    leadId: [leadId()],
    name: [required(), minLength(2), maxLength(200)],
    value: [required(), number(), minNumber(0.01)],
    probability: [required(), percentage()],
    stage: [
      required(),
      workflowStatus([
        "prospecting",
        "qualification",
        "proposal",
        "negotiation",
        "closed-won",
        "closed-lost",
      ]),
    ],
    expectedCloseDate: [required(), date(), futureDate()],
    description: [required(), minLength(10), maxLength(1000)],
  },

  // Project Management Forms
  PROJECT_FORM: {
    projectCode: [required(), projectCode()],
    name: [required(), minLength(2), maxLength(200)],
    description: [required(), minLength(10), maxLength(2000)],
    startDate: [required(), date()],
    endDate: [required(), date(), futureDate()],
    budget: [required(), number(), minNumber(0)],
    status: [
      required(),
      workflowStatus(["planning", "active", "on-hold", "completed", "cancelled"]),
    ],
    priority: [required(), priority(["low", "medium", "high", "critical"])],
    managerId: [required(), employeeId()],
    customerId: [customerId()],
  },

  TASK_FORM: {
    taskId: [required(), taskId()],
    projectCode: [required(), projectCode()],
    name: [required(), minLength(2), maxLength(200)],
    description: [required(), minLength(10), maxLength(1000)],
    assignedTo: [required(), employeeId()],
    startDate: [required(), date()],
    dueDate: [required(), date(), futureDate()],
    estimatedHours: [required(), number(), minNumber(0.1)],
    actualHours: [number(), minNumber(0)],
    status: [required(), workflowStatus(["not-started", "in-progress", "completed", "blocked"])],
    priority: [required(), priority(["low", "medium", "high", "urgent"])],
  },

  // Manufacturing Forms
  WORK_ORDER_FORM: {
    workOrder: [required(), workOrder()],
    partNumber: [required(), partNumber()],
    quantity: [required(), number(), minNumber(1)],
    productionLine: [required(), productionLine()],
    startDate: [required(), date()],
    endDate: [required(), date(), futureDate()],
    status: [required(), workflowStatus(["planned", "in-progress", "completed", "cancelled"])],
    priority: [required(), priority(["low", "medium", "high", "urgent"])],
    supervisorId: [required(), employeeId()],
  },

  QUALITY_CONTROL_FORM: {
    qualityLot: [required(), qualityLot()],
    partNumber: [required(), partNumber()],
    batchNumber: [required(), batchNumber()],
    inspectorId: [required(), employeeId()],
    inspectionDate: [required(), date()],
    result: [required(), workflowStatus(["pass", "fail", "conditional"])],
    defects: [number(), minNumber(0)],
    notes: [minLength(0), maxLength(1000)],
  },

  // Compliance Forms
  AUDIT_FORM: {
    auditId: [required(), auditId()],
    auditType: [required(), category(["financial", "operational", "compliance", "security"])],
    auditorId: [required(), employeeId()],
    auditDate: [required(), date()],
    findings: [required(), minLength(10), maxLength(2000)],
    recommendations: [required(), minLength(10), maxLength(2000)],
    status: [required(), workflowStatus(["planned", "in-progress", "completed", "follow-up"])],
  },

  LICENSE_FORM: {
    licenseNumber: [required(), licenseNumber()],
    licenseType: [required(), category(["business", "professional", "operating", "permits"])],
    issuedBy: [required(), minLength(2), maxLength(100)],
    issueDate: [required(), date()],
    expiryDate: [required(), date(), futureDate()],
    status: [required(), workflowStatus(["active", "expired", "suspended", "revoked"])],
  },
};
