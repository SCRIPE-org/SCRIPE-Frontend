import { describe, expect, it } from "vitest";
import { StaffMember } from "../domain/entities/StaffMember";
import { StaffMemberMapper } from "../data/mappers/StaffMemberMapper";
import { StaffMemberModel } from "../data/models/StaffMemberModel";
import { EmploymentContract } from "../domain/entities/EmploymentContract";
import { EmploymentContractMapper } from "../data/mappers/EmploymentContractMapper";
import { StaffPersonalRecord } from "../domain/entities/StaffPersonalRecord";
import { PersonalRecordMapper } from "../data/mappers/PersonalRecordMapper";
import { StaffDocument } from "../domain/entities/StaffDocument";
import { StaffDocumentMapper } from "../data/mappers/StaffDocumentMapper";
import { JobDefinition } from "../../../jobs/src/domain/entities/JobDefinition";
import { JobGrade } from "../../../jobs/src/domain/entities/JobGrade";
import { en as staffEn } from "../../locales/staff-member.en";
import { ar as staffAr } from "../../locales/staff-member.ar";
import { en as jobsEn } from "../../../jobs/locales/jobs.en";
import { ar as jobsAr } from "../../../jobs/locales/jobs.ar";

describe("HRMS Phase 01: Frontend Presentation & Domain Gates", () => {
  describe("StaffMember Entity Invariants", () => {
    it("correctly models Phase 01 employee properties and computed fields", () => {
      const employee = new StaffMember({
        id: "emp-guid-1",
        firstName: "Tariq",
        lastName: "Al-Mansoor",
        email: "tariq@scripe.org",
        phone: "+966501234567",
        jobTitle: "Senior Coach",
        employeeCode: "EMP-000042",
        hireDate: "2026-01-15T00:00:00Z",
        homeBranchId: "branch-1",
        homeBranchName: "Riyadh Flagship",
        primaryDepartmentId: "dept-1",
        primaryDepartmentName: "Football Academy",
        additionalDepartmentIds: ["dept-2"],
        additionalDepartmentNames: ["Fitness"],
        jobDefinitionId: "job-1",
        jobGradeId: "grade-1",
        jobGradeLabel: "Grade 3 - Senior",
        directManagerId: "mgr-1",
        directManagerName: "Captain Zaid",
        status: "Active",
        isActive: true,
        createdAt: "2026-01-15T08:00:00Z",
      });

      expect(employee.id).toBe("emp-guid-1");
      expect(employee.displayName).toBe("Tariq Al-Mansoor");
      expect(employee.employeeCode).toBe("EMP-000042");
      expect(employee.homeBranchName).toBe("Riyadh Flagship");
      expect(employee.primaryDepartmentName).toBe("Football Academy");
      expect(employee.jobGradeLabel).toBe("Grade 3 - Senior");
      expect(employee.directManagerName).toBe("Captain Zaid");
      expect(employee.status).toBe("Active");
      expect(employee.initials).toBe("TA");
    });

    it("handles missing optional values with safe fallback defaults", () => {
      const employee = new StaffMember({
        id: "emp-guid-2",
        firstName: "Layla",
        lastName: "",
        isActive: true,
        createdAt: "2026-02-01T00:00:00Z",
      });

      expect(employee.displayName).toBe("Layla");
      expect(employee.employeeCode).toBe("EMP-EMP-GU");
      expect(employee.homeBranchName).toBe("—");
      expect(employee.primaryDepartmentName).toBe("—");
      expect(employee.jobGradeLabel).toBe("—");
      expect(employee.directManagerName).toBe("—");
      expect(employee.status).toBe("Active");
      expect(employee.initials).toBe("L");
    });

    it("supports multi-part Arabic Full Legal Name and computes multi-token initials", () => {
      const arabicFullName = "أحمد محمد عبد الرحمن السيد";
      const employee = new StaffMember({
        id: "emp-guid-arabic",
        fullName: arabicFullName,
        firstName: "أحمد",
        lastName: "السيد",
        isActive: true,
        createdAt: "2026-03-01T00:00:00Z",
      });

      expect(employee.fullName).toBe(arabicFullName);
      expect(employee.displayName).toBe(arabicFullName);
      expect(employee.initials).toBe("أا");
    });

    it("synchronizes displayName and initials through immutable copyWith updates", () => {
      const initial = new StaffMember({
        id: "emp-sync-1",
        fullName: "ليلى محمود مصطفى السعيد",
        isActive: true,
        createdAt: "2026-03-01T00:00:00Z",
      });

      expect(initial.displayName).toBe("ليلى محمود مصطفى السعيد");
      expect(initial.initials).toBe("لا");

      const updated = initial.copyWith({
        fullName: "ليلى محمود مصطفى الشافعي",
      });

      expect(updated.id).toBe("emp-sync-1");
      expect(updated.displayName).toBe("ليلى محمود مصطفى الشافعي");
      expect(updated.initials).toBe("لا");
    });
  });

  describe("StaffMemberMapper Transformation", () => {
    it("round-trips StaffMemberModel to StaffMember entity seamlessly", () => {
      const model = new StaffMemberModel(
        "guid-101",
        "user-101",
        "Omar",
        "Farooq",
        "omar@scripe.org",
        "+966555123456",
        "Operations Lead",
        "EMP-000101",
        "2026-03-01T00:00:00Z",
        "branch-jeddah",
        "Jeddah Center",
        "dept-ops",
        "Operations",
        ["dept-logistics"],
        ["Logistics"],
        "job-ops-lead",
        "grade-lead",
        "Grade 4 - Lead",
        "mgr-dir",
        "Director Samer",
        "Active",
        true,
        "2026-03-01T09:00:00Z",
        null,
      );

      const entity = StaffMemberMapper.toEntity(model);

      expect(entity.id).toBe("guid-101");
      expect(entity.employeeCode).toBe("EMP-000101");
      expect(entity.homeBranchName).toBe("Jeddah Center");
      expect(entity.primaryDepartmentName).toBe("Operations");
      expect(entity.jobGradeLabel).toBe("Grade 4 - Lead");
      expect(entity.directManagerName).toBe("Director Samer");
      expect(entity.additionalDepartmentNames).toEqual(["Logistics"]);
    });
  });

  describe("Job Definitions & Grades Domain Entities", () => {
    it("validates JobDefinition properties and description fallback", () => {
      const job = new JobDefinition({
        id: "job-1",
        code: "COACH-SR",
        title: "Senior Head Coach",
        description: "Oversees technical staff",
        isActive: true,
        createdAt: "2026-01-01T00:00:00Z",
      });

      expect(job.code).toBe("COACH-SR");
      expect(job.title).toBe("Senior Head Coach");
      expect(job.description).toBe("Oversees technical staff");
      expect(job.isActive).toBe(true);
    });

    it("validates JobGrade properties and display ordering", () => {
      const grade = new JobGrade({
        id: "grade-1",
        code: "GR-03",
        label: "Grade 3 - Senior Specialist",
        level: 3,
        description: null,
        isActive: true,
        createdAt: "2026-01-01T00:00:00Z",
      });

      expect(grade.code).toBe("GR-03");
      expect(grade.label).toBe("Grade 3 - Senior Specialist");
      expect(grade.level).toBe(3);
      expect(grade.description).toBe("");
    });
  });

  describe("Bilingual Locale Parity (EN / AR)", () => {
    it("ensures key structure parity between English and Arabic staff-member translations", () => {
      expect(Object.keys(staffEn.staffMember.fields).sort()).toEqual(
        Object.keys(staffAr.staffMember.fields).sort(),
      );
      expect(staffAr.staffMember.fields.employeeCode).toBeTruthy();
      expect(staffAr.staffMember.fields.homeBranch).toBeTruthy();
      expect(staffAr.staffMember.fields.primaryDepartment).toBeTruthy();
      expect(staffAr.staffMember.fields.directManager).toBeTruthy();
    });

    it("ensures key structure parity between English and Arabic jobs translations", () => {
      expect(Object.keys(jobsEn.jobPositions.fields).sort()).toEqual(
        Object.keys(jobsAr.jobPositions.fields).sort(),
      );
      expect(Object.keys(jobsEn.jobGrades.fields).sort()).toEqual(
        Object.keys(jobsAr.jobGrades.fields).sort(),
      );
    });

    it("ensures key structure parity for Employment Contracts (EN / AR)", () => {
      expect(Object.keys(staffEn.staffMember.contracts.fields).sort()).toEqual(
        Object.keys(staffAr.staffMember.contracts.fields).sort(),
      );
      expect(Object.keys(staffEn.staffMember.contracts.types).sort()).toEqual(
        Object.keys(staffAr.staffMember.contracts.types).sort(),
      );
      expect(Object.keys(staffEn.staffMember.contracts.statuses).sort()).toEqual(
        Object.keys(staffAr.staffMember.contracts.statuses).sort(),
      );
    });
  });

  describe("Phase 02 Sprint 02: Employment Contract Invariants", () => {
    it("correctly models EmploymentContract properties, tenure, and expiry computation", () => {
      const now = new Date();
      const inTenDays = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString();

      const contract = new EmploymentContract({
        id: "contract-guid-1",
        staffMemberId: "staff-guid-1",
        contractNumber: "CNT-2026-0001",
        contractType: "FixedTerm",
        status: "Active",
        startDate: "2026-01-01T00:00:00Z",
        endDate: inTenDays,
        signedDate: "2025-12-28T00:00:00Z",
        jobTitle: "Senior Football Tactician",
        legalEmployerName: "SCRIPE Sports Academy LLC",
        workingHoursPerWeek: 40,
        noticePeriodDays: 30,
        baseSalary: 35000,
        currency: "EGP",
        documentMediaId: "media-uuid-1",
        documentFileName: "contract_signed.pdf",
        notes: "Subject to annual performance review",
        isActive: true,
        expiringSoon: true,
        isExpired: false,
        createdAt: "2025-12-28T10:00:00Z",
      });

      expect(contract.id).toBe("contract-guid-1");
      expect(contract.contractNumber).toBe("CNT-2026-0001");
      expect(contract.contractType).toBe("FixedTerm");
      expect(contract.status).toBe("Active");
      expect(contract.baseSalary).toBe(35000);
      expect(contract.currency).toBe("EGP");
      expect(contract.workingHoursPerWeek).toBe(40);
      expect(contract.noticePeriodDays).toBe(30);
      expect(contract.legalEmployerName).toBe("SCRIPE Sports Academy LLC");
      expect(contract.isActive).toBe(true);
      expect(contract.expiringSoon).toBe(true);
      expect(contract.isExpired).toBe(false);
    });

    it("maps raw EmploymentContractModel DTO to EmploymentContract entity correctly", () => {
      const dto = {
        id: "dto-guid-99",
        staffMemberId: "staff-guid-99",
        contractNumber: "CNT-2026-0099",
        contractType: "IndefiniteTerm" as const,
        status: "Active" as const,
        startDate: "2026-02-01T00:00:00Z",
        endDate: null,
        signedDate: "2026-01-30T00:00:00Z",
        jobTitle: null,
        jobGradeId: null,
        legalEmployerName: null,
        workingHoursPerWeek: null,
        noticePeriodDays: null,
        baseSalary: null,
        currency: null,
        documentMediaId: null,
        documentFileName: null,
        notes: null,
        previousContractId: null,
        amendmentReason: null,
        isActive: true,
        expiringSoon: false,
        isExpired: false,
        createdAt: "2026-01-30T10:00:00Z",
      };

      const entity = EmploymentContractMapper.toEntity(dto);

      expect(entity.id).toBe("dto-guid-99");
      expect(entity.contractNumber).toBe("CNT-2026-0099");
      expect(entity.contractType).toBe("IndefiniteTerm");
      expect(entity.endDate).toBeNull();
      expect(entity.baseSalary).toBeNull();
      expect(entity.currency).toBe("EGP");
      expect(entity.workingHoursPerWeek).toBe(40);
      expect(entity.noticePeriodDays).toBe(30);
    });
  });

  describe("Phase 02 Sprint 03: Personal Records & Documents Invariants", () => {
    it("correctly models StaffPersonalRecord entity and preserves privacy masking status", () => {
      const record = new StaffPersonalRecord({
        id: "rec-guid-1",
        staffMemberId: "staff-guid-1",
        dateOfBirth: "1990-05-15T00:00:00Z",
        gender: "Male",
        nationality: "Egyptian",
        maritalStatus: "Married",
        militaryStatus: "Exempted",
        nationalId: "2900515******4",
        socialInsuranceNumber: "123456***",
        taxId: "987-654-***",
        emergencyContactName: "Mona Al-Sayed",
        emergencyContactRelationship: "Spouse",
        emergencyContactPhone: "+201012345678",
        dependentsCount: 2,
        bankName: "National Bank of Egypt",
        bankAccountNumber: "************5678",
        iban: "EG12***********5678",
        swiftCode: "NBEGEGCX",
        medicalFitnessStatus: "Fit",
        medicalCertificateExpiryDate: "2027-05-15T00:00:00Z",
        medicalRestrictions: "No heavy lifting over 25kg",
        notes: "Restricted to pitch-side coaching only",
        isMasked: true,
        createdAt: "2026-01-10T10:00:00Z",
      });

      expect(record.id).toBe("rec-guid-1");
      expect(record.staffMemberId).toBe("staff-guid-1");
      expect(record.nationality).toBe("Egyptian");
      expect(record.militaryStatus).toBe("Exempted");
      expect(record.nationalId).toBe("2900515******4");
      expect(record.isMasked).toBe(true);
      expect(record.dependentsCount).toBe(2);
      expect(record.bankName).toBe("National Bank of Egypt");
      expect(record.medicalFitnessStatus).toBe("Fit");
      expect(record.medicalRestrictions).toBe("No heavy lifting over 25kg");
    });

    it("maps raw PersonalRecordModel DTO to StaffPersonalRecord entity correctly", () => {
      const dto = {
        id: "dto-rec-1",
        staffMemberId: "staff-1",
        dateOfBirth: null,
        gender: null,
        nationality: null,
        maritalStatus: null,
        militaryStatus: "Completed",
        nationalId: null,
        socialInsuranceNumber: null,
        taxId: null,
        emergencyContactName: null,
        emergencyContactRelationship: null,
        emergencyContactPhone: null,
        dependentsCount: 0,
        bankName: null,
        bankAccountNumber: null,
        iban: null,
        swiftCode: null,
        medicalFitnessStatus: "FitWithRestrictions",
        medicalCertificateExpiryDate: null,
        medicalRestrictions: "Requires hydration breaks",
        notes: null,
        isMasked: false,
        createdAt: "2026-02-01T00:00:00Z",
        modifiedAt: null,
      };

      const entity = PersonalRecordMapper.toEntity(dto);

      expect(entity.id).toBe("dto-rec-1");
      expect(entity.militaryStatus).toBe("Completed");
      expect(entity.medicalFitnessStatus).toBe("FitWithRestrictions");
      expect(entity.medicalRestrictions).toBe("Requires hydration breaks");
      expect(entity.isMasked).toBe(false);
      expect(entity.dependentsCount).toBe(0);
    });

    it("correctly models StaffDocument entity and expiry flags", () => {
      const doc = new StaffDocument({
        id: "doc-guid-1",
        staffMemberId: "staff-guid-1",
        documentType: "NationalIdCard",
        title: "Egyptian National ID Front & Back",
        documentMediaId: "media-uuid-101",
        fileName: "national_id.pdf",
        fileSize: 1048576,
        mimeType: "application/pdf",
        issueDate: "2020-01-01T00:00:00Z",
        expiryDate: "2027-01-01T00:00:00Z",
        isConfidential: true,
        notes: "Verified against original civil card",
        isExpired: false,
        expiringSoon: false,
        createdAt: "2026-01-10T12:00:00Z",
      });

      expect(doc.id).toBe("doc-guid-1");
      expect(doc.documentType).toBe("NationalIdCard");
      expect(doc.title).toBe("Egyptian National ID Front & Back");
      expect(doc.fileName).toBe("national_id.pdf");
      expect(doc.fileSize).toBe(1048576);
      expect(doc.isConfidential).toBe(true);
      expect(doc.isExpired).toBe(false);
      expect(doc.expiringSoon).toBe(false);
    });

    it("maps raw StaffDocumentModel DTO to StaffDocument entity correctly", () => {
      const dto = {
        id: "dto-doc-2",
        staffMemberId: "staff-guid-2",
        documentType: "MedicalFitnessCertificate",
        title: "Pre-employment Medical Certificate",
        documentMediaId: "media-uuid-202",
        fileName: "fit_cert.pdf",
        fileSize: null,
        mimeType: null,
        issueDate: null,
        expiryDate: null,
        isConfidential: true,
        notes: null,
        isExpired: true,
        expiringSoon: false,
        createdAt: "2025-01-01T00:00:00Z",
      };

      const entity = StaffDocumentMapper.toEntity(dto);

      expect(entity.id).toBe("dto-doc-2");
      expect(entity.documentType).toBe("MedicalFitnessCertificate");
      expect(entity.isExpired).toBe(true);
      expect(entity.isConfidential).toBe(true);
      expect(entity.fileSize).toBeNull();
    });
  });
});
