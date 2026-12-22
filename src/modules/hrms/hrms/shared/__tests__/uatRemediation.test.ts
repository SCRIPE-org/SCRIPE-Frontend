import { describe, expect, it } from "vitest";
import { JobGradeModel } from "../../jobs/src/data/models/JobGradeModel";
import { resolveDefaultAttendanceTimezone } from "../utils/attendanceTimezone";
import { ar as staffAr } from "../../staff-member/locales/staff-member.ar";
import { en as staffEn } from "../../staff-member/locales/staff-member.en";
import { en as recruitmentEn } from "../../recruitment/locales/recruitment.en";
import { ar as recruitmentAr } from "../../recruitment/locales/recruitment.ar";
import { en as compEn } from "../../staff-competency/locales/staff-competency.en";
import { ar as compAr } from "../../staff-competency/locales/staff-competency.ar";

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
  });

  it("H5: Nationality placeholder locale keys exist in both EN and AR", () => {
    expect(staffEn.staffMember.profile.nationalityPlaceholder).toBeTruthy();
    expect(staffAr.staffMember.profile.nationalityPlaceholder).toBeTruthy();
  });
});
