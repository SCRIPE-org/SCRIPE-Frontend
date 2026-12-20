import type { FieldConfig } from "./generic-form";

interface FormSection {
  section?: string;
  sectionLabelKey?: string;
  fields: FieldConfig[];
  gridded: boolean;
}

/** Group adjacent fields only. Translation never changes the section identity. */
export function groupFormFields(fields: readonly FieldConfig[]): FormSection[] {
  const groups: FormSection[] = [];
  for (const field of fields) {
    let group = groups.at(-1);
    if (!group || group.section !== field.section) {
      group = { section: field.section, fields: [], gridded: false };
      groups.push(group);
    }
    group.sectionLabelKey ??= field.sectionLabelKey;
    if (field.colSpan !== undefined && field.type !== "hidden") group.gridded = true;
    group.fields.push(field);
  }
  return groups;
}

export function sectionHeading(group: FormSection, translate: (key: string) => string) {
  const key = group.sectionLabelKey;
  if (!key) return group.section;
  const label = translate(key);
  return label && label !== key ? label : group.section;
}
