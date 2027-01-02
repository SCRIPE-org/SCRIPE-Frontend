import { describe, expect, it } from "vitest";
import { ar as staffAssignmentAr } from "../../locales/staff-assignment.ar";
import { en as staffAssignmentEn } from "../../locales/staff-assignment.en";
import {
  formatOrgUnitOptionLabel,
  resolveSafeOrgUnitLabel,
} from "../presentation/viewmodels/useStaffAssignmentViewModel";

function leafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...leafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

describe("Staff Assignment org-unit lookup & localization", () => {
  it("formats branch and department labels cleanly in EN and AR", () => {
    const branch = { id: "enc-branch-1", name: "Cairo Main Branch" };
    const dept = {
      id: "enc-dept-1",
      code: "DEPT-HR",
      name: "Human Resources",
      nameEn: "Human Resources",
      nameAr: "الموارد البشرية",
    };

    expect(formatOrgUnitOptionLabel(branch, "branch", "en", "Branch")).toBe(
      "Branch: Cairo Main Branch",
    );
    expect(formatOrgUnitOptionLabel(dept, "department", "ar", "قسم")).toBe(
      "قسم: [DEPT-HR] الموارد البشرية",
    );
  });

  it("never exposes raw encrypted IDs when resolving unknown org-unit values", () => {
    const map = new Map<string, string>([["enc-branch-1", "Branch: Cairo Main Branch"]]);
    expect(resolveSafeOrgUnitLabel("enc-branch-1", map, "Organization Unit")).toBe(
      "Branch: Cairo Main Branch",
    );
    expect(
      resolveSafeOrgUnitLabel(
        "CfDJ8K9sEncryptedCiphertextValueNeverShowToUsers",
        map,
        "Organization Unit",
      ),
    ).toBe("Organization Unit");
    expect(resolveSafeOrgUnitLabel("", map, "Organization Unit")).toBe("—");
  });

  it("maintains exact EN/AR locale parity with native Arabic text", () => {
    expect(leafKeys(staffAssignmentAr).sort()).toEqual(leafKeys(staffAssignmentEn).sort());
    expect(staffAssignmentAr.staffAssignment.placeholders.organizationUnitId).toBe(
      "ابحث واختر الفرع أو القسم",
    );
    expect(staffAssignmentEn.staffAssignment.placeholders.organizationUnitId).toBe(
      "Search and select branch or department",
    );
    expect(JSON.stringify(staffAssignmentAr)).not.toMatch(/\\u[0-9a-fA-F]{4}/);
  });
});
