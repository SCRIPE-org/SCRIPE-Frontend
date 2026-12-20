export type ManifestRouteBinding = "public" | "shell_authenticated" | "menu_bound";

/**
 * Capability lifecycle status separating product release availability from
 * commercial entitlements, PBAC permissions, and operational scope context.
 */
export type RouteAvailability =
  | "published"
  | "preview"
  | "dev"
  | "deferred"
  | "deprecated"
  | "retired";

export interface AppRouteManifestEntry {
  /** Backend-compatible URL pattern (e.g., "/roles", "/roles/[id]") */
  pattern: string;
  /** Route security classification */
  binding: ManifestRouteBinding;
  /**
   * Canonical backend MenuItem route key in `/menus/navigation/routes`.
   * Child, create, edit, and detail routes map to their owning MenuItem route.
   */
  menuRouteKey?: string;
  /** True when the route explicitly requires an active tenant context. */
  requiresTenantContext?: boolean;
  /** True when the route must never be publicly/anonymously exposed in production. */
  devOnly?: boolean;
  /** Capability availability lifecycle; defaults to `"dev"` when `devOnly`, else `"published"`. */
  availability?: RouteAvailability;
}
