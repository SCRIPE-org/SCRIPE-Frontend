import type { AppRouteManifestEntry } from "./types.ts";

export const contactsRoutes: readonly AppRouteManifestEntry[] = [
  // Contacts Module (distinct from /crm/contacts)
  { pattern: "/contacts", binding: "menu_bound", menuRouteKey: "/contacts" },
  { pattern: "/contacts/contact-points", binding: "menu_bound", menuRouteKey: "/contacts" },
  {
    pattern: "/contacts/merge-candidates",
    binding: "menu_bound",
    menuRouteKey: "/contacts",
  },
  {
    pattern: "/contacts/directory",
    binding: "menu_bound",
    menuRouteKey: "/contacts/directory",
  },
  {
    pattern: "/contacts/directory/[id]",
    binding: "menu_bound",
    menuRouteKey: "/contacts/directory",
  },
  {
    pattern: "/contacts/organization-profiles",
    binding: "menu_bound",
    menuRouteKey: "/contacts",
  },
  { pattern: "/contacts/person-profiles", binding: "menu_bound", menuRouteKey: "/contacts" },
  {
    pattern: "/contacts/contact-relationships",
    binding: "menu_bound",
    menuRouteKey: "/contacts",
  },
  { pattern: "/contacts/contact-roles", binding: "menu_bound", menuRouteKey: "/contacts" },
];
