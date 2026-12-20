import { type UserProfileJson } from "../models/AuthModel";

export function readAdoptedJwtBooleanClaim(
  token: string,
  keys: readonly string[],
): boolean | undefined {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return undefined;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json =
      typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json) as Record<string, unknown>;
    for (const key of keys) {
      const value = parsed?.[key];
      if (typeof value === "boolean") return value;
      if (value === "true") return true;
      if (value === "false") return false;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export const PRINCIPAL_POLICY_TIMEOUT_MS = 15_000;

export function parseAuthoritativePrincipalProfile(
  raw: unknown,
): (UserProfileJson & { requireMfaEnrollment?: boolean }) | null {
  let candidate: unknown = raw;
  if (typeof candidate === "string") {
    try {
      candidate = JSON.parse(candidate) as unknown;
    } catch {
      return null;
    }
  }
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return null;
  }
  return candidate as UserProfileJson & { requireMfaEnrollment?: boolean };
}
