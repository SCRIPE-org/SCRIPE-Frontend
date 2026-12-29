import { cidrv4, cidrv6, ipv4, ipv6, union } from "zod";

export const apiKeyAddressLimit = 200;

// The middleware expects an integer prefix. A numeric range check alone admits fractions.
const address = union([ipv4(), ipv6(), cidrv4(), cidrv6().regex(/\/\d+$/)]);

// ApiKeyUsageMiddleware compares plain addresses as exact text. Do not rewrite IP spelling.
export function normalizeApiKeyAddresses(value: string) {
  return value
    .trim()
    .split(/[,،][ \t]*(?:\r\n?|\n)?|\r\n?|\n/)
    .map((entry) => entry.trim())
    .join(",");
}

export function validateApiKeyAddresses(value: string) {
  const normalized = normalizeApiKeyAddresses(value);
  if (!normalized) return null;
  if (normalized.length > apiKeyAddressLimit) return "addressLength";
  const seen = new Set<string>();
  for (const entry of normalized.split(",")) {
    if (!address.safeParse(entry).success) return "addressInvalid";
    if (seen.has(entry)) return "addressDuplicate";
    seen.add(entry);
  }
  return null;
}
