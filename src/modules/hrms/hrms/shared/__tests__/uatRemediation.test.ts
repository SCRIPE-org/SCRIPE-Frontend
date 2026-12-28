import { describe, expect, it } from "vitest";
import { JobGradeModel } from "../../jobs/src/data/models/JobGradeModel";
import { resolveDefaultAttendanceTimezone } from "../utils/attendanceTimezone";
import {
  formatHrmsDate,
  formatHrmsDateTime,
  formatTimeInTimezone,
  getHrmsDateLocale,
  toDateInputSlice,
  toLocalDateInputValue,
  zonedLocalDateTimeToIso,
} from "../utils/hrmsDateFormat";
import { PayrollRun } from "../../payroll/src/domain/entities/PayrollEntities";
import { ar as staffAr } from "../../staff-member/locales/staff-member.ar";
import { en as staffEn } from "../../staff-member/locales/staff-member.en";
import { en as recruitmentEn } from "../../recruitment/locales/recruitment.en";
import { ar as recruitmentAr } from "../../recruitment/locales/recruitment.ar";
import { en as compEn } from "../../staff-competency/locales/staff-competency.en";
import { ar as compAr } from "../../staff-competency/locales/staff-competency.ar";
import { en as qualEn } from "../../qualification/locales/qualification.en";
import { ar as qualAr } from "../../qualification/locales/qualification.ar";
import { en as leavesEn } from "../../leaves/locales/leaves.en";
import { ar as leavesAr } from "../../leaves/locales/leaves.ar";
import { en as overviewEn } from "../../overview/locales/overview.en";
import { ar as overviewAr } from "../../overview/locales/overview.ar";
import { en as payrollEn } from "../../payroll/locales/payroll.en";
import { ar as payrollAr } from "../../payroll/locales/payroll.ar";

