/**
 * `ImportSchemaBundleCommandHandler.MaxItems` — combined groups-plus-definitions ceiling
 * mirrored for client-side pre-flight UX messaging.
 */
export const MAX_IMPORT_ITEMS = 10_000;

/** Un-transformed JSON object forwarded to `POST /v1/custom-fields/schema/import`. */
export type SchemaImportBundlePayload = Record<string, unknown>;

/**
 * Checks whether a parsed JSON value looks structurally like a custom-fields schema bundle.
 */
export function looksLikeSchemaBundlePayload(value: unknown): value is SchemaImportBundlePayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.formatVersion === "number" &&
    Array.isArray(candidate.groups) &&
    Array.isArray(candidate.definitions)
  );
}
