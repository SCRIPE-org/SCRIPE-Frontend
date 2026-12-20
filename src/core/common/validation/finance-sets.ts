import { required, minLength, maxLength, pattern } from "./engine";
import { email, phone, name } from "./identity";
import { number, minNumber, maxNumber } from "./numbers";
import { creditCard, cvv, expiryDate, zipCodeUS, sku } from "./formats";
import { imageFile, date, futureDate } from "./files-and-dates";
import {
  accountNumber,
  routingNumber,
  currencyCode,
  partNumber,
  warehouseCode,
  locationCode,
  binLocation,
  employeeId,
  departmentCode,
  positionCode,
  payrollId,
  ssnUS,
  customerId,
  projectCode,
  taskId,
} from "./business-identifiers";
import { taxRate, workflowStatus, category } from "./business-rules";

export const financeSets = {
  // Financial Management Forms
  BANK_ACCOUNT_FORM: {
    accountNumber: [required(), accountNumber()],
    routingNumber: [required(), routingNumber()],
    accountType: [
      required(),
      workflowStatus(["checking", "savings", "business"], "Please select a valid account type"),
    ],
    bankName: [required(), minLength(2), maxLength(100)],
    accountHolderName: [required(), name(), minLength(2), maxLength(100)],
  },

  PAYMENT_METHOD_FORM: {
    cardNumber: [required(), creditCard()],
    expiryDate: [required(), expiryDate()],
    cvv: [required(), cvv()],
    cardholderName: [required(), name(), minLength(2), maxLength(100)],
    billingAddress: [required(), minLength(10), maxLength(200)],
    zipCode: [required(), zipCodeUS()],
  },

  INVOICE_FORM: {
    invoiceNumber: [
      required(),
      pattern(/^INV-\d{6,10}$/, "Invoice number must be in format INV-XXXXXX"),
    ],
    customerId: [required(), customerId()],
    issueDate: [required(), date()],
    dueDate: [required(), date(), futureDate()],
    amount: [required(), number(), minNumber(0.01)],
    taxRate: [required(), taxRate()],
    currency: [required(), currencyCode()],
  },

  EXPENSE_FORM: {
    expenseId: [required(), pattern(/^EXP-\d{6,10}$/, "Expense ID must be in format EXP-XXXXXX")],
    employeeId: [required(), employeeId()],
    amount: [required(), number(), minNumber(0.01)],
    category: [required(), category(["travel", "meals", "office", "transportation", "other"])],
    description: [required(), minLength(10), maxLength(500)],
    receiptFile: [required(), imageFile()],
    expenseDate: [required(), date()],
  },

  // Inventory Management Forms
  PRODUCT_FORM: {
    partNumber: [required(), partNumber()],
    name: [required(), minLength(2), maxLength(200)],
    description: [required(), minLength(10), maxLength(2000)],
    category: [required(), category(["electronics", "clothing", "books", "home", "automotive"])],
    price: [required(), number(), minNumber(0.01)],
    cost: [required(), number(), minNumber(0)],
    sku: [required(), sku()],
    stock: [required(), number(), minNumber(0)],
    minStock: [required(), number(), minNumber(0)],
    maxStock: [required(), number(), minNumber(0)],
    warehouseCode: [required(), warehouseCode()],
    locationCode: [required(), locationCode()],
    binLocation: [binLocation()],
  },

  INVENTORY_ADJUSTMENT_FORM: {
    adjustmentId: [
      required(),
      pattern(/^ADJ-\d{6,10}$/, "Adjustment ID must be in format ADJ-XXXXXX"),
    ],
    partNumber: [required(), partNumber()],
    adjustmentType: [
      required(),
      workflowStatus(["increase", "decrease", "transfer"], "Please select adjustment type"),
    ],
    quantity: [required(), number(), minNumber(1)],
    reason: [required(), minLength(10), maxLength(500)],
    employeeId: [required(), employeeId()],
    adjustmentDate: [required(), date()],
  },

  WAREHOUSE_FORM: {
    warehouseCode: [required(), warehouseCode()],
    name: [required(), minLength(2), maxLength(100)],
    address: [required(), minLength(10), maxLength(200)],
    city: [required(), name(), minLength(2), maxLength(100)],
    state: [required(), name(), minLength(2), maxLength(100)],
    zipCode: [required(), zipCodeUS()],
    country: [required(), name(), minLength(2), maxLength(100)],
    managerId: [required(), employeeId()],
    capacity: [required(), number(), minNumber(1)],
  },

  // HR Management Forms
  EMPLOYEE_FORM: {
    employeeId: [required(), employeeId()],
    firstName: [required(), name(), minLength(2), maxLength(50)],
    lastName: [required(), name(), minLength(2), maxLength(50)],
    email: [required(), email()],
    phone: [required(), phone()],
    departmentCode: [required(), departmentCode()],
    positionCode: [required(), positionCode()],
    hireDate: [required(), date()],
    salary: [required(), number(), minNumber(0)],
    ssn: [required(), ssnUS()],
    address: [required(), minLength(10), maxLength(200)],
  },

  PAYROLL_FORM: {
    payrollId: [required(), payrollId()],
    employeeId: [required(), employeeId()],
    payPeriod: [
      required(),
      workflowStatus(["weekly", "bi-weekly", "monthly"], "Please select pay period"),
    ],
    grossPay: [required(), number(), minNumber(0)],
    deductions: [required(), number(), minNumber(0)],
    netPay: [required(), number(), minNumber(0)],
    payDate: [required(), date()],
  },

  TIMESHEET_FORM: {
    employeeId: [required(), employeeId()],
    projectCode: [required(), projectCode()],
    taskId: [required(), taskId()],
    hoursWorked: [required(), number(), minNumber(0.1), maxNumber(24)],
    workDate: [required(), date()],
    description: [required(), minLength(10), maxLength(500)],
  },
};