describe("HRMS UAT Remediation Regressions", () => {
  it("H1: JobGradeModel maps backend sortOrder into frontend level cleanly", () => {
    const fromBackend = JobGradeModel.fromJson({
      id: "jg-1",
      code: "TG-01",
      label: "Executive",
      sortOrder: 4,
      isActive: true,
      createdAt: "2026-12-01T00:00:00Z",
    });
    expect(fromBackend.level).toBe(4);
    expect(fromBackend.toJson().sortOrder).toBe(4);
  });

  it("M5: Arabic ended and terminated labels are distinct", () => {
    expect(staffAr.staffMember.status.ended).not.toBe(staffAr.staffMember.status.terminated);
    expect(staffEn.staffMember.status.ended).not.toBe(staffEn.staffMember.status.terminated);
  });

  it("M6: resolveDefaultAttendanceTimezone returns non-empty valid timezone", () => {
    const tz = resolveDefaultAttendanceTimezone("ar");
    expect(tz.length).toBeGreaterThan(0);
    expect(typeof tz).toBe("string");
  });

  it("L1: Sports-specific placeholders removed from HRMS forms and locales", () => {
    expect(staffEn.staffMember.placeholders.jobTitle).not.toMatch(/coach/i);
    expect(staffAr.staffMember.placeholders.jobTitle).not.toMatch(/مدرب/);
    expect(recruitmentEn.recruitment.form.appliedJobTitlePlaceholder).not.toMatch(/goalkeeper|academy/i);
    expect(recruitmentAr.recruitment.form.appliedJobTitlePlaceholder).not.toMatch(/مرمى|أكاديمية/);
    expect(compEn.staffCompetency.placeholders.competencyName).not.toMatch(/goalkeeping/i);
    expect(compAr.staffCompetency.placeholders.competencyName).not.toMatch(/حراسة المرمى/);
    expect(qualEn.qualification.placeholders.title).not.toMatch(/sport|coach|football/i);
    expect(qualAr.qualification.placeholders.title).not.toMatch(/رياض|مدرب|كرة/);
  });

  it("H5: Nationality placeholder locale keys exist in both EN and AR", () => {
    expect(staffEn.staffMember.profile.nationalityPlaceholder).toBeTruthy();
    expect(staffAr.staffMember.profile.nationalityPlaceholder).toBeTruthy();
  });

  it("M2: formatHrmsDate formats DD/MM/YYYY consistently in EN and AR without UTC shift", () => {
    expect(getHrmsDateLocale("en")).toBe("en-GB");
    expect(getHrmsDateLocale("ar")).toBe("ar-EG");
    expect(formatHrmsDate("2026-12-01", "en")).toBe("01/12/2026");
    expect(formatHrmsDate("2026-12-01", "ar")).toMatch(/2026|٢٠٢٦/);
    expect(formatHrmsDateTime("2026-12-01T07:15:00Z", "en")).toContain("01/12/2026");
    expect(formatHrmsDate(null, "en")).toBe("—");
  });

  it("L5: PayrollRun treats Draft, NeedsReview and ReadyForApproval as unfinalized drafts", () => {
    const base = {
      id: "run-1",
      payrollPeriodId: "p-1",
      periodName: "December 2026",
      title: "December 2026",
      runNumber: "PR-2026-12-01",
      totalGrossEarnings: 50000,
      totalNetPay: 38618.21,
      totalStaffCount: 2,
      needsReviewCount: 1,
      calculatedAtUtc: "2026-12-22T00:00:00Z",
    };
    expect(new PayrollRun({ ...base, status: "Draft" }).isDraft).toBe(true);
    expect(new PayrollRun({ ...base, status: "NeedsReview" }).isDraft).toBe(true);
    expect(new PayrollRun({ ...base, status: "ReadyForApproval" }).isDraft).toBe(true);
    expect(new PayrollRun({ ...base, status: "Finalized" }).isDraft).toBe(false);
    expect(new PayrollRun({ ...base, status: "Finalized" }).isFinalized).toBe(true);
  });

  it("Autonomous QA: timezone-safe date and time helpers handle Cairo winter offset and slicing", () => {
    expect(toLocalDateInputValue(new Date(2026, 0, 5, 0, 15, 0))).toBe("2026-01-05");
    expect(toDateInputSlice("2026-12-28T09:30:00Z")).toBe("2026-12-28");
    expect(toDateInputSlice(null)).toBe("");
    // Africa/Cairo is UTC+2 in December (winter time)
    expect(formatTimeInTimezone("2026-12-28T07:30:00Z", "Africa/Cairo")).toBe("09:30");
    expect(zonedLocalDateTimeToIso("2026-12-28", "09:30", "Africa/Cairo")).toBe(
      "2026-12-28T07:30:00.000Z",
    );
  });

  it("Autonomous QA: newly localized picker, holiday, overview, and payroll modal keys have EN/AR parity", () => {
    expect(Object.keys(staffEn.staffMember.pickers).sort()).toEqual(
      Object.keys(staffAr.staffMember.pickers).sort(),
    );
    expect(staffEn.staffMember.quickAdd.createError).toBeTruthy();
    expect(staffAr.staffMember.quickAdd.createError).toBeTruthy();
    expect(staffEn.staffMember.documentsSection.deleteFailed).toBeTruthy();
    expect(staffAr.staffMember.documentsSection.deleteFailed).toBeTruthy();
    expect(leavesEn.leaves.holidays.deleteTitle).toBeTruthy();
    expect(leavesAr.leaves.holidays.deleteTitle).toBeTruthy();
    expect(leavesEn.leaves.holidays.selectedBranch).toBeTruthy();
    expect(leavesAr.leaves.holidays.selectedBranch).toBeTruthy();
    expect(overviewEn.hrms.overview.asOfDate).toBeTruthy();
    expect(overviewAr.hrms.overview.asOfDate).toBeTruthy();
    expect(payrollEn.hrms.payroll.finalizeError).toBeTruthy();
    expect(payrollAr.hrms.payroll.finalizeError).toBeTruthy();
    expect(payrollEn.hrms.payroll.paymentError).toBeTruthy();
    expect(payrollAr.hrms.payroll.paymentError).toBeTruthy();
  });
});
