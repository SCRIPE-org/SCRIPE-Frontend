/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type React from "react";
import type { FieldConfig } from "@core/ui/forms/generic-form";

/**
 * Custom validation error thrown when a custom field value violates validation constraints.
 * Allows save workflows to distinguish validation errors from API failure states.
 */
export class CustomFieldValidationError extends Error {}

/**
 * Mirrors CustomFields.Domain.Enums.CustomFieldValueType wire names.
 */
export type CustomFieldValueTypeName =
  | "Text"
  | "Number"
  | "Boolean"
  | "Date"
  | "Select"
  | "LongText"
  | "DateTime"
  | "MultiSelect"
  | "Email"
  | "Url"
  | "Phone"
  | "Percent"
  | "Rating"
  | "Currency"
  | "Duration"
  | "Time"
  | "Color"
  | "EntityReference"
  | "UserReference"
  | "File"
  | "Image"
  | "RichText";

export interface CustomFieldColumnDefinition {
  key: string;
  labelEn: string;
  labelAr: string | null;
  valueType: CustomFieldValueTypeName;
  options: string[] | null;
  sortOrder: number;
  sensitivity?: number;
}

export interface BulkColumnValuesResult {
  columns: CustomFieldColumnDefinition[];
  valuesByOwnerId: Record<string, Record<string, unknown>>;
  hiddenKeysByOwnerId?: Record<string, string[]> | null;
}

export interface CustomFieldFormControlProps {
  field: FieldConfig;
  value: unknown;
  onChange: (next: unknown) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  error?: string;
}

export interface RestrictableCustomFieldKey {
  key: string;
  labelEn: string;
  isRequired: boolean;
}

export interface UseRestrictableCustomFieldKeysArgs {
  enabled?: boolean;
}

export interface UseRestrictableCustomFieldKeysResult {
  keys: RestrictableCustomFieldKey[];
  isLoading: boolean;
  isError: boolean;
  isTruncated: boolean;
  isAvailable: boolean;
}

export type UseRestrictableCustomFieldKeysHook = (
  permissionResource: string | undefined,
  args?: UseRestrictableCustomFieldKeysArgs,
) => UseRestrictableCustomFieldKeysResult;

export interface CustomFieldsSectionProps {
  configs: readonly FieldConfig[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  entityTypeKey?: string;
  entityDisplayName?: string;
  onFieldCreated?: () => void;
  isViewMode?: boolean;
  errors?: Record<string, string>;
  touched?: boolean;
  className?: string;
}

export type HostCustomFieldsSectionProps = Omit<CustomFieldsSectionProps, "configs"> & {
  configs?: readonly FieldConfig[];
  disabled?: boolean;
};

/** Localized copy travels with the cached form definition, separately from values and rules. */
export type CustomFieldFormConfig = FieldConfig & {
  arabicDisplay?: Pick<FieldConfig, "label" | "placeholder" | "description">;
};

export interface CustomFieldsExtensionApi {
  getFormFields: (entityTypeKey: string, ownerId?: string) => Promise<CustomFieldFormConfig[]>;
  saveValues: (
    entityTypeKey: string,
    ownerId: string,
    valuesByCustomFieldKey: Record<string, unknown>,
  ) => Promise<void>;
  getBulkColumnValues: (
    entityTypeKey: string,
    ownerIds: string[],
  ) => Promise<BulkColumnValuesResult>;
  assertValuesValid?: (
    fieldConfigs: FieldConfig[],
    values: Record<string, unknown>,
    t: any,
  ) => void;
  revealValue?: (entityTypeKey: string, ownerId: string, fieldKey: string) => Promise<unknown>;
  InlineAddTrigger: React.ComponentType<{
    entityTypeKey: string;
    entityDisplayName?: string;
    onCreated: () => void;
  }>;
  FieldControl?: React.ComponentType<CustomFieldFormControlProps>;
  formatValueForDisplay?: (
    valueType: CustomFieldValueTypeName,
    value: unknown,
    language: string,
    t: (key: string, params?: Record<string, string | number>) => string,
  ) => React.ReactNode;
  Section?: React.ComponentType<CustomFieldsSectionProps>;
  useRestrictableCustomFieldKeys?: UseRestrictableCustomFieldKeysHook;
}

let registeredApi: CustomFieldsExtensionApi | null = null;

/**
 * Registers the active CustomFields module extension implementation at app startup.
 */
export function registerCustomFieldsExtension(api: CustomFieldsExtensionApi): void {
  registeredApi = api;
}

/**
 * Retrieves the currently registered CustomFields module extension, or `null` if unregistered.
 */
export function getCustomFieldsExtension(): CustomFieldsExtensionApi | null {
  return registeredApi;
}
