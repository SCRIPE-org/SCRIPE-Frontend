import { decodeCustomFieldName } from "./customFieldsExtension";

/** Apply field permissions to the decoded keys before either save operation. */
export function prepareCrudSubmission(
  data: Record<string, unknown>,
  isRestricted: (key: string) => boolean,
) {
  const entityData: Record<string, unknown> = {};
  const customFieldValues: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(data)) {
    const customKey = decodeCustomFieldName(name);
    if (isRestricted(customKey ?? name) || value === "***") continue;
    if (customKey === null) {
      entityData[name] = value;
    } else {
      // The custom-field API clears values with null. Entity inputs keep empty strings.
      customFieldValues[customKey] = value === "" ? null : value;
    }
  }
  return { entityData, customFieldValues };
}
