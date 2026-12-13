import { IDENTITY_ENDPOINTS } from "./identity.endpoints";
import { TENANTS_ENDPOINTS } from "./tenants.endpoints";
import { WEBHOOKS_ENDPOINTS } from "./webhooks.endpoints";
import { SYSTEM_ENDPOINTS } from "./system.endpoints";

export { buildUrl } from "./_shared";

// ── Named re-exports (import individual namespaces in data-layer files) ──────
export {
  IDENTITY_ENDPOINTS,
  TENANTS_ENDPOINTS,
  WEBHOOKS_ENDPOINTS,
  SYSTEM_ENDPOINTS,
};
