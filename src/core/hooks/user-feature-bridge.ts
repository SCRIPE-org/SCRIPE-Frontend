/**
 * Minimal core-owned shape of a user's active subscription feature entry
 * used by {@link useUserFeatures} without importing module internals.
 */
export interface CustomerAccountSubscriptionFeatureEntry {
  featureKey: string;
  value: string;
  valueType: string;
  displayNameEn?: string;
  displayNameAr?: string;
}

/**
 * Minimal core-owned shape of the current user's subscription payload.
 */
export interface CustomerAccountSubscriptionSnapshot {
  planName?: string;
  features?: CustomerAccountSubscriptionFeatureEntry[];
}

export type CustomerAccountSubscriptionFetcher = () => Promise<CustomerAccountSubscriptionSnapshot | null>;

let registeredFetcher: CustomerAccountSubscriptionFetcher | null = null;

/**
 * Registers the active Entitlements subscription fetcher during module bootstrap.
 */
export function registerCustomerAccountSubscriptionFetcher(fetcher: CustomerAccountSubscriptionFetcher | null): void {
  registeredFetcher = fetcher;
}

/**
 * Retrieves the registered subscription fetcher, or `null` before module bootstrap.
 */
export function getCustomerAccountSubscriptionFetcher(): CustomerAccountSubscriptionFetcher | null {
  return registeredFetcher;
}
