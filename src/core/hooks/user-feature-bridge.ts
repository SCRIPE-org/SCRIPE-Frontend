/**
 * Minimal core-owned shape of a user's active subscription feature entry
 * used by {@link useUserFeatures} without importing module internals.
 */
export interface UserSubscriptionFeatureEntry {
  featureKey: string;
  value: string;
  valueType: string;
  displayNameEn?: string;
  displayNameAr?: string;
}

/**
 * Minimal core-owned shape of the current user's subscription payload.
 */
export interface UserSubscriptionSnapshot {
  planName?: string;
  features?: UserSubscriptionFeatureEntry[];
}

export type UserSubscriptionFetcher = () => Promise<UserSubscriptionSnapshot | null>;

let registeredFetcher: UserSubscriptionFetcher | null = null;

/**
 * Registers the active Entitlements subscription fetcher during module bootstrap.
 */
export function registerUserSubscriptionFetcher(fetcher: UserSubscriptionFetcher | null): void {
  registeredFetcher = fetcher;
}

/**
 * Retrieves the registered subscription fetcher, or `null` before module bootstrap.
 */
export function getUserSubscriptionFetcher(): UserSubscriptionFetcher | null {
  return registeredFetcher;
}
