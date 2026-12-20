# @core/ui/layout

## Overview

Authenticated SCRIPE main layout shell (`ScripeMainLayout`, `DashboardLayout`), shared layout frame/navigation utilities, and theme/language/search controls.

## Interface

- **Shells (`./dashboard-layout.tsx`, `./scripe-main-layout/`, `./modules-loading-skeleton.tsx`)**: `DashboardLayout`, `DashboardLayoutProps`, `ScripeMainLayout`, `ScripeMainLayoutProps`, `ModulesLoadingSkeleton`, `useWorkspaceTransitionContext`
- **ScripeMainLayout Parts (`./scripe-main-layout/`)**: `ScripeMainLayout.tsx`, `AdaptiveTopbar.tsx`, `AdaptiveSidebar.tsx`, `AdaptiveWorkspaceSwitcher.tsx`, `AdaptiveRailFlyout.tsx`, `AdaptiveMobileDrawer.tsx`, `AdaptiveSearchPalette.tsx`, `AdaptiveFooter.tsx`, `adaptive-nav-model.ts`, `adaptive-shell-preferences.ts`, `use-adaptive-shell-state.ts`, `use-adaptive-shell-runtime.ts`
- **Shared Frame (`./shared/index.ts`)**: `AuthenticatedShellFrame`, `TopbarContextPill`, `TenantContextBanner`, `DynamicIcon`, `PanelMenuIcon`, `PanelMenuIconRTL`, `PanelCollapseIcon`, `PanelCollapseIconRTL`, `isExactMatch`, `isMatchWithFallback`, `hasActiveChild`, `hasActiveChildWithFallback`, `isItemOrDescendantActive`, `findActiveAncestry`, `computeExpandedItems`
- **Common Controls (`./common/index.ts`)**: `language-switcher.tsx`, `theme-switcher.tsx`, `search-input.tsx`

## Invariants

- **Single Operational Shell (`data-shell="adaptive"`)**: `DashboardLayout` unconditionally renders `<ScripeMainLayout>` inside `<AuthenticatedShellFrame>`, and pre-paint stamps `data-shell="adaptive"` while purging stale `scr_shell_mode` preferences (`SCRIPE-836`). Legacy `nexus/**` remains frozen/unreferenced for migration reference until physical decommission.
- **RTL & Active-Route Determinism**: Navigation rails use logical start/end spacing and direction-aware icons (`PanelMenuIconRTL`, `PanelCollapseIconRTL`), and active ancestry resolves via `findActiveAncestry`.
- **Contrast Compliance**: All shell surfaces, topbar pills, and tenant banners adhere to Nexus `bg-nx-*` / `text-nx-*` semantic tokens (`FE-037`).

## Side Effects

- Subscribes to navigation, workspace transition, and tenant context stores; persists rail/theme/language preferences and triggers Vite route transitions.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/layout/`
- Run: `scripe arch-check --target frontend`
