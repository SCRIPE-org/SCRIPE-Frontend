import { describe, expect, it, vi } from "vitest";
import { HRMS_PERMISSIONS } from "@modules/hrms/permission-constants";
import { en as projectsEn } from "../../locales/projects.en";
import { ar as projectsAr } from "../../locales/projects.ar";
import { en as dailyWagesEn } from "../../../daily-wages/locales/daily-wages.en";
import { ar as dailyWagesAr } from "../../../daily-wages/locales/daily-wages.ar";
import { en as projectCostsEn } from "../../../project-costs/locales/project-costs.en";
import { ar as projectCostsAr } from "../../../project-costs/locales/project-costs.ar";
import { en as employeeOpsEn } from "../../../employee-operations/locales/employee-operations.en";
import { ar as employeeOpsAr } from "../../../employee-operations/locales/employee-operations.ar";
import { en as statutoryEn } from "../../../statutory-compliance/locales/statutory-compliance.en";
import { ar as statutoryAr } from "../../../statutory-compliance/locales/statutory-compliance.ar";
import { ContractingFinanceOpsService } from "../data/ContractingFinanceOpsData";
import { ProjectsService } from "../data/ProjectsData";
import type { IApiService } from "@core/interfaces/api.interface";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, val] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === "object" && !Array.isArray(val)) {
      keys.push(...collectKeys(val as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("HRMS Contracting Operations Contracts", () => {
  it("exposes all contracting permission constants matching backend resource keys", () => {
    expect(HRMS_PERMISSIONS.HRMS_PROJECT_VIEW).toBe("hrms-projects.view");
    expect(HRMS_PERMISSIONS.HRMS_PROJECT_CREATE).toBe("hrms-projects.create");
    expect(HRMS_PERMISSIONS.HRMS_PROJECT_UPDATE).toBe("hrms-projects.update");
    expect(HRMS_PERMISSIONS.HRMS_PROJECT_DELETE).toBe("hrms-projects.delete");
    expect(HRMS_PERMISSIONS.DAILY_WAGE_VIEW).toBe("daily-wages.view");
    expect(HRMS_PERMISSIONS.DAILY_WAGE_CREATE).toBe("daily-wages.create");
    expect(HRMS_PERMISSIONS.DAILY_WAGE_APPROVE).toBe("daily-wages.approve");
    expect(HRMS_PERMISSIONS.PROJECT_COST_VIEW).toBe("project-cost-allocations.view");
    expect(HRMS_PERMISSIONS.PROJECT_COST_CALCULATE).toBe("project-cost-allocations.calculate");
    expect(HRMS_PERMISSIONS.PROJECT_COST_APPROVE).toBe("project-cost-allocations.approve");
    expect(HRMS_PERMISSIONS.EMPLOYEE_ADVANCE_VIEW).toBe("employee-advances.view");
    expect(HRMS_PERMISSIONS.EMPLOYEE_PENALTY_VIEW).toBe("employee-penalties.view");
    expect(HRMS_PERMISSIONS.EMPLOYEE_CUSTODY_MANAGE).toBe("employee-custody.manage");
    expect(HRMS_PERMISSIONS.STATUTORY_COMPLIANCE_VIEW).toBe("statutory-compliance.view");
    expect(HRMS_PERMISSIONS.STATUTORY_COMPLIANCE_EXPORT).toBe("statutory-compliance.export");
    expect(HRMS_PERMISSIONS.PAYROLL_BANK_FILE_VIEW).toBe("payroll-bank-files.view");
    expect(HRMS_PERMISSIONS.PAYROLL_BANK_FILE_EXPORT).toBe("payroll-bank-files.export");
  });

  it.each([
    ["projects", projectsEn, projectsAr],
    ["daily-wages", dailyWagesEn, dailyWagesAr],
    ["project-costs", projectCostsEn, projectCostsAr],
    ["employee-operations", employeeOpsEn, employeeOpsAr],
    ["statutory-compliance", statutoryEn, statutoryAr],
  ])("maintains exact EN/AR locale key parity for %s", (_name, enObj, arObj) => {
    expect(collectKeys(arObj as Record<string, unknown>)).toEqual(
      collectKeys(enObj as Record<string, unknown>),
    );
  });

  it("targets the expected versioned REST endpoints for bank files and GPS attendance", async () => {
    const api = {
      get: vi.fn().mockResolvedValue({}),
      post: vi.fn().mockResolvedValue({}),
      put: vi.fn().mockResolvedValue({}),
      patch: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({}),
    } as unknown as IApiService;

    const projSvc = new ProjectsService(api);
    await projSvc.gpsCheckIn({ staffMemberId: "s1", latitude: 30.0, longitude: 31.0 });
    expect(api.post).toHaveBeenCalledWith(
      expect.stringContaining("/attendance/gps/check-in"),
      expect.objectContaining({ staffMemberId: "s1" }),
    );

    const opsSvc = new ContractingFinanceOpsService(api);
    await opsSvc.generateBankBatch("run-1", 1);
    expect(api.post).toHaveBeenCalledWith(
      expect.stringContaining("/payroll-bank-files/generate"),
      { payrollRunId: "run-1", format: 1 },
    );
    await opsSvc.downloadBankBatch("batch-1", "xlsx");
    expect(api.get).toHaveBeenCalledWith(
      expect.stringContaining("/payroll-bank-files/batches/batch-1/download?format=xlsx"),
      { responseType: "blob" },
    );
  });
});
