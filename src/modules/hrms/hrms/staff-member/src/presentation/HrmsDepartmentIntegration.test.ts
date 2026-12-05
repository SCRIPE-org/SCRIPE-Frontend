import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { StaffMember } from "../domain/entities/StaffMember";
import { StaffMemberModel } from "../data/models/StaffMemberModel";
import { StaffMemberMapper } from "../data/mappers/StaffMemberMapper";
import { StaffMemberService } from "../data/services/StaffMemberService";
import { StaffMemberRepository } from "../data/repositories/StaffMemberRepository";
import { en as staffEn } from "../../locales/staff-member.en";
import { ar as staffAr } from "../../locales/staff-member.ar";
import { en as overviewEn } from "../../../overview/locales/overview.en";
import { ar as overviewAr } from "../../../overview/locales/overview.ar";

function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, nested]) =>
    leafKeys(nested, prefix ? `${prefix}.${key}` : key),
  );
}

describe("HRMS Department Integration", () => {
  describe("StaffMember bilingual primary department resolution", () => {
    it("resolves primaryDepartmentNameEn and primaryDepartmentNameAr via mapper and entity", () => {
      const model = StaffMemberModel.fromJson({
        id: "staff-1",
        firstName: "Nour",
        lastName: "Hassan",
        primaryDepartmentId: "dept-1",
        primaryDepartmentName: "Engineering",
        primaryDepartmentNameEn: "Engineering",
        primaryDepartmentNameAr: "الهندسة",
        isActive: true,
        createdAt: "2026-01-01T00:00:00Z",
      });

      const entity = StaffMemberMapper.toEntity(model);
      expect(entity.primaryDepartmentNameEn).toBe("Engineering");
      expect(entity.primaryDepartmentNameAr).toBe("الهندسة");
      expect(entity.getPrimaryDepartmentDisplayName("en", "Unassigned")).toBe("Engineering");
      expect(entity.getPrimaryDepartmentDisplayName("ar", "غير محدد")).toBe("الهندسة");
    });

    it("falls back to unassigned label when department is absent", () => {
      const entity = new StaffMember({
        id: "staff-2",
        firstName: "Ali",
        lastName: "Zaid",
        primaryDepartmentId: null,
        primaryDepartmentName: null,
        isActive: true,
        createdAt: "2026-01-01T00:00:00Z",
      });

      expect(entity.getPrimaryDepartmentDisplayName("en", "Unassigned")).toBe("Unassigned");
      expect(entity.getPrimaryDepartmentDisplayName("ar", "غير محدد")).toBe("غير محدد");
    });
  });

  describe("StaffMemberService & Repository department option queries", () => {
    it("filters active departments by default and allows including inactive for directory", async () => {
      const api = {
        get: vi.fn().mockResolvedValue({
          items: [
            {
              id: "dept-1",
              name: "Coaching",
              nameEn: "Coaching",
              nameAr: "التدريب",
              code: "COACH",
              isActive: true,
            },
          ],
        }),
      } as unknown as IApiService;

      const service = new StaffMemberService(api);
      const repo = new StaffMemberRepository(service);

      const activeOptions = await repo.getDepartmentOptions("branch-1", true);
      expect(api.get).toHaveBeenCalledWith(
        "/v1/Departments?page=1&pageSize=100&branchId=branch-1&isActive=true",
      );
      expect(activeOptions[0]).toEqual({
        id: "dept-1",
        name: "Coaching",
        nameEn: "Coaching",
        nameAr: "التدريب",
        code: "COACH",
        isActive: true,
      });

      await repo.getDepartmentOptions("branch-1", false);
      expect(api.get).toHaveBeenLastCalledWith(
        "/v1/Departments?page=1&pageSize=100&branchId=branch-1",
      );
    });

    it("surfaces 403/401 permission errors instead of returning misleading empty list", async () => {
      const forbiddenError = Object.assign(new Error("Forbidden"), { status: 403 });
      const api = {
        get: vi.fn().mockRejectedValue(forbiddenError),
      } as unknown as IApiService;

      const service = new StaffMemberService(api);
      await expect(service.getDepartments("branch-1", true)).rejects.toThrow("Forbidden");
    });
  });

  describe("HRMS Locale Parity", () => {
    it("keeps staffMember quickAdd, profile, and overview keys in EN/AR parity", () => {
      expect(leafKeys(staffAr.staffMember.quickAdd).sort()).toEqual(
        leafKeys(staffEn.staffMember.quickAdd).sort(),
      );
      expect(leafKeys(staffAr.staffMember.profile).sort()).toEqual(
        leafKeys(staffEn.staffMember.profile).sort(),
      );
      expect(leafKeys(overviewAr).sort()).toEqual(leafKeys(overviewEn).sort());
    });
  });
});
