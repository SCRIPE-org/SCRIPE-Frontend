import { parseUtcDate } from "@core/common/utils";

/** A projected response can omit a field or null it when access is restricted. */
export interface ApiKeyLifecycleFields {
  expiresAt?: string | null;
  revokedAt?: string | null;
  isActive?: boolean | null;
}

export type ApiKeyStatus = "active" | "expired" | "revoked" | "unknown";

/** Only explicit, visible nulls document the absence of expiry or revocation. */
export function apiKeyStatus({
  expiresAt,
  revokedAt,
  isActive,
}: ApiKeyLifecycleFields): ApiKeyStatus {
  if (parseUtcDate(revokedAt)) return "revoked";
  if (revokedAt !== null) return "unknown";
  if (expiresAt !== null) {
    const expiry = parseUtcDate(expiresAt);
    if (!expiry) return "unknown";
    if (expiry.getTime() <= Date.now()) return "expired";
  }
  return isActive === true ? "active" : "unknown";
}
