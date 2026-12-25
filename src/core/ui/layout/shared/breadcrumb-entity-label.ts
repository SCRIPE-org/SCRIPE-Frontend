"use client";

/**
 * Shared Entity Detail Breadcrumb Resolution (`SCRIPE-836`)
 *
 * Mirrors `NexusTopbar` entity-singular breadcrumb formatting in a shell-neutral helper so
 * both Adaptive Shell and Legacy Nexus render localized detail titles (e.g., `"Lead Details"` /
 * `"تفاصيل العميل المحتمل"`) instead of exposing raw UUIDs or encrypted GUID tokens.
 */

export const KNOWN_ENTITY_SINGULAR_SEGMENTS: ReadonlySet<string> = new Set([
  "roles",
  "users",
  "customer-accounts",
  "tenants",
  "editions",
  "user-groups",
  "leads",
  "opportunities",
  "accounts",
  "contacts",
  "activities",
  "pipelines",
  "bookings",
  "facilities",
  "resources",
  "athletes",
  "employees",
  "staff-members",
  "employment-records",
  "webhooks",
  "oauth-apps",
  "apikeys",
  "domains",
  "customers",
  "invoices",
  "payments",
  "permissions",
  "features",
  "plugins",
]);

/** Returns true when a URL path segment looks like a UUID/GUID or encrypted ID token. */
export function isBreadcrumbIdSegment(segment: string): boolean {
  if (!segment) return false;
  const isGuid =
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(segment);
  if (isGuid) return true;
  return segment.length >= 20 && /^[a-zA-Z0-9_\-+ /=]+$/.test(segment);
}

/**
 * Formats a plural parent route segment into a localized `"<Entity> Details"` breadcrumb label.
 */
export function formatBreadcrumbEntityDetailsLabel(
  parentSegment: string,
  t: (key: string, params?: Record<string, string | number>) => string,
): string {
  if (!parentSegment) return t("common.details");
  const normalizedSegment = parentSegment.trim().toLowerCase();

  if (KNOWN_ENTITY_SINGULAR_SEGMENTS.has(normalizedSegment)) {
    const singularEntity = t(`navigation.entitySingulars.${normalizedSegment}`);
    return t("navigation.entityDetailsTitle", { entity: singularEntity });
  }

  const routeSegmentKey = `nav.routeSegments.${normalizedSegment}`;
  const localizedRouteSegment = t(routeSegmentKey);
  if (localizedRouteSegment && localizedRouteSegment !== routeSegmentKey) {
    return t("navigation.entityDetailsTitle", { entity: localizedRouteSegment });
  }

  let word = parentSegment.replace(/[-_]/g, " ");
  if (word.toLowerCase().endsWith("ies") && word.length > 3) {
    word = `${word.slice(0, -3)}y`;
  } else if (word.toLowerCase().endsWith("s") && word.length > 1) {
    word = word.slice(0, -1);
  }
  const capitalized = word.replace(/\b\w/g, (ch) => ch.toUpperCase());
  return t("navigation.entityDetailsTitle", { entity: capitalized });
}
