/**
 * Customization Module Permissions
 *
 * Covers: Menus, Themes, Bundles
 */
export const CUSTOMIZATION_PERMISSIONS = {
  // ── Menus ───────────────────────────────────────────────
  MENUS_VIEW: "menus.view",
  MENUS_CREATE: "menus.create",
  MENUS_UPDATE: "menus.update",
  MENUS_DELETE: "menus.delete",
  MENUS_MANAGE_LINKS: "menus.manage_links",
  MENUS_CUSTOMIZE: "menus.customize",

  // ── Themes (Retired Marketplace — view tombstone kept for BE menu parity) ──
  THEMES_VIEW: "themes.view",

  // ── Bundles ─────────────────────────────────────────────
  BUNDLES_VIEW: "bundles.view",
  BUNDLES_VIEW_DETAILS: "bundles.view_details",
  BUNDLES_CREATE: "bundles.create",
  BUNDLES_UPDATE: "bundles.update",
  BUNDLES_DELETE: "bundles.delete",
} as const;
