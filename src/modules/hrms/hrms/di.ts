/**
 * Hrms Module DI Container
 *
 * Provides dependency injection for the Hrms module.
 *
 * Clean Architecture Pattern:
 * - Services wrap IApiService (API calls only)
 * - Repositories use Services and map Models → Entities
 * - ViewModels use Repositories
 */
import { getModuleApiService } from "@/core/services/api-factory";

// StaffMember
import { StaffMemberService } from "./staff-member/src/data/services/StaffMemberService";
import { StaffMemberRepository } from "./staff-member/src/data/repositories/StaffMemberRepository";
import type { IStaffMemberService } from "./staff-member/src/domain/interfaces/IStaffMemberService";
import type { IStaffMemberRepository } from "./staff-member/src/domain/interfaces/IStaffMemberRepository";

// EmploymentContract
import { EmploymentContractService } from "./staff-member/src/data/services/EmploymentContractService";
import { EmploymentContractRepository } from "./staff-member/src/data/repositories/EmploymentContractRepository";
import type { IEmploymentContractService } from "./staff-member/src/domain/interfaces/IEmploymentContractService";
import type { IEmploymentContractRepository } from "./staff-member/src/domain/interfaces/IEmploymentContractRepository";

// Jobs (Positions & Grades)
import { JobDefinitionService } from "./jobs/src/data/services/JobDefinitionService";
import { JobDefinitionRepository } from "./jobs/src/data/repositories/JobDefinitionRepository";
import type { IJobDefinitionService } from "./jobs/src/domain/interfaces/IJobDefinitionService";
import type { IJobDefinitionRepository } from "./jobs/src/domain/interfaces/IJobDefinitionRepository";

import { JobGradeService } from "./jobs/src/data/services/JobGradeService";
import { JobGradeRepository } from "./jobs/src/data/repositories/JobGradeRepository";
import type { IJobGradeService } from "./jobs/src/domain/interfaces/IJobGradeService";
import type { IJobGradeRepository } from "./jobs/src/domain/interfaces/IJobGradeRepository";

// EmploymentRecord
import { EmploymentRecordService } from "./employment-record/src/data/services/EmploymentRecordService";
import { EmploymentRecordRepository } from "./employment-record/src/data/repositories/EmploymentRecordRepository";
import type { IEmploymentRecordService } from "./employment-record/src/domain/interfaces/IEmploymentRecordService";
import type { IEmploymentRecordRepository } from "./employment-record/src/domain/interfaces/IEmploymentRecordRepository";

// StaffAssignment
import { StaffAssignmentService } from "./staff-assignment/src/data/services/StaffAssignmentService";
import { StaffAssignmentRepository } from "./staff-assignment/src/data/repositories/StaffAssignmentRepository";
import type { IStaffAssignmentService } from "./staff-assignment/src/domain/interfaces/IStaffAssignmentService";
import type { IStaffAssignmentRepository } from "./staff-assignment/src/domain/interfaces/IStaffAssignmentRepository";

// StaffCompetency
import { StaffCompetencyService } from "./staff-competency/src/data/services/StaffCompetencyService";
import { StaffCompetencyRepository } from "./staff-competency/src/data/repositories/StaffCompetencyRepository";
import type { IStaffCompetencyService } from "./staff-competency/src/domain/interfaces/IStaffCompetencyService";
import type { IStaffCompetencyRepository } from "./staff-competency/src/domain/interfaces/IStaffCompetencyRepository";

// Qualification
import { QualificationService } from "./qualification/src/data/services/QualificationService";
import { QualificationRepository } from "./qualification/src/data/repositories/QualificationRepository";
import type { IQualificationService } from "./qualification/src/domain/interfaces/IQualificationService";
import type { IQualificationRepository } from "./qualification/src/domain/interfaces/IQualificationRepository";

// Certification
import { CertificationService } from "./certification/src/data/services/CertificationService";
import { CertificationRepository } from "./certification/src/data/repositories/CertificationRepository";
import type { ICertificationService } from "./certification/src/domain/interfaces/ICertificationService";
import type { ICertificationRepository } from "./certification/src/domain/interfaces/ICertificationRepository";

