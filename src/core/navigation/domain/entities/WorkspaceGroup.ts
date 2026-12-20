/**
 * WorkspaceGroup — Navigation Domain Entity
 *
 * Represents a single workspace (primary-rail entry) with its
 * loaded menu items. Menu items may be empty until JIT-fetched.
 * Has NO data-layer or HTTP concerns.
 */

import { MenuItem, type MenuItemData } from "./MenuItem";
import {
  clampWorkspaceChroma,
  normalizeWorkspaceHue,
  resolveWorkspaceIdentityTokens,
} from "@core/ui/tokens/workspace-identity";

export type WorkspaceEffectiveHomeSource =
  | "RoleEnforced"
  | "PersonalOverride"
  | "RoleDefault"
  | "WorkspaceHome"
  | "FirstAuthorizedLeaf"
  | "HubFallback"
  | (string & {});

// ── Plain data shape (used by mapper → entity constructor) ────────────────────

export interface WorkspaceGroupData {
  workspaceId: string;
  workspaceKey: string;
  workspaceNameEn: string;
  workspaceNameAr: string;
  workspaceIcon: string;
  workspaceSortOrder: number;
  /**
   * OKLCH hue (0–360). Null = use theme default accent.
   * Only Module workspaces carry a custom hue.
   */
  colorHue: number | null;
  /** OKLCH chroma (0–0.4). Null = use theme default chroma. */
  colorChroma: number | null;
  /**
   * Backend-driven classification.
   * "Admin"  = system / tenant control-plane (icon buttons in primary rail).
   * "Module" = enterprise module (colored pill below MODULES divider).
   * Absent in legacy responses — treated as "Admin" for backward compat.
   */
  workspaceType?: "Admin" | "Module";
  menuItems: MenuItemData[];
  /**
   * Backend-authoritative licensing state.
   * True = workspace exists but the current tenant does NOT have a license for it.
   * Frontend shows it as a locked card with an upgrade CTA.
   * Never computed client-side.
   */
  isLocked: boolean;
  /**
   * The workspace-specific home/landing page route for TENANT context.
   * Used by the Home button (topbar) and workspace switch navigation.
   * Null = fall back to first leaf-page in menuItems.
   */
  homeRoute: string | null;
  /**
   * The workspace-specific home/landing page route for PLATFORM context (no tenant selected).
   * Null = fall back to homeRoute.
   */
  platformHomeRoute: string | null;
  /**
   * Whether this workspace is pinned by the current admin.
   * Backend-authoritative — set via POST /menus/navigation/workspaces/{key}/pin.
   */
  isPinned: boolean;
  /**
   * Sort order for pinned workspaces. Null when not pinned.
   * Lower values appear first in the pinned section of the rail.
   */
  pinSortOrder: number | null;
  /**
   * Backend-driven context scope.
   * "Both" = visible in platform and tenant contexts.
   * "PlatformOnly" = visible only at platform level (no tenant selected).
   * "TenantOnly" = visible only when drilled into a tenant.
   * Backend already filters by context, but frontend uses this defensively.
   */
  contextScope?: "Both" | "PlatformOnly" | "TenantOnly";
  /**
   * Number of menu items accessible to this admin in this workspace.
   * Used by the Workspace Hub to show item counts on workspace cards.
   */
  accessibleItemCount: number;
  /** Server-resolved effective home route for the active context (`platformHomeRoute ?? homeRoute ?? firstLeaf`). */
  effectiveHomeRoute?: string | null;
  /** Resolution source tier for `effectiveHomeRoute`. */
  effectiveHomeSource?: WorkspaceEffectiveHomeSource | null;
  /** Menu item slug backing `effectiveHomeRoute`, when resolved from a menu item. */
  effectiveHomeMenuSlug?: string | null;
  /** Server-resolved English label for the workspace's effective home page. */
  effectiveHomeLabelEn?: string | null;
  /** Server-resolved Arabic label for the workspace's effective home page. */
  effectiveHomeLabelAr?: string | null;
  /** True when the effective home route is currently enforced by a role policy for this caller. */
  isEffectiveHomeEnforced?: boolean;
  /** Display name of the enforcing role (null when not enforced or redacted). */
  enforcingRoleName?: string | null;
  /** Reason why this workspace is locked. */
  lockReason?: string;
}

