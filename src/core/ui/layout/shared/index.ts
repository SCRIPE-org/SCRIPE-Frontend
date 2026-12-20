// Shared Layout Infrastructure — Barrel Export
//
// The twelve-variant layout system was retired when nexus became the only
// shell, and its chrome (sidebar, header, footer, nav renderer, command
// palette, user card, style hook) went with it. What survives is the part
// nexus and the navigation config still consume: direction-aware panel
// glyphs, active-route resolution, and the impersonation banner.
//
// Switchers live in `../common` and are imported from there directly; this
// barrel does not alias them, so there is exactly one path to each of them.

export {
  PanelMenuIcon,
  PanelMenuIconRTL,
  PanelCollapseIcon,
  PanelCollapseIconRTL,
} from "./nav-icons";

export {
  isExactMatch,
  isMatchWithFallback,
  hasActiveChild,
  hasActiveChildWithFallback,
  isItemOrDescendantActive,
  findActiveAncestry,
  computeExpandedItems,
} from "./nav-utils";

export { TenantContextBanner } from "./tenant-context-banner";
export {
  AuthenticatedShellFrame,
  type AuthenticatedShellFrameProps,
} from "./authenticated-shell-frame";
export { TopbarContextPill, type TopbarContextPillProps } from "./topbar-context-pill";
export {
  KNOWN_ENTITY_SINGULAR_SEGMENTS,
  formatBreadcrumbEntityDetailsLabel,
  isBreadcrumbIdSegment,
} from "./breadcrumb-entity-label";
export { DynamicIcon, type DynamicIconProps } from "./dynamic-icon";
export {
  WorkspaceTransitionContext,
  useWorkspaceTransitionContext,
  type WorkspaceTransitionContextType,
} from "./workspace-transition-context";
export { useWorkspaceTransition, type WorkspaceLoaderState } from "./use-workspace-transition";
export {
  WorkspaceLoaderOverlay,
  type WorkspaceLoaderOverlayProps,
} from "./workspace-loader-overlay";
export {
  WorkspaceUpgradeDialog,
  type WorkspaceUpgradeDialogProps,
} from "./workspace-upgrade-dialog";
export {
  DEFAULT_SHELL_KIND,
  SHELL_ADAPTIVE_FEATURE_KEY,
  SHELL_CHANGE_EVENT,
  SHELL_MODE_COOKIE_NAME,
  SHELL_MODE_STORAGE_KEY,
  clearClientShellPreference,
  isShellKillSwitchDomActive,
  isShellKillSwitchEnvEnabled,
  parseShellKind,
  readAdaptiveEntitlementFromFeatures,
  readClientShellPreference,
  resolveRuntimeShell,
  subscribeShellPreferenceChange,
  writeClientShellPreference,
  type ResolveRuntimeShellInput,
  type ShellEntitlementFeatureEntry,
  type ShellKind,
} from "./shell-switch-config";
export {
  DEFAULT_HUB_KIND,
  HUB_CHANGE_EVENT,
  HUB_MODE_COOKIE_NAME,
  HUB_MODE_STORAGE_KEY,
  clearClientHubPreference,
  isHubKillSwitchDomActive,
  isHubKillSwitchEnvEnabled,
  parseHubKind,
  readClientHubPreference,
  resolveRuntimeHub,
  subscribeHubPreferenceChange,
  writeClientHubPreference,
  type HubKind,
  type ResolveRuntimeHubInput,
} from "./hub-switch-config";
