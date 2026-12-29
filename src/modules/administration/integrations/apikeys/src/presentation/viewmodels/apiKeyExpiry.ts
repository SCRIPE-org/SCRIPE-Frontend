// Only this explicit choice maps to the API's null expiry.
export const noExpiry = "never";

export function maxApiKeyDays() {
  // Issuance time on the server remains authoritative.
  return Date.UTC(9999, 11, 31) / 86400000 - Math.floor(Date.now() / 86400000);
}

export function validApiKeyDays(value: unknown, maximum: number) {
  if (typeof value !== "number" && typeof value !== "string") return false;
  return /^\d+$/.test(String(value)) && Number(value) >= 1 && Number(value) <= maximum;
}