// StaffAvailability
import { StaffAvailabilityService } from "./staff-availability/src/data/services/StaffAvailabilityService";
import { StaffAvailabilityRepository } from "./staff-availability/src/data/repositories/StaffAvailabilityRepository";
import type { IStaffAvailabilityService } from "./staff-availability/src/domain/interfaces/IStaffAvailabilityService";
import type { IStaffAvailabilityRepository } from "./staff-availability/src/domain/interfaces/IStaffAvailabilityRepository";

// PersonalRecord (Sprint 03)
import { PersonalRecordService } from "./staff-member/src/data/services/PersonalRecordService";
import { PersonalRecordRepository } from "./staff-member/src/data/repositories/PersonalRecordRepository";
import type { IPersonalRecordService } from "./staff-member/src/domain/interfaces/IPersonalRecordService";
import type { IPersonalRecordRepository } from "./staff-member/src/domain/interfaces/IPersonalRecordRepository";

// StaffDocument (Sprint 03)
import { StaffDocumentService } from "./staff-member/src/data/services/StaffDocumentService";
import { StaffDocumentRepository } from "./staff-member/src/data/repositories/StaffDocumentRepository";
import type { IStaffDocumentService } from "./staff-member/src/domain/interfaces/IStaffDocumentService";
import type { IStaffDocumentRepository } from "./staff-member/src/domain/interfaces/IStaffDocumentRepository";

// Schedules & Shifts (Phase 03 Sprint 01)
import { WorkScheduleService } from "./schedules/src/data/services/WorkScheduleService";
import { WorkScheduleRepository } from "./schedules/src/data/repositories/WorkScheduleRepository";
import type { IWorkScheduleService } from "./schedules/src/domain/interfaces/IWorkScheduleService";
import type { IWorkScheduleRepository } from "./schedules/src/domain/interfaces/IWorkScheduleRepository";

import { ShiftTemplateService } from "./schedules/src/data/services/ShiftTemplateService";
import { ShiftTemplateRepository } from "./schedules/src/data/repositories/ShiftTemplateRepository";
import type { IShiftTemplateService } from "./schedules/src/domain/interfaces/IShiftTemplateService";
import type { IShiftTemplateRepository } from "./schedules/src/domain/interfaces/IShiftTemplateRepository";

// Attendance (Phase 03 Sprint 02)
import { AttendanceService } from "./attendance/src/data/services/AttendanceService";
import { AttendanceRepository } from "./attendance/src/data/repositories/AttendanceRepository";
import type { IAttendanceRepository } from "./attendance/src/domain/interfaces/IAttendanceRepository";

// Leaves & Balances (Phase 04 Sprint 01)
import { LeaveService } from "./leaves/src/data/services/LeaveService";
import { LeaveRepository } from "./leaves/src/data/repositories/LeaveRepository";
import type { ILeaveService } from "./leaves/src/domain/interfaces/ILeaveService";
import type { ILeaveRepository } from "./leaves/src/domain/interfaces/ILeaveRepository";

// Compensation (Phase 05 Sprint 01)
import { CompensationService } from "./staff-member/src/data/services/CompensationService";
import { CompensationRepository } from "./staff-member/src/data/repositories/CompensationRepository";
import type { ICompensationService } from "./staff-member/src/domain/interfaces/ICompensationService";
import type { ICompensationRepository } from "./staff-member/src/domain/interfaces/ICompensationRepository";

// Compensation Components (Phase 05 Sprint 02)
import { CompensationComponentService } from "./staff-member/src/data/services/CompensationComponentService";
import { CompensationComponentRepository } from "./staff-member/src/data/repositories/CompensationComponentRepository";
import type { ICompensationComponentService } from "./staff-member/src/domain/interfaces/ICompensationComponentService";
import type { ICompensationComponentRepository } from "./staff-member/src/domain/interfaces/ICompensationComponentRepository";

// Overview & Reports (Phase 05 Sprint 03)
import { HrmsOverviewService } from "./overview/src/data/services/HrmsOverviewService";
import { HrmsOverviewRepository } from "./overview/src/data/repositories/HrmsOverviewRepository";
import type { IHrmsOverviewService } from "./overview/src/domain/interfaces/IHrmsOverviewService";
import type { IHrmsOverviewRepository } from "./overview/src/domain/interfaces/IHrmsOverviewRepository";

