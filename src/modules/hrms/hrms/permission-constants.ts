/**
 * Hrms Module Permissions
 *
 * Covers: StaffMember, EmploymentRecord, StaffAssignment, StaffCompetency,
 * Qualification, Certification, StaffAvailability, JobDefinition, JobGrade.
 *
 * Keys MUST match the backend HrmsPermissionProvider resource keys
 * ({resource}.{action}, kebab-case plural) exactly for permission parity.
 */
export const HRMS_PERMISSIONS = {
  // ── Staff Members / Employees ────────────────────────────
  STAFF_MEMBER_VIEW: "staff-members.view",
  STAFF_MEMBER_CREATE: "staff-members.create",
  STAFF_MEMBER_UPDATE: "staff-members.update",
  STAFF_MEMBER_DELETE: "staff-members.delete",

  // ── Job Definitions / Positions ──────────────────────────
  JOB_DEFINITION_VIEW: "job-definitions.view",
  JOB_DEFINITION_CREATE: "job-definitions.create",
  JOB_DEFINITION_UPDATE: "job-definitions.update",
  JOB_DEFINITION_DELETE: "job-definitions.delete",

  // ── Job Grades ───────────────────────────────────────────
  JOB_GRADE_VIEW: "job-grades.view",
  JOB_GRADE_CREATE: "job-grades.create",
  JOB_GRADE_UPDATE: "job-grades.update",
  JOB_GRADE_DELETE: "job-grades.delete",

  // ── Employment Records ──────────────────────────────────
  EMPLOYMENT_RECORD_VIEW: "employment-records.view",
  EMPLOYMENT_RECORD_CREATE: "employment-records.create",
  EMPLOYMENT_RECORD_UPDATE: "employment-records.update",
  EMPLOYMENT_RECORD_DELETE: "employment-records.delete",

  // ── Staff Assignments ───────────────────────────────────
  STAFF_ASSIGNMENT_VIEW: "staff-assignments.view",
  STAFF_ASSIGNMENT_CREATE: "staff-assignments.create",
  STAFF_ASSIGNMENT_UPDATE: "staff-assignments.update",
  STAFF_ASSIGNMENT_DELETE: "staff-assignments.delete",

  // ── Staff Competencies ──────────────────────────────────
  STAFF_COMPETENCY_VIEW: "staff-competencies.view",
  STAFF_COMPETENCY_CREATE: "staff-competencies.create",
  STAFF_COMPETENCY_UPDATE: "staff-competencies.update",
  STAFF_COMPETENCY_DELETE: "staff-competencies.delete",

  // ── Qualifications ──────────────────────────────────────
  QUALIFICATION_VIEW: "qualifications.view",
  QUALIFICATION_CREATE: "qualifications.create",
  QUALIFICATION_UPDATE: "qualifications.update",
  QUALIFICATION_DELETE: "qualifications.delete",

  // ── Certifications ──────────────────────────────────────
  CERTIFICATION_VIEW: "certifications.view",
  CERTIFICATION_CREATE: "certifications.create",
  CERTIFICATION_UPDATE: "certifications.update",
  CERTIFICATION_DELETE: "certifications.delete",

  // ── Staff Availabilities ────────────────────────────────
  STAFF_AVAILABILITY_VIEW: "staff-availabilities.view",
  STAFF_AVAILABILITY_CREATE: "staff-availabilities.create",
  STAFF_AVAILABILITY_UPDATE: "staff-availabilities.update",
  STAFF_AVAILABILITY_DELETE: "staff-availabilities.delete",

  // ── Employment Contracts (Phase 02 Sprint 02) ───────────
  EMPLOYMENT_CONTRACT_VIEW: "employment-contracts.view",
  EMPLOYMENT_CONTRACT_CREATE: "employment-contracts.create",
  EMPLOYMENT_CONTRACT_UPDATE: "employment-contracts.update",
  EMPLOYMENT_CONTRACT_VIEW_SALARY: "employment-contracts.view-salary",

  // ── Personal Records (Phase 02 Sprint 03) ───────────────
  PERSONAL_RECORD_VIEW: "personal-records.view",
  PERSONAL_RECORD_UPDATE: "personal-records.update",
  PERSONAL_RECORD_VIEW_SENSITIVE: "personal-records.view-sensitive",

  // ── Employee Documents (Phase 02 Sprint 03) ──────────────
  EMPLOYEE_DOCUMENT_VIEW: "employee-documents.view",
  EMPLOYEE_DOCUMENT_VIEW_CONFIDENTIAL: "employee-documents.view-confidential",
  EMPLOYEE_DOCUMENT_CREATE: "employee-documents.create",
  EMPLOYEE_DOCUMENT_DELETE: "employee-documents.delete",

  // ── Work Schedules (Phase 03 Sprint 01) ─────────────────
  WORK_SCHEDULE_VIEW: "work-schedules.view",
  WORK_SCHEDULE_CREATE: "work-schedules.create",
  WORK_SCHEDULE_UPDATE: "work-schedules.update",
  WORK_SCHEDULE_DELETE: "work-schedules.delete",

  // ── Shift Templates (Phase 03 Sprint 01) ─────────────────
  SHIFT_TEMPLATE_VIEW: "shift-templates.view",
  SHIFT_TEMPLATE_CREATE: "shift-templates.create",
  SHIFT_TEMPLATE_UPDATE: "shift-templates.update",
  SHIFT_TEMPLATE_DELETE: "shift-templates.delete",

  // ── Schedule Assignments (Phase 03 Sprint 02) ───────────
  SCHEDULE_ASSIGNMENT_VIEW: "schedule-assignments.view",
  SCHEDULE_ASSIGNMENT_CREATE: "schedule-assignments.create",
  SCHEDULE_ASSIGNMENT_UPDATE: "schedule-assignments.update",
  SCHEDULE_ASSIGNMENT_DELETE: "schedule-assignments.delete",

  // ── Shift Assignments (Phase 03 Sprint 02) ──────────────
  SHIFT_ASSIGNMENT_VIEW: "shift-assignments.view",
  SHIFT_ASSIGNMENT_CREATE: "shift-assignments.create",
  SHIFT_ASSIGNMENT_UPDATE: "shift-assignments.update",
  SHIFT_ASSIGNMENT_DELETE: "shift-assignments.delete",

  // ── Attendance Records (Phase 03 Sprint 02) ─────────────
  ATTENDANCE_RECORD_VIEW: "attendance-records.view",
  ATTENDANCE_RECORD_CREATE: "attendance-records.create",
  ATTENDANCE_RECORD_UPDATE: "attendance-records.update",
  ATTENDANCE_RECORD_IMPORT: "attendance-records.import",

  // ── Attendance Policies, Corrections & Reports (Phase 03 Sprint 03) ──
  ATTENDANCE_RECORD_CORRECT: "attendance-records.correct",
  ATTENDANCE_RECORD_APPROVE_OVERTIME: "attendance-records.approve-overtime",
  ATTENDANCE_RECORD_CONFIRM_ABSENCE: "attendance-records.confirm-absence",
  ATTENDANCE_REPORT_VIEW: "attendance-reports.view",

  // ── Leaves, Holidays & Balances (Phase 04) ──────────────
  LEAVE_TYPE_VIEW: "leave-types.view",
  LEAVE_TYPE_MANAGE: "leave-types.manage",
  PUBLIC_HOLIDAY_VIEW: "public-holidays.view",
  PUBLIC_HOLIDAY_MANAGE: "public-holidays.manage",
  LEAVE_BALANCE_VIEW: "leave-balances.view",
  LEAVE_BALANCE_ADJUST: "leave-balances.adjust",
  LEAVE_REQUEST_VIEW: "leave-requests.view",
  LEAVE_REQUEST_CREATE: "leave-requests.create",
  LEAVE_REQUEST_APPROVE: "leave-requests.approve",
  LEAVE_REQUEST_REJECT: "leave-requests.reject",
  LEAVE_REQUEST_CANCEL: "leave-requests.cancel",
  LEAVE_REPORT_VIEW: "leave-reports.view",

  // ── Compensation Baseline & Components (Phase 05) ──────
  COMPENSATION_VIEW: "compensation.view",
  COMPENSATION_MANAGE: "compensation.manage",
  COMPENSATION_COMPONENT_VIEW: "compensation-components.view",
  COMPENSATION_COMPONENT_MANAGE: "compensation-components.manage",
  HRMS_OVERVIEW_VIEW: "hrms-overview.view",
  HRMS_REPORT_VIEW: "hrms-reports.view",

  // ── Payroll Foundation & Calculation (Phase 06) ──────────
  PAYROLL_VIEW: "payroll.view",
  PAYROLL_CALCULATE: "payroll.calculate",
  PAYROLL_VIEW_SENSITIVE: "payroll.view-sensitive",
  PAYROLL_APPROVE: "payroll.approve",

  // ── Recruitment & Interviews ─────────────────────────────
  CANDIDATE_VIEW: "candidates.view",
  CANDIDATE_CREATE: "candidates.create",
  CANDIDATE_UPDATE: "candidates.update",
  CANDIDATE_DELETE: "candidates.delete",
  CANDIDATE_CONVERT: "candidates.convert",
  INTERVIEW_VIEW: "interviews.view",
  INTERVIEW_MANAGE: "interviews.manage",

  // ── Organization Core Cross-Module Lookup ─────────────────
  DEPARTMENT_VIEW: "departments.view",

  // ── Contracting Industry Operations ──────────────────────
  HRMS_PROJECT_VIEW: "hrms-projects.view",
  HRMS_PROJECT_CREATE: "hrms-projects.create",
  HRMS_PROJECT_UPDATE: "hrms-projects.update",
  HRMS_PROJECT_DELETE: "hrms-projects.delete",
  HRMS_PROJECT_MANAGE_ALL_SITES: "hrms-projects.manage-all-sites",
  DAILY_WAGE_VIEW: "daily-wages.view",
  DAILY_WAGE_CREATE: "daily-wages.create",
  DAILY_WAGE_APPROVE: "daily-wages.approve",
  DAILY_WAGE_MUSTER: "daily-wages.muster",
  PROJECT_COST_VIEW: "project-cost-allocations.view",
  PROJECT_COST_CALCULATE: "project-cost-allocations.calculate",
  PROJECT_COST_APPROVE: "project-cost-allocations.approve",
  EMPLOYEE_ADVANCE_VIEW: "employee-advances.view",
  EMPLOYEE_ADVANCE_CREATE: "employee-advances.create",
  EMPLOYEE_ADVANCE_APPROVE: "employee-advances.approve",
  EMPLOYEE_PENALTY_VIEW: "employee-penalties.view",
  EMPLOYEE_PENALTY_CREATE: "employee-penalties.create",
  EMPLOYEE_PENALTY_APPROVE: "employee-penalties.approve",
  EMPLOYEE_CUSTODY_VIEW: "employee-custody.view",
  EMPLOYEE_CUSTODY_MANAGE: "employee-custody.manage",
  STATUTORY_COMPLIANCE_VIEW: "statutory-compliance.view",
  STATUTORY_COMPLIANCE_EXPORT: "statutory-compliance.export",
  PAYROLL_BANK_FILE_VIEW: "payroll-bank-files.view",
  PAYROLL_BANK_FILE_EXPORT: "payroll-bank-files.export",
  EOSB_VIEW: "end-of-service.view",
  EOSB_CALCULATE: "end-of-service.calculate",
  EOSB_APPROVE: "end-of-service.approve",
} as const;
