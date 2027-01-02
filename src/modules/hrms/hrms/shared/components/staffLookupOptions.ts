import type { FieldOption } from "@core/ui/forms/form-field-types";
import { hrmsContainer } from "../../di";

export interface StaffLookupItem {
  id: string;
  employeeCode: string;
  fullName: string;
  departmentName?: string | null;
  branchName?: string | null;
  isActive: boolean;
  status?: string;
}

export function formatStaffOptionLabel(item: StaffLookupItem): string {
  const code = item.employeeCode ? `[${item.employeeCode}] ` : "";
  const name = item.fullName || item.employeeCode || item.id;
  const metaParts = [item.departmentName, item.branchName].filter(Boolean);
  const meta = metaParts.length > 0 ? ` — ${metaParts.join(" / ")}` : "";
  return `${code}${name}${meta}`;
}

export async function searchStaffLookupItems(
  query: string,
  options?: { activeOnly?: boolean; pageSize?: number },
): Promise<StaffLookupItem[]> {
  const activeOnly = options?.activeOnly ?? false;
  const pageSize = options?.pageSize ?? 25;
  const res = await hrmsContainer.staffMemberRepository.getAll({
    page: 1,
    pageSize,
    search: query.trim() || undefined,
    status: activeOnly ? "Active" : undefined,
  });

  return (res.items || [])
    .filter((s) => {
      if (!activeOnly) return true;
      const st = (s.data.status || "").toLowerCase();
      return s.isActive && st !== "ended" && st !== "terminated";
    })
    .map((s) => ({
      id: s.id,
      employeeCode: s.data.employeeCode || "",
      fullName:
        s.fullName ||
        `${s.firstName || ""} ${s.lastName || ""}`.trim() ||
        s.data.employeeCode ||
        "",
      departmentName: s.data.primaryDepartmentName || null,
      branchName: s.data.homeBranchName || null,
      isActive: s.isActive,
      status: s.data.status,
    }));
}

export async function searchStaffFieldOptions(
  query: string,
  options?: { activeOnly?: boolean; pageSize?: number },
): Promise<FieldOption[]> {
  const items = await searchStaffLookupItems(query, options);
  return items.map((item) => ({
    value: item.id,
    label: formatStaffOptionLabel(item),
    uniqueKey: item.employeeCode || item.id,
  }));
}

export async function searchActiveStaffFieldOptions(query: string): Promise<FieldOption[]> {
  return searchStaffFieldOptions(query, { activeOnly: true });
}

export async function searchWorkScheduleFieldOptions(query: string): Promise<FieldOption[]> {
  const res = await hrmsContainer.workScheduleRepository.getAll({
    page: 1,
    pageSize: 50,
    search: query.trim() || undefined,
    isActive: true,
  });
  return (res.items || []).map((s) => ({
    value: s.id,
    label: `${s.code ? `[${s.code}] ` : ""}${s.name} (${s.workingDaysCount}d · ${s.weeklyHours}h)`,
    uniqueKey: s.code || s.id,
  }));
}

export async function searchShiftTemplateFieldOptions(query: string): Promise<FieldOption[]> {
  const res = await hrmsContainer.shiftTemplateRepository.getAll({
    page: 1,
    pageSize: 50,
    search: query.trim() || undefined,
    isActive: true,
  });
  return (res.items || []).map((s) => ({
    value: s.id,
    label: `${s.code ? `[${s.code}] ` : ""}${s.name} (${(s.startTime || "").slice(0, 5)}–${(s.endTime || "").slice(0, 5)})`,
    uniqueKey: s.code || s.id,
  }));
}