// Payroll (Phase 06 Sprint 01)
import { PayrollService } from "./payroll/src/data/services/PayrollService";
import { PayrollRepository } from "./payroll/src/data/repositories/PayrollRepository";
import type { IPayrollService } from "./payroll/src/domain/interfaces/IPayrollService";
import type { IPayrollRepository } from "./payroll/src/domain/interfaces/IPayrollRepository";

// Recruitment & Interviews
import { RecruitmentService } from "./recruitment/src/data/services/RecruitmentService";
import { RecruitmentRepository } from "./recruitment/src/data/repositories/RecruitmentRepository";
import type { IRecruitmentService } from "./recruitment/src/domain/interfaces/IRecruitmentService";
import type { IRecruitmentRepository } from "./recruitment/src/domain/interfaces/IRecruitmentRepository";

// Contracting Operations (Projects, Sites, GPS, Daily Wages, Project Costs, Ops, Statutory, Bank Files)
import {
  ProjectsService,
  ProjectsRepository,
  type IProjectsRepository,
} from "./projects/src/data/ProjectsData";
import {
  ContractingFinanceOpsService,
  ContractingFinanceOpsRepository,
  type IContractingFinanceOpsRepository,
} from "./projects/src/data/ContractingFinanceOpsData";

export interface HrmsContainer {
  // StaffMember
  staffMemberService: IStaffMemberService;
  staffMemberRepository: IStaffMemberRepository;
  // EmploymentContract
  employmentContractService: IEmploymentContractService;
  employmentContractRepository: IEmploymentContractRepository;
  // JobDefinition
  jobDefinitionService: IJobDefinitionService;
  jobDefinitionRepository: IJobDefinitionRepository;
  // JobGrade
  jobGradeService: IJobGradeService;
  jobGradeRepository: IJobGradeRepository;
  // EmploymentRecord
  employmentRecordService: IEmploymentRecordService;
  employmentRecordRepository: IEmploymentRecordRepository;
  // StaffAssignment
  staffAssignmentService: IStaffAssignmentService;
  staffAssignmentRepository: IStaffAssignmentRepository;
  // StaffCompetency
  staffCompetencyService: IStaffCompetencyService;
  staffCompetencyRepository: IStaffCompetencyRepository;
  // Qualification
  qualificationService: IQualificationService;
  qualificationRepository: IQualificationRepository;
  // Certification
  certificationService: ICertificationService;
  certificationRepository: ICertificationRepository;
  // StaffAvailability
  staffAvailabilityService: IStaffAvailabilityService;
  staffAvailabilityRepository: IStaffAvailabilityRepository;
  // PersonalRecord (Sprint 03)
  personalRecordService: IPersonalRecordService;
  personalRecordRepository: IPersonalRecordRepository;
  // StaffDocument (Sprint 03)
  staffDocumentService: IStaffDocumentService;
  staffDocumentRepository: IStaffDocumentRepository;
  // Schedules & Shifts (Phase 03 Sprint 01)
  workScheduleService: IWorkScheduleService;
  workScheduleRepository: IWorkScheduleRepository;
  shiftTemplateService: IShiftTemplateService;
  shiftTemplateRepository: IShiftTemplateRepository;
  // Attendance (Phase 03 Sprint 02)
  attendanceService: AttendanceService;
  attendanceRepository: IAttendanceRepository;
  // Leaves & Balances (Phase 04 Sprint 01)
  leaveService: ILeaveService;
  leaveRepository: ILeaveRepository;
  // Compensation (Phase 05 Sprint 01)
  compensationService: ICompensationService;
  compensationRepository: ICompensationRepository;
  // Compensation Components (Phase 05 Sprint 02)
  compensationComponentService: ICompensationComponentService;
  compensationComponentRepository: ICompensationComponentRepository;
  // Overview & Reports (Phase 05 Sprint 03)
  hrmsOverviewService: IHrmsOverviewService;
  hrmsOverviewRepository: IHrmsOverviewRepository;
  // Payroll (Phase 06 Sprint 01)
  payrollService: IPayrollService;
  payrollRepository: IPayrollRepository;
  // Recruitment & Interviews
  recruitmentService: IRecruitmentService;
  recruitmentRepository: IRecruitmentRepository;
  // Contracting Operations
  projectsRepository: IProjectsRepository;
  contractingFinanceOpsRepository: IContractingFinanceOpsRepository;
}

