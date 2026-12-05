import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { IApiService } from "@core/interfaces/api.interface";
import { Department } from "./domain/entities/Department";
import { DepartmentMapper } from "./data/mappers/DepartmentMapper";
import { DepartmentService } from "./data/services/DepartmentService";
import { DepartmentRepository } from "./data/repositories/DepartmentRepository";
import { useDepartmentsViewModel } from "./presentation/viewmodels/useDepartmentsViewModel";
import { organizationCoreContainer } from "../../di";
import { en as deptEn } from "../locales/departments.en";
import { ar as deptAr } from "../locales/departments.ar";

function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, nested]) =>
    leafKeys(nested, prefix ? `${prefix}.${key}` : key),
  );
}

function createMockApi(): IApiService {
  return {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    setToken: vi.fn(),
    clearToken: vi.fn(),
    setRefreshHandler: vi.fn(),
    setLogoutHandler: vi.fn(),
    setTenantContext: vi.fn(),
  } as unknown as IApiService;
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe("OrganizationCore Departments Module", () => {
  describe("Department Domain Entity", () => {
    it("exposes getters, bilingual displayName, and immutable copyWith", () => {
      const dept = new Department({
        id: "dept-1",
        code: "ENG",
        name: "Engineering",
        nameEn: "Engineering",
        nameAr: "الهندسة",
        branchId: "br-1",
        branchName: "Cairo HQ",
        parentDepartmentId: null,
        parentDepartmentName: null,
        description: "Core product engineering",
        isActive: true,
        createdAt: "2026-01-01T00:00:00Z",
      });

      expect(dept.id).toBe("dept-1");
      expect(dept.code).toBe("ENG");
      expect(dept.displayName("en")).toBe("Engineering");
      expect(dept.displayName("ar")).toBe("الهندسة");
      expect(dept.isActive).toBe(true);

      const updated = dept.copyWith({ isActive: false, nameAr: "البرمجيات" });
      expect(dept.isActive).toBe(true);
      expect(updated.isActive).toBe(false);
      expect(updated.displayName("ar")).toBe("البرمجيات");
    });

    it("falls back gracefully when one localized name is empty", () => {
      const enOnly = new Department({
        id: "dept-2",
        code: "OPS",
        name: "Operations",
        nameEn: "Operations",
        nameAr: "",
        branchId: "br-1",
        isActive: true,
      });

      expect(enOnly.displayName("ar")).toBe("Operations");
      expect(enOnly.displayName("en")).toBe("Operations");
    });
  });

  describe("DepartmentMapper", () => {
    it("maps DTO fields and null-coalesces optional fields", () => {
      const entity = DepartmentMapper.toEntity({
        id: "d-10",
        name: "Finance",
        branchId: "b-1",
      });

      expect(entity.id).toBe("d-10");
      expect(entity.code).toBe("");
      expect(entity.nameEn).toBe("Finance");
      expect(entity.nameAr).toBe("");
      expect(entity.branchId).toBe("b-1");
      expect(entity.branchName).toBeNull();
      expect(entity.parentDepartmentId).toBeNull();
      expect(entity.description).toBeNull();
      expect(entity.isActive).toBe(true);
    });
  });

  describe("DepartmentService & DepartmentRepository", () => {
    let api: IApiService;
    let service: DepartmentService;
    let repository: DepartmentRepository;

    beforeEach(() => {
      api = createMockApi();
      service = new DepartmentService(api);
      repository = new DepartmentRepository(service);
    });

    it("requests paginated departments with filters and maps to entities", async () => {
      vi.mocked(api.get).mockResolvedValueOnce({
        items: [
          {
            id: "d-1",
            code: "HR",
            name: "Human Resources",
            nameEn: "Human Resources",
            nameAr: "الموارد البشرية",
            branchId: "br-1",
            branchName: "Main Branch",
            isActive: true,
          },
        ],
        totalCount: 1,
        pageNumber: 1,
        pageSize: 20,
        totalPages: 1,
      });

      const result = await repository.getAll({
        page: 1,
        pageSize: 20,
        search: "HR",
        branchId: "br-1",
        isActive: true,
      });

      expect(api.get).toHaveBeenCalledWith(
        "/v1/Departments?page=1&pageSize=20&search=HR&branchId=br-1&isActive=true",
      );
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toBeInstanceOf(Department);
      expect(result.items[0].displayName("ar")).toBe("الموارد البشرية");
      expect(result.totalCount).toBe(1);
    });

    it("dispatches create, update, status toggle, delete, and branches requests", async () => {
      vi.mocked(api.post).mockResolvedValueOnce({ id: "d-new" });
      vi.mocked(api.put).mockResolvedValueOnce(undefined);
      vi.mocked(api.patch).mockResolvedValueOnce(undefined);
      vi.mocked(api.delete).mockResolvedValueOnce(undefined);
      vi.mocked(api.get).mockResolvedValueOnce({
        items: [{ id: "br-1", name: "Cairo HQ", code: "CAI" }],
      });

      const createdId = await repository.create({
        code: "FIN",
        nameEn: "Finance",
        nameAr: "المالية",
        name: "Finance",
        branchId: "br-1",
        parentDepartmentId: null,
        description: null,
        isActive: true,
      });
      expect(createdId).toBe("d-new");
      expect(api.post).toHaveBeenCalledWith("/v1/Departments", {
        code: "FIN",
        nameEn: "Finance",
        nameAr: "المالية",
        name: "Finance",
        branchId: "br-1",
        parentDepartmentId: null,
        description: null,
        isActive: true,
      });

      await repository.update("d-new", {
        code: "FIN",
        nameEn: "Finance Ops",
        nameAr: "العمليات المالية",
        name: "Finance Ops",
        branchId: "br-1",
        parentDepartmentId: null,
        description: "Updated",
        isActive: true,
      });
      expect(api.put).toHaveBeenCalledWith(
        "/v1/Departments/d-new",
        expect.objectContaining({ nameEn: "Finance Ops" }),
      );

      await repository.setStatus("d-new", false);
      expect(api.patch).toHaveBeenCalledWith("/v1/Departments/d-new/status", { isActive: false });

      await repository.delete("d-new");
      expect(api.delete).toHaveBeenCalledWith("/v1/Departments/d-new");

      const branches = await repository.getBranches();
      expect(api.get).toHaveBeenCalledWith("/v1/Branches?page=1&pageSize=100");
      expect(branches).toHaveLength(1);
      expect(branches[0].name).toBe("Cairo HQ");
    });
  });

  describe("useDepartmentsViewModel", () => {
    it("loads departments/branches, supports filtering, and surfaces mutation errors", async () => {
      const repo = organizationCoreContainer.departmentRepository;
      const sampleDept = new Department({
        id: "d-vm-1",
        code: "IT",
        name: "Information Technology",
        nameEn: "Information Technology",
        nameAr: "تكنولوجيا المعلومات",
        branchId: "br-1",
        isActive: true,
      });

      const getAllSpy = vi.spyOn(repo, "getAll").mockResolvedValue({
        items: [sampleDept],
        totalCount: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
      const getBranchesSpy = vi.spyOn(repo, "getBranches").mockResolvedValue([
        {
          id: "br-1",
          name: "Cairo HQ",
          nameEn: "Cairo HQ",
          nameAr: null,
          code: "CAI",
          isActive: true,
        },
      ]);
      const createSpy = vi
        .spyOn(repo, "create")
        .mockRejectedValue(new Error("Department code already exists"));

      const { result } = renderHook(() => useDepartmentsViewModel(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.departments).toHaveLength(1);
      expect(result.current.departments[0].branchName).toBe("Cairo HQ");

      act(() => {
        result.current.setSearch("IT");
        result.current.setBranchId("br-1");
        result.current.setStatusFilter("active");
      });

      expect(result.current.search).toBe("IT");
      expect(result.current.branchId).toBe("br-1");
      expect(result.current.statusFilter).toBe("active");

      act(() => {
        result.current.handleResetFilters();
      });

      expect(result.current.search).toBe("");
      expect(result.current.branchId).toBe("");
      expect(result.current.statusFilter).toBe("all");

      await expect(
        act(async () => {
          await result.current.createDepartment({
            code: "IT",
            nameEn: "IT",
            nameAr: "تقنية",
            name: "IT",
            branchId: "br-1",
            isActive: true,
          });
        }),
      ).rejects.toThrow("Department code already exists");

      await waitFor(() => {
        expect(result.current.formError).toBe("Department code already exists");
      });

      getAllSpy.mockRestore();
      getBranchesSpy.mockRestore();
      createSpy.mockRestore();
    });
  });

  describe("Departments Locale Parity", () => {
    it("keeps English and Arabic keys in exact parity with native Arabic text", () => {
      expect(leafKeys(deptAr).sort()).toEqual(leafKeys(deptEn).sort());
      expect(deptAr.departments.title).toMatch(/[\u0600-\u06ff]/);
    });
  });
});
