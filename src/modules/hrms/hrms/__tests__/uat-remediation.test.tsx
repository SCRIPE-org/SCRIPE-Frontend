import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ar as recruitmentAr } from "../recruitment/locales/recruitment.ar";
import { en as recruitmentEn } from "../recruitment/locales/recruitment.en";
import { ar as staffAr } from "../staff-member/locales/staff-member.ar";
import { en as staffEn } from "../staff-member/locales/staff-member.en";
import { RecruitmentMapper } from "../recruitment/src/data/mappers/RecruitmentMapper";
import { EmploymentRecordMapper } from "../employment-record/src/data/mappers/EmploymentRecordMapper";
import { CandidateHistoryTab } from "../recruitment/src/presentation/components/CandidateHistoryTab";
import { CompensationTab } from "../staff-member/src/presentation/components/CompensationTab";
import { CreateCompensationComponentModal } from "../staff-member/src/presentation/components/CreateCompensationComponentModal";
import { RegisterCompensationModal } from "../staff-member/src/presentation/components/RegisterCompensationModal";
import { StaffCompensationSummary } from "../staff-member/src/domain/entities/CompensationRecord";
import {
  CompensationComponent,
  CompensationComponentsSummary,
} from "../staff-member/src/domain/entities/CompensationComponent";
import {
  validatePositiveMonetaryAmount,
  getValidationErrorText,
} from "../shared/validation/egyptValidation";

let mockLang: "en" | "ar" = "ar";

function lookupKey(obj: Record<string, unknown>, path: string): string | undefined {
  let curr: unknown = obj;
  for (const part of path.split(".")) {
    if (curr && typeof curr === "object" && part in curr) {
      curr = (curr as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof curr === "string" ? curr : undefined;
}

function translateTest(
  key: string,
  fallbackOrParams?: string | Record<string, string>,
  params?: Record<string, string>,
): string {
  const recDict = mockLang === "ar" ? recruitmentAr : recruitmentEn;
  const staffDict = mockLang === "ar" ? staffAr : staffEn;
  let template =
    lookupKey(recDict as unknown as Record<string, unknown>, key) ??
    lookupKey(staffDict as unknown as Record<string, unknown>, key) ??
    (typeof fallbackOrParams === "string" ? fallbackOrParams : key);
  const vars =
    typeof fallbackOrParams === "object" && fallbackOrParams !== null ? fallbackOrParams : params;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replace(`{${k}}`, String(v));
    }
  }
  return template;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLang,
    direction: mockLang === "ar" ? "rtl" : "ltr",
    t: (key: string, a?: string | Record<string, string>, b?: Record<string, string>) =>
      translateTest(key, a, b),
  }),
}));

