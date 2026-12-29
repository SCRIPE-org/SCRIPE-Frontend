import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";

/** Keep legacy Integrations restrictions alongside the API key permission resource. */
export function useIsApiKeyFieldRestricted() {
  const apiKeys = useIsFieldRestricted("apikeys");
  const integrations = useIsFieldRestricted("integrations");
  return (field: string) => apiKeys(field) || integrations(field);
}