let _container: HrmsContainer | null = null;

/**
 * Get the Hrms container (lazy initialization)
 */
export function getHrmsContainer(): HrmsContainer {
  if (!_container) {
    const apiService = getModuleApiService("HRMS");

    // Create Repository (uses Service)
    const staffMemberService = new StaffMemberService(apiService);
    const employmentContractService = new EmploymentContractService(apiService);
    const jobDefinitionService = new JobDefinitionService(apiService);
    const jobGradeService = new JobGradeService(apiService);
    const employmentRecordService = new EmploymentRecordService(apiService);
    const staffAssignmentService = new StaffAssignmentService(apiService);
    const staffCompetencyService = new StaffCompetencyService(apiService);
    const qualificationService = new QualificationService(apiService);
    const certificationService = new CertificationService(apiService);
    const staffAvailabilityService = new StaffAvailabilityService(apiService);
    const personalRecordService = new PersonalRecordService(apiService);
    const staffDocumentService = new StaffDocumentService(apiService);
    const workScheduleService = new WorkScheduleService(apiService);
    const shiftTemplateService = new ShiftTemplateService(apiService);
    const attendanceService = new AttendanceService(apiService);
    const leaveService = new LeaveService(apiService);
    const compensationService = new CompensationService(apiService);
    const compensationComponentService = new CompensationComponentService(apiService);
    const hrmsOverviewService = new HrmsOverviewService(apiService);
    const payrollService = new PayrollService(apiService);
    const recruitmentService = new RecruitmentService(apiService);
    const projectsService = new ProjectsService(apiService);
    const contractingFinanceOpsService = new ContractingFinanceOpsService(apiService);

    _container = {
      // StaffMember
      staffMemberService,
      staffMemberRepository: new StaffMemberRepository(staffMemberService),
      // EmploymentContract
      employmentContractService,
      employmentContractRepository: new EmploymentContractRepository(employmentContractService),
      // JobDefinition
      jobDefinitionService,
      jobDefinitionRepository: new JobDefinitionRepository(jobDefinitionService),
      // JobGrade
      jobGradeService,
      jobGradeRepository: new JobGradeRepository(jobGradeService),
      // EmploymentRecord
      employmentRecordService,
      employmentRecordRepository: new EmploymentRecordRepository(employmentRecordService),
      // StaffAssignment
      staffAssignmentService,
      staffAssignmentRepository: new StaffAssignmentRepository(staffAssignmentService),
      // StaffCompetency
      staffCompetencyService,
      staffCompetencyRepository: new StaffCompetencyRepository(staffCompetencyService),
      // Qualification
      qualificationService,
      qualificationRepository: new QualificationRepository(qualificationService),
      // Certification
      certificationService,
      certificationRepository: new CertificationRepository(certificationService),
      // StaffAvailability
      staffAvailabilityService,
      staffAvailabilityRepository: new StaffAvailabilityRepository(staffAvailabilityService),
      // PersonalRecord (Sprint 03)
      personalRecordService,
      personalRecordRepository: new PersonalRecordRepository(personalRecordService),
      // StaffDocument (Sprint 03)
      staffDocumentService,
      staffDocumentRepository: new StaffDocumentRepository(staffDocumentService),
      // Schedules & Shifts (Phase 03 Sprint 01)
      workScheduleService,
      workScheduleRepository: new WorkScheduleRepository(workScheduleService),
      shiftTemplateService,
      shiftTemplateRepository: new ShiftTemplateRepository(shiftTemplateService),
      // Attendance (Phase 03 Sprint 02)
      attendanceService,
      attendanceRepository: new AttendanceRepository(attendanceService),
      // Leaves & Balances (Phase 04 Sprint 01)
      leaveService,
      leaveRepository: new LeaveRepository(leaveService),
      // Compensation (Phase 05 Sprint 01)
      compensationService,
      compensationRepository: new CompensationRepository(compensationService),
      // Compensation Components (Phase 05 Sprint 02)
      compensationComponentService,
      compensationComponentRepository: new CompensationComponentRepository(
        compensationComponentService,
      ),
      // Overview & Reports (Phase 05 Sprint 03)
      hrmsOverviewService,
      hrmsOverviewRepository: new HrmsOverviewRepository(hrmsOverviewService),
      // Payroll (Phase 06 Sprint 01)
      payrollService,
      payrollRepository: new PayrollRepository(payrollService),
      // Recruitment & Interviews
      recruitmentService,
      recruitmentRepository: new RecruitmentRepository(recruitmentService),
      // Contracting Operations
      projectsRepository: new ProjectsRepository(projectsService),
      contractingFinanceOpsRepository: new ContractingFinanceOpsRepository(
        contractingFinanceOpsService,
      ),
    };
  }

  return _container;
}