describe("HRMS Manual UAT Remediation Regression Suite (UAT-002..UAT-012)", () => {
  beforeEach(() => {
    mockLang = "ar";
  });

  it("UAT-002 & UAT-003: RecruitmentMapper preserves notes in list rows and keeps jobDefinitionTitle distinct from appliedJobTitle", () => {
    const listItem = RecruitmentMapper.toListEntity({
      id: "cand-1",
      candidateCode: "CND-000001",
      fullName: "يوسف أحمد عبد الله",
      status: "Accepted",
      notes: "توصية بالتعيين الفوري",
      appliedJobTitle: "Recruitment Specialist",
      jobDefinitionId: null,
      jobDefinitionTitle: null,
      createdAt: "2026-11-29T10:00:00Z",
    });
    expect(listItem.notes).toBe("توصية بالتعيين الفوري");

    const detail = RecruitmentMapper.toEntity({
      id: "cand-1",
      candidateCode: "CND-000001",
      fullName: "يوسف أحمد عبد الله",
      status: "Accepted",
      notes: "توصية بالتعيين الفوري",
      appliedJobTitle: "Recruitment Specialist",
      jobDefinitionId: null,
      jobDefinitionTitle: null,
      createdAt: "2026-11-29T10:00:00Z",
    });
    expect(detail.appliedJobTitle).toBe("Recruitment Specialist");
    expect(detail.jobDefinitionTitle).toBeNull();
  });

  it("UAT-007: RecruitmentMapper maps rescheduleReason explicitly without falling back to scheduled dates", () => {
    const interview = RecruitmentMapper.toInterviewEntity({
      id: "int-1",
      roundNumber: 1,
      interviewType: "HR",
      scheduledStartUtc: "2026-11-30T10:00:00Z",
      status: "Scheduled",
      notes: "تقييم أولي",
      rescheduleReason: "ضغط عمل",
    });
    expect(interview.rescheduleReason).toBe("ضغط عمل");
    expect(interview.notes).toBe("تقييم أولي");
  });

  it("UAT-004 & UAT-005: CandidateHistoryTab localizes timeline descriptions in Arabic and hides same-status transitions", () => {
    const created = RecruitmentMapper.toActivityEntity({
      id: "act-1",
      activityType: "ProfileUpdated",
      description: "Candidate profile updated for يوسف أحمد عبد الله.",
      previousStatus: "New",
      newStatus: "New",
      occurredAtUtc: "2026-11-29T10:05:00Z",
    });
    const rescheduled = RecruitmentMapper.toActivityEntity({
      id: "act-2",
      activityType: "InterviewRescheduled",
      description:
        "Interview Round #1 (HR) rescheduled from 2026-11-30 10:00 UTC to 2026-12-01 12:00 UTC.",
      previousStatus: "InterviewScheduled",
      newStatus: "InterviewScheduled",
      details: "ضغط عمل",
      occurredAtUtc: "2026-11-29T11:00:00Z",
    });
    const converted = RecruitmentMapper.toActivityEntity({
      id: "act-3",
      activityType: "ConvertedToEmployee",
      description: "Converted to Employee EMP-000004 (Hire Date: 2026-11-29, Status: Active).",
      previousStatus: "Accepted",
      newStatus: "Hired",
      occurredAtUtc: "2026-11-29T12:00:00Z",
    });

    const { container } = render(
      <CandidateHistoryTab activities={[created, rescheduled, converted]} />,
    );

    const text = container.textContent ?? "";
    expect(text).toContain("تم تحديث ملف المرشح يوسف أحمد عبد الله.");
    expect(text).toContain("تمت إعادة جدولة الجولة #1");
    expect(text).toContain("ضغط عمل");
    expect(text).toContain("تم التحويل إلى الموظف EMP-000004");
    expect(text).toContain("تم التعيين");
    expect(text).not.toContain("New → New");
    expect(text).not.toContain("InterviewScheduled → InterviewScheduled");
    expect(text).not.toContain("Hired");
  });

  it("UAT-008: EmploymentRecordMapper carries staffMemberCode and staffMemberName", () => {
    const record = EmploymentRecordMapper.fromJsonToEntity({
      id: "er-1",
      staffMemberId: "staff-4",
      staffMemberCode: "EMP-000004",
      staffMemberName: "يوسف أحمد عبد الله",
      employmentType: "FullTime",
      startDate: new Date("2026-11-29T00:00:00Z"),
      endDate: undefined as unknown as Date,
      createdAt: "2026-11-29T10:00:00Z",
      modifiedAt: undefined,
    });
    expect(record.staffMemberCode).toBe("EMP-000004");
    expect(record.staffMemberName).toBe("يوسف أحمد عبد الله");
  });

  it("UAT-011: Positive monetary validator rejects invalid amounts with exact localized messages", () => {
    for (const invalid of ["", "0", "-500", "abc", "12.345", "9999999999999"]) {
      const res = validatePositiveMonetaryAmount(invalid);
      expect(res.isValid).toBe(false);
      expect(getValidationErrorText(res, "en").length).toBeGreaterThan(0);
      expect(getValidationErrorText(res, "ar").length).toBeGreaterThan(0);
    }

    const zeroRes = validatePositiveMonetaryAmount("0");
    expect(getValidationErrorText(zeroRes, "en")).toBe("Amount must be greater than 0.");
    expect(getValidationErrorText(zeroRes, "ar")).toBe("يجب إدخال مبلغ موجب أكبر من صفر.");

    const negRes = validatePositiveMonetaryAmount("-100");
    expect(getValidationErrorText(negRes, "en")).toBe("Amount must be greater than 0.");
    expect(getValidationErrorText(negRes, "ar")).toBe("يجب إدخال مبلغ موجب أكبر من صفر.");

    expect(validatePositiveMonetaryAmount("12000.50")).toEqual({
      isValid: true,
      normalized: "12000.5",
    });
  });

  it("UAT-010 & UAT-012: CompensationTab renders full Arabic labels without English fallback leakage and exposes Edit & Revise actions", () => {
    const rateDto = {
      id: "rate-1",
      staffMemberId: "staff-4",
      wageBasis: "Monthly" as const,
      baseRate: 12000,
      currency: "EGP",
      effectiveFrom: "2026-11-29",
      effectiveTo: null,
      sourceContractId: null,
      sourceContractNumber: null,
      changeReason: "Initial Salary Registration",
      notes: null,
      isActive: true,
      createdAt: "2026-11-29T10:00:00Z",
    };

    const summary = new StaffCompensationSummary({
      staffMemberId: "staff-4",
      staffName: "يوسف أحمد عبد الله",
      source: "CompensationRecord",
      activeRate: rateDto,
      history: [rateDto],
    });

    const compDto = {
      id: "comp-1",
      staffMemberId: "staff-4",
      category: "Allowance" as const,
      frequency: "MonthlyRecurring" as const,
      title: "بدل انتقال",
      code: null,
      amount: 1000,
      currency: "EGP",
      effectiveFrom: "2026-11-29",
      effectiveTo: null,
      isTaxable: false,
      isSubjectToSocialInsurance: false,
      status: "Active" as const,
      createdAt: "2026-11-29T10:00:00Z",
    };

    const compSummary = new CompensationComponentsSummary({
      staffMemberId: "staff-4",
      totalAllowances: 1000,
      totalBonuses: 0,
      totalCommissions: 0,
      totalDeductions: 0,
      currency: "EGP",
      items: [compDto],
    });

    const { container } = render(
      <CompensationTab
        summary={summary}
        componentsSummary={compSummary}
        isLoading={false}
        canManage={true}
        canViewSalary={true}
        canManageComponents={true}
        staffMemberId="staff-4"
        onRegisterRate={vi.fn()}
        onCreateComponent={vi.fn()}
        onUpdateComponent={vi.fn()}
        onReviseComponent={vi.fn()}
        onCancelComponent={vi.fn()}
        onRefresh={vi.fn()}
      />,
    );

    const text = container.textContent ?? "";
    expect(text).toContain("شهري");
    expect(text).toContain("بدل");
    expect(text).toContain("Initial Salary Registration"); // User free text preserved
    expect(text).toContain("تعديل");
    expect(text).toContain("مراجعة بتاريخ لاحق");
    expect(text).not.toContain("Monthly");
    expect(text).not.toContain("Allowance");
    expect(text).not.toContain("Restricted");
  });

  it("UAT-011 & UAT-012: Modals enforce positive validation in Arabic and offer one-click Future Revision when payroll snapshot is finalized", async () => {
    const onRegister = vi.fn().mockResolvedValue(undefined);
    render(
      <RegisterCompensationModal
        isOpen={true}
        onClose={vi.fn()}
        staffMemberId="staff-4"
        onSubmit={onRegister}
      />,
    );

    fireEvent.click(screen.getByText("تسجيل الأجر"));
    expect(await screen.findByText("يجب إدخال مبلغ موجب أكبر من صفر.")).toBeTruthy();
    expect(onRegister).not.toHaveBeenCalled();

    const comp = new CompensationComponent({
      id: "comp-1",
      staffMemberId: "staff-4",
      category: "Allowance",
      frequency: "MonthlyRecurring",
      title: "بدل انتقال",
      code: null,
      amount: 1000,
      currency: "EGP",
      effectiveFrom: "2026-11-01",
      effectiveTo: null,
      isTaxable: false,
      isSubjectToSocialInsurance: false,
      status: "Active",
      createdAt: "2026-11-01T10:00:00Z",
    });

    const onUpdate = vi
      .fn()
      .mockRejectedValue(
        new Error("FinalizedPayrollSnapshotLocked: Cannot edit after finalized payroll."),
      );
    const onSwitchToRevise = vi.fn();

    render(
      <CreateCompensationComponentModal
        isOpen={true}
        onClose={vi.fn()}
        staffMemberId="staff-4"
        mode="edit"
        initialComponent={comp}
        onSubmit={vi.fn()}
        onUpdate={onUpdate}
        onSwitchToRevise={onSwitchToRevise}
      />,
    );

    fireEvent.click(screen.getByText("حفظ التعديلات"));
    const reviseSwitchBtn = await screen.findByText("إنشاء تعديل بتاريخ مستقبلي بدلاً من ذلك");
    fireEvent.click(reviseSwitchBtn);
    await waitFor(() => expect(onSwitchToRevise).toHaveBeenCalledOnce());
  });
});
