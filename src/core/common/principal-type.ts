/** Wire values for operational staff and customer sign-ins, shared by the browser and relay. */
const principalTypes = ["user", "customer_account"] as const;

export type PrincipalType = (typeof principalTypes)[number];

export function isPrincipalType(value: unknown): value is PrincipalType {
  return principalTypes.some((type) => type === value);
}