/**
 * Hrms container accessor (for use in components)
 */
export const hrmsContainer = {
  // StaffMember
  get staffMemberRepository() {
    return getHrmsContainer().staffMemberRepository;
  },
  // EmploymentContract
  get employmentContractRepository() {
    return getHrmsContainer().employmentContractRepository;
  },
  // JobDefinition
  get jobDefinitionRepository() {
    return getHrmsContainer().jobDefinitionRepository;
  },
  // JobGrade
  get jobGradeRepository() {
    return getHrmsContainer().jobGradeRepository;
  },
  // EmploymentRecord
  get employmentRecordRepository() {
    return getHrmsContainer().employmentRecordRepository;
  },
  // StaffAssignment
  get staffAssignmentRepository() {
    return getHrmsContainer().staffAssignmentRepository;
  },
  // StaffCompetency
  get staffCompetencyRepository() {
    return getHrmsContainer().staffCompetencyRepository;
  },
  // Qualification
  get qualificationRepository() {
    return getHrmsContainer().qualificationRepository;
  },
  // Certification
  get certificationRepository() {
    return getHrmsContainer().certificationRepository;
  },
  // StaffAvailability
  get staffAvailabilityRepository() {
    return getHrmsContainer().staffAvailabilityRepository;
  },
  // PersonalRecord (Sprint 03)
  get personalRecordRepository() {
    return getHrmsContainer().personalRecordRepository;
  },
  // StaffDocument (Sprint 03)
  get staffDocumentRepository() {
    return getHrmsContainer().staffDocumentRepository;
  },
  // Schedules & Shifts (Phase 03 Sprint 01)
  get workScheduleRepository() {
    return getHrmsContainer().workScheduleRepository;
  },
  get shiftTemplateRepository() {
    return getHrmsContainer().shiftTemplateRepository;
  },
  // Attendance (Phase 03 Sprint 02)
  get attendanceRepository() {
    return getHrmsContainer().attendanceRepository;
  },
  // Leaves & Balances (Phase 04 Sprint 01)
  get leaveRepository() {
    return getHrmsContainer().leaveRepository;
  },
  // Compensation (Phase 05 Sprint 01)
  get compensationRepository() {
    return getHrmsContainer().compensationRepository;
  },
  // Compensation Components (Phase 05 Sprint 02)
  get compensationComponentRepository() {
    return getHrmsContainer().compensationComponentRepository;
  },
  // Overview & Reports (Phase 05 Sprint 03)
  get hrmsOverviewRepository() {
    return getHrmsContainer().hrmsOverviewRepository;
  },
  // Payroll (Phase 06 Sprint 01)
  get payrollRepository() {
    return getHrmsContainer().payrollRepository;
  },
  // Recruitment & Interviews
  get recruitmentRepository() {
    return getHrmsContainer().recruitmentRepository;
  },
  // Contracting Operations
  get projectsRepository() {
    return getHrmsContainer().projectsRepository;
  },
  get contractingFinanceOpsRepository() {
    return getHrmsContainer().contractingFinanceOpsRepository;
  },
};
