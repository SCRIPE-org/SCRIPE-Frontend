"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { parseBilingualOptions } from "@core/ui/forms/bilingual-options-editor";
import { getCustomFieldsContainer } from "../../../../di";
import { VALUE_TYPE_CATALOG, type CustomFieldValueTypeName } from "../registries/valueTypeRegistry";
import {
  VALIDATOR_KIND_CATALOG,
  type ValidatorKindName,
} from "../registries/validatorKindRegistry";
import {
  SENSITIVITY_BADGE_VARIANTS,
  formatDetailDate,
} from "../dialogs/detail/detailHelpers";

export interface UseCustomFieldDetailDialogViewModelArgs {
  open: boolean;
  fieldId: string | null;
}

/**
 * ViewModel fetching and formatting a custom field definition, entity type metadata,
 * field groups, and bilingual validation/sensitivity labels for {@link CustomFieldDetailDialog}.
 */
export function useCustomFieldDetailDialogViewModel({
  open,
  fieldId,
}: UseCustomFieldDetailDialogViewModelArgs) {
  const { t, language, direction } = useI18n();
  const tenantId = useCurrentTenantId();
  const { customFieldRepository, fieldGroupRepository } = getCustomFieldsContainer();

  const {
    data: field,
    isLoading: isFieldLoading,
    isError: isFieldError,
    refetch: refetchField,
  } = useQuery({
    queryKey: ["customFields", "detail", tenantId ?? "host", fieldId],
    queryFn: () => customFieldRepository.getById(fieldId!),
    enabled: Boolean(open && fieldId),
    staleTime: 30_000,
  });

  const { data: entityTypes = [] } = useQuery({
    queryKey: ["customFields", "entityTypes", tenantId ?? "host"],
    queryFn: () => customFieldRepository.getEntityTypes(),
    staleTime: 1000 * 60 * 60,
  });

  const { data: fieldGroups = [] } = useQuery({
    queryKey: ["customFields", "fieldGroups", field?.entityTypeKey, tenantId ?? "host"],
    queryFn: () => fieldGroupRepository.getByEntityType(field!.entityTypeKey),
    enabled: Boolean(open && field?.entityTypeKey && field?.fieldGroupId),
    staleTime: 1000 * 60 * 5,
  });

  const entityTypeInfo = field?.entityTypeKey
    ? (entityTypes.find((e) => e.key === field.entityTypeKey) ?? null)
    : null;

  const entityTypeDisplayName = entityTypeInfo
    ? language === "ar"
      ? entityTypeInfo.displayNameAr || entityTypeInfo.displayNameEn
      : entityTypeInfo.displayNameEn
    : (field?.entityTypeKey ?? "—");

  const referenceTargetInfo = field?.referenceTargetEntityTypeKey
    ? (entityTypes.find((e) => e.key === field.referenceTargetEntityTypeKey) ?? null)
    : null;

  const referenceTargetDisplayName = (() => {
    if (!field?.referenceTargetEntityTypeKey) {
      return t("customField.details.fields.unpinnedReference");
    }
    if (!referenceTargetInfo) return field.referenceTargetEntityTypeKey;
    const localizedName =
      language === "ar"
        ? referenceTargetInfo.displayNameAr || referenceTargetInfo.displayNameEn
        : referenceTargetInfo.displayNameEn;
    return `${localizedName} (${field.referenceTargetEntityTypeKey})`;
  })();

  const fieldGroupName = (() => {
    if (!field?.fieldGroupId) return t("customField.details.fields.noGroup");
    const group = fieldGroups.find((g) => g.id === field.fieldGroupId);
    if (!group) return t("customField.details.fields.noGroup");
    const en = group.labelEn || (group as unknown as { nameEn?: string }).nameEn || "";
    const ar = group.labelAr || (group as unknown as { nameAr?: string }).nameAr || "";
    return language === "ar" ? ar || en : en || t("customField.details.fields.noGroup");
  })();

  const optionsList = useMemo(() => {
    if (!field || (!field.options && !field.optionsAr)) return [];
    return parseBilingualOptions(field.options ?? "", field.optionsAr ?? "");
  }, [field]);

  const valueTypeMeta = field
    ? VALUE_TYPE_CATALOG[field.valueType as CustomFieldValueTypeName]
    : null;
  const valueTypeDisplayName = (() => {
    if (!field) return "";
    if (valueTypeMeta?.labelKey) {
      const translated = t(valueTypeMeta.labelKey);
      if (translated && !translated.startsWith("customField.valueTypes.")) {
        return translated;
      }
    }
    return field.valueType;
  })();

  const validatorMeta = field?.validatorKind
    ? VALIDATOR_KIND_CATALOG[field.validatorKind as ValidatorKindName]
    : null;
  const validatorDisplayName = (() => {
    if (!field?.validatorKind) return t("customField.details.fields.noValidator");
    if (validatorMeta?.labelKey) {
      const translated = t(validatorMeta.labelKey);
      if (translated && !translated.startsWith("customField.validatorKinds.")) {
        return translated;
      }
    }
    return field.validatorKind;
  })();

  const sensitivityLevel = field?.sensitivity ?? "None";
  const sensitivityBadgeVariant = SENSITIVITY_BADGE_VARIANTS[sensitivityLevel] ?? "outline";
  const sensitivityDisplayName = (() => {
    const key = `customField.sensitivity.${sensitivityLevel.toLowerCase()}`;
    const translated = t(key);
    return translated && !translated.startsWith("customField.sensitivity.")
      ? translated
      : sensitivityLevel;
  })();

  const formatDate = (iso?: string | null) => formatDetailDate(iso, language);

  return {
    t,
    direction,
    field,
    isFieldLoading,
    isFieldError,
    refetchField,
    entityTypeDisplayName,
    fieldGroupName,
    optionsList,
    valueTypeMeta,
    valueTypeDisplayName,
    validatorDisplayName,
    sensitivityBadgeVariant,
    sensitivityDisplayName,
    formatDate,
    hasOptions: valueTypeMeta?.hasOptions ?? false,
    hasPlaceholder: valueTypeMeta?.hasPlaceholder ?? true,
    isReferenceType: field?.valueType === "EntityReference",
    referenceTargetDisplayName,
  };
}
