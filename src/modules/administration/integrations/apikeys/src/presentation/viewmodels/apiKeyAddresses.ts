import { cidrv4, cidrv6, ipv4, ipv6, union } from "zod";

export const apiKeyAddressLimit = 200;

// The middleware expects an integer prefix. A numeric range check alone admits fractions.
const address = union([ipv4(), ipv6(), cidrv4(), cidrv6().regex(/\/\d+$/)]);

// Keep the entered spelling for review and transport. The server compares parsed addresses.
export function normalizeApiKeyAddresses(value: string) {
  return value
    .trim()
    .split(/[,،][ \t]*(?:\r\n?|\n)?|\r\n?|\n/)
    .map((entry) => entry.trim())
    .join(",");
}

// A zero prefix covers its entire family, even when the host has nonzero bits.
// Describe explicit rules only. Never rewrite a family-wide range to an empty list.
export function apiKeyOpenNetwork(value: string) {
  if (!value.includes("/0") || validateApiKeyAddresses(value)) return null;
  let v4 = false;
  let v6 = false;
  for (const entry of normalizeApiKeyAddresses(value).split(",")) {
    if (!entry.endsWith("/0")) continue;
    if (entry.includes(":")) v6 = true;
    else v4 = true;
  }
  return v4 && v6 ? "both" : v4 ? "v4" : v6 ? "v6" : null;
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