// ── Rich domain class ─────────────────────────────────────────────────────────

export class WorkspaceGroup {
  public readonly workspaceId: string;
  public readonly workspaceKey: string;
  public readonly workspaceNameEn: string;
  public readonly workspaceNameAr: string;
  public readonly workspaceIcon: string;
  public readonly workspaceSortOrder: number;
  public readonly colorHue: number | null;
  public readonly colorChroma: number | null;
  public readonly workspaceType: "Admin" | "Module";
  public readonly menuItems: MenuItem[];
  /** Backend-authoritative: true = workspace is visible but not licensed for this tenant. */
  public readonly isLocked: boolean;
  /** Workspace landing route for TENANT context. Null = use first leaf-page from menu. */
  public readonly homeRoute: string | null;
  /** Workspace landing route for PLATFORM context (no tenant). Null = falls back to homeRoute. */
  public readonly platformHomeRoute: string | null;
  /** Whether the current admin has pinned this workspace. */
  public readonly isPinned: boolean;
  /** Sort order for pinned workspaces. Null when not pinned. */
  public readonly pinSortOrder: number | null;
  /** Context scope: Both, PlatformOnly, or TenantOnly. Backend filters, frontend uses defensively. */
  public readonly contextScope: "Both" | "PlatformOnly" | "TenantOnly";
  /** Number of accessible menu items for this workspace (for Hub card stats). */
  public readonly accessibleItemCount: number;
  /** Server-resolved effective home route for the active context. */
  public readonly effectiveHomeRoute: string | null;
  /** Resolution source tier for `effectiveHomeRoute`. */
  public readonly effectiveHomeSource: WorkspaceEffectiveHomeSource | null;
  /** Menu item slug backing `effectiveHomeRoute`, when resolved from a menu item. */
  public readonly effectiveHomeMenuSlug: string | null;
  /** Server-resolved English label for the workspace's effective home page. */
  public readonly effectiveHomeLabelEn: string | null;
  /** Server-resolved Arabic label for the workspace's effective home page. */
  public readonly effectiveHomeLabelAr: string | null;
  /** True when the effective home route is currently enforced by a role policy for this caller. */
  public readonly isEffectiveHomeEnforced: boolean;
  /** Display name of the enforcing role (null when not enforced or redacted). */
  public readonly enforcingRoleName: string | null;
  /** Reason why this workspace is locked (e.g. "None", "SubscriptionRequired", "TenantContextRequired"). */
  public readonly lockReason: string;

  constructor(data: WorkspaceGroupData) {
    this.workspaceId = data.workspaceId;
    this.workspaceKey = data.workspaceKey;
    this.workspaceNameEn = data.workspaceNameEn;
    this.workspaceNameAr = data.workspaceNameAr;
    this.workspaceIcon = data.workspaceIcon;
    this.workspaceSortOrder = data.workspaceSortOrder;
    this.colorHue = data.colorHue ?? null;
    this.colorChroma = data.colorChroma ?? null;
    this.workspaceType = data.workspaceType ?? "Admin";
    this.menuItems = data.menuItems.map((item) => new MenuItem(item));
    this.isLocked = data.isLocked ?? false;
    this.homeRoute = data.homeRoute ?? null;
    this.platformHomeRoute = data.platformHomeRoute ?? null;
    this.isPinned = data.isPinned ?? false;
    this.pinSortOrder = data.pinSortOrder ?? null;
    this.contextScope = data.contextScope ?? "Both";
    this.accessibleItemCount = data.accessibleItemCount ?? 0;
    this.effectiveHomeRoute = data.effectiveHomeRoute ?? null;
    this.effectiveHomeSource = data.effectiveHomeSource ?? null;
    this.effectiveHomeMenuSlug = data.effectiveHomeMenuSlug ?? null;
    this.effectiveHomeLabelEn = data.effectiveHomeLabelEn ?? null;
    this.effectiveHomeLabelAr = data.effectiveHomeLabelAr ?? null;
    this.isEffectiveHomeEnforced = data.isEffectiveHomeEnforced ?? false;
    this.enforcingRoleName = data.enforcingRoleName ?? null;
    this.lockReason = data.lockReason ?? "None";
  }

