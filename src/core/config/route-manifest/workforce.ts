import type { AppRouteManifestEntry } from "./types.ts";

export const workforceRoutes: readonly AppRouteManifestEntry[] = [
  // HRMS & Work Management
  { pattern: "/hrms", binding: "menu_bound", menuRouteKey: "/hrms", requiresTenantContext: true },
  {
    pattern: "/hrms/attendance",
    binding: "menu_bound",
    menuRouteKey: "/hrms/attendance",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/certifications",
    binding: "menu_bound",
    menuRouteKey: "/hrms/certifications",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/employees",
    binding: "menu_bound",
    menuRouteKey: "/hrms/employees",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/employees/[id]",
    binding: "menu_bound",
    menuRouteKey: "/hrms/employees",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/employment-records",
    binding: "menu_bound",
    menuRouteKey: "/hrms/employment-records",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/job-grades",
    binding: "menu_bound",
    menuRouteKey: "/hrms/job-grades",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/job-positions",
    binding: "menu_bound",
    menuRouteKey: "/hrms/job-positions",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/jobs",
    binding: "menu_bound",
    menuRouteKey: "/hrms/job-positions",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/leaves",
    binding: "menu_bound",
    menuRouteKey: "/hrms/leaves",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/payroll",
    binding: "menu_bound",
    menuRouteKey: "/hrms/payroll",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/qualifications",
    binding: "menu_bound",
    menuRouteKey: "/hrms/qualifications",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/recruitment",
    binding: "menu_bound",
    menuRouteKey: "/hrms/recruitment",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/recruitment/[id]",
    binding: "menu_bound",
    menuRouteKey: "/hrms/recruitment",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/shift-templates",
    binding: "menu_bound",
    menuRouteKey: "/hrms/shift-templates",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/staff-assignments",
    binding: "menu_bound",
    menuRouteKey: "/hrms/staff-assignments",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/staff-availabilities",
    binding: "menu_bound",
    menuRouteKey: "/hrms/staff-availabilities",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/staff-competencies",
    binding: "menu_bound",
    menuRouteKey: "/hrms/staff-competencies",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/staff-members",
    binding: "menu_bound",
    menuRouteKey: "/hrms/employees",
    requiresTenantContext: true,
  },
  {
    pattern: "/hrms/work-schedules",
    binding: "menu_bound",
    menuRouteKey: "/hrms/work-schedules",
    requiresTenantContext: true,
  },
  {
    pattern: "/organization/departments",
    binding: "menu_bound",
    menuRouteKey: "/organization/departments",
    requiresTenantContext: true,
  },
  {
    pattern: "/organization/teams",
    binding: "menu_bound",
    menuRouteKey: "/organization/teams",
    requiresTenantContext: true,
  },
  {
    pattern: "/work-items",
    binding: "menu_bound",
    menuRouteKey: "/work-items",
    requiresTenantContext: true,
  },
];
