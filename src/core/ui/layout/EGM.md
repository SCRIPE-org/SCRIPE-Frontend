# @core/ui/layout

## Overview

Authenticated Nexus application shell (`NexusLayout`, `DashboardLayout`), shared layout frame/navigation utilities, and theme/language/search controls.

## Interface

- **Shells (`./dashboard-layout.tsx`, `./nexus/nexus-layout.tsx`, `./modules-loading-skeleton.tsx`)**: `DashboardLayout`, `DashboardLayoutProps`, `NexusLayout`, `useWorkspaceTransitionContext`
- **Nexus Parts (`./nexus/`)**: `nexus-primary-rail.tsx`, `nexus-secondary-rail.tsx`, `nexus-topbar.tsx`, `nexus-app-launcher.tsx`, `nexus-search-palette.tsx`, `nexus-transition.tsx`, `nexus-workspace-loader.tsx`, `use-workspace-transition.ts` (`useRailStartPageToggle` lives in `@core/navigation/presentation/hooks/useRailStartPageToggle`)
- **Shared Frame (`./shared/index.ts`)**: `AuthenticatedShellFrame`, `TopbarContextPill`, `TenantContextBanner`, `DynamicIcon`, `PanelMenuIcon`, `PanelMenuIconRTL`, `PanelCollapseIcon`, `PanelCollapseIconRTL`, `isExactMatch`, `isMatchWithFallback`, `hasActiveChild`, `hasActiveChildWithFallback`, `isItemOrDescendantActive`, `findActiveAncestry`, `computeExpandedItems`
- **Common Controls (`./common/index.ts`)**: `language-switcher.tsx`, `theme-switcher.tsx`, `search-input.tsx`

## Invariants

- **Dual-Mode Shell (`data-shell="adaptive" | "legacy-nexus"`)**: `DEFAULT_SHELL_KIND` remains `"legacy-nexus"` (`scr_shell_mode` storage/cookie key) while Adaptive Shell (`./adaptive/`) rolls out side-by-side (`UX-DEC-06`); keep `src/core/ui/layout/nexus/**` layout geometry preserved.
- **RTL & Active-Route Determinism**: Navigation rails use logical start/end spacing and direction-aware icons (`PanelMenuIconRTL`, `PanelCollapseIconRTL`), and active ancestry resolves via `findActiveAncestry`.
- **Contrast Compliance**: All shell surfaces, topbar pills, and tenant banners adhere to Nexus `bg-nx-*` / `text-nx-*` semantic tokens (`FE-037`).

## Side Effects

- Subscribes to navigation, workspace transition, and tenant context stores; persists rail/theme/language preferences and triggers Vite route transitions.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/layout/`
- Run: `scripe arch-check --target frontend`