  // ── Computed helpers ────────────────────────────────────────────────────────

  getLocalizedName(language: string): string {
    return language === "ar"
      ? this.workspaceNameAr || this.workspaceNameEn || "Workspace"
      : this.workspaceNameEn || this.workspaceNameAr || "Workspace";
  }

  getEffectiveHomeLabel(language: string): string | null {
    const en = this.effectiveHomeLabelEn?.trim() || "";
    const ar = this.effectiveHomeLabelAr?.trim() || "";
    if (language === "ar") {
      return ar || en || null;
    }
    return en || ar || null;
  }

  /**
   * CSS oklch() accent string for this workspace's own hue, or null when no
   * custom color is set.
   *
   * Lightness matches the --nx-accent token ladder in globals.css exactly
   * (dark L0.68 / light L0.46 — light is not a naive inversion, it clears
   * the accent-as-text contrast floor across every hue). This can't just
   * read var(--nx-accent) because that token carries the *active* workspace's
   * hue; this getter renders *other* workspaces' own colors (launcher tiles,
   * rail entries) independently of which one is currently active.
   */
  get accentColor(): string | null {
    const hue = normalizeWorkspaceHue(this.colorHue);
    if (hue === null) return null;
    const isDark =
      typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    return resolveWorkspaceIdentityTokens({
      colorHue: hue,
      colorChroma: clampWorkspaceChroma(this.colorChroma),
      isDark,
    }).accent;
  }

  /** True when this is a module workspace (CRM, HRMS, Finance, …) */
  get isModuleWorkspace(): boolean {
    return this.workspaceType === "Module";
  }

  /** True when this is an admin / control-plane workspace. */
  get isAdminWorkspace(): boolean {
    return this.workspaceType === "Admin";
  }

  /** True when this workspace should only appear in tenant context. */
  get isTenantOnly(): boolean {
    return this.contextScope === "TenantOnly";
  }

  /** True when this workspace should only appear in platform context. */
  get isPlatformOnly(): boolean {
    return this.contextScope === "PlatformOnly";
  }

  /** Short 2-char abbreviation used in pill labels. */
  get abbreviation(): string {
    const name = this.workspaceNameEn || this.workspaceKey;
    const words = name.trim().split(/\s+/);
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  /** True when menu items have been JIT-loaded (not empty stubs). */
  get hasMenuItems(): boolean {
    return this.menuItems.length > 0;
  }

  // ── Serialisation (for localStorage cache round-trip) ──────────────────────

  toData(): WorkspaceGroupData {
    return {
      workspaceId: this.workspaceId,
      workspaceKey: this.workspaceKey,
      workspaceNameEn: this.workspaceNameEn,
      workspaceNameAr: this.workspaceNameAr,
      workspaceIcon: this.workspaceIcon,
      workspaceSortOrder: this.workspaceSortOrder,
      colorHue: this.colorHue,
      colorChroma: this.colorChroma,
      workspaceType: this.workspaceType,
      menuItems: this.menuItems.map((item) => item.toData()),
      isLocked: this.isLocked,
      homeRoute: this.homeRoute,
      platformHomeRoute: this.platformHomeRoute,
      isPinned: this.isPinned,
      pinSortOrder: this.pinSortOrder,
      contextScope: this.contextScope,
      accessibleItemCount: this.accessibleItemCount,
      effectiveHomeRoute: this.effectiveHomeRoute,
      effectiveHomeSource: this.effectiveHomeSource,
      effectiveHomeMenuSlug: this.effectiveHomeMenuSlug,
      effectiveHomeLabelEn: this.effectiveHomeLabelEn,
      effectiveHomeLabelAr: this.effectiveHomeLabelAr,
      isEffectiveHomeEnforced: this.isEffectiveHomeEnforced,
      enforcingRoleName: this.enforcingRoleName,
      lockReason: this.lockReason,
    };
  }
}
