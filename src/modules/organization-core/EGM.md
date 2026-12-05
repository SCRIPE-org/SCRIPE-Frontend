# OrganizationCore Frontend Module Blueprint

## System Overview

Next.js 16 strict 5-layer MVVM structural hierarchy module providing shared organizational primitives (`DepartmentsView` with table + `TreeView` hierarchy switching, branches, business units, legal entities, sites, and teams) consumed cleanly across SCRIPE workspaces.

## Subdirectories & System Boundaries

- **departments**: [./departments/EGM.md](./departments/EGM.md) - Unified Data Workbench (`TanStackCrudTable`) + `TreeView` hierarchy switcher, `DepartmentFormDialog`, and `CrudDetailDrawer`.
- **permission-constants.ts**: Canonical `ORGANIZATION_CORE_PERMISSIONS` aligned 1:1 with backend `OrganizationCorePermissionProvider`.
