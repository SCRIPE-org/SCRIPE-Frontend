export { ScripeMainLayout, type ScripeMainLayoutProps } from "./ScripeMainLayout";
export { AdaptiveSidebar, type AdaptiveSidebarProps } from "./AdaptiveSidebar";
export { AdaptiveRailFlyout, type AdaptiveRailFlyoutProps } from "./AdaptiveRailFlyout";
export { AdaptiveMobileDrawer, type AdaptiveMobileDrawerProps } from "./AdaptiveMobileDrawer";
export { AdaptiveTopbar, type AdaptiveTopbarProps } from "./AdaptiveTopbar";
export {
  AdaptiveWorkspaceSwitcher,
  type AdaptiveWorkspaceSwitcherProps,
} from "./AdaptiveWorkspaceSwitcher";
export { AdaptiveFooter } from "./AdaptiveFooter";
export type { AdaptiveSearchPaletteProps } from "./AdaptiveSearchPalette";
export {
  buildAdaptiveNavTree,
  findAdaptiveNodeById,
  findFirstNavigableHref,
  isNavigableHref,
  isObsoleteNavigationItem,
  normalizeAdaptivePath,
  resolveAdaptiveActiveRoute,
  resolveAdaptiveBreadcrumbs,
  resolveAdaptivePrimaryAdminKey,
  resolveAdaptiveWorkspaceHomeHref,
  type AdaptiveActiveRouteState,
  type AdaptiveBreadcrumbSegment,
  type AdaptiveMenuSourceNode,
  type AdaptiveNavNode,
  type AdaptiveNavNodeKind,
  type BuildAdaptiveNavTreeOptions,
} from "./adaptive-nav-model";
export {
  isEditableKeyboardTarget,
  isFocusModeShortcut,
  isSidebarToggleShortcut,
  resolveViewportBand,
  useAdaptiveShellState,
  type AdaptiveDesktopMode,
  type AdaptiveViewportBand,
  type UseAdaptiveShellStateOptions,
} from "./use-adaptive-shell-state";
export {
  MAX_RECENT_PAGES,
  MAX_SIDEBAR_PINS_PER_WORKSPACE,
  readRecentPages,
  readWorkspaceSidebarPins,
  recordRecentPage,
  resolveAdaptivePrefStorageKey,
  toggleWorkspaceSidebarPin,
  type AdaptiveRecentPageRecord,
} from "./adaptive-shell-preferences";
