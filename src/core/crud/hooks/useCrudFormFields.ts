import { useMemo } from "react";
import type { FieldConfig } from "@core/ui/forms/generic-form";
import type { RecordHostIntent } from "@core/record-experience";
import type { CrudConfig } from "../crud-config";
import { customFieldSection } from "../customFieldSection";
import { isCrudFieldRestricted, useCustomFieldsFormFields } from "../customFieldsExtension";
import { useCrudI18n } from "./useCrudI18n";

type Restriction = (key: string) => boolean;

interface FieldOptions<T> {
  config?: Pick<
    CrudConfig<T>,
    | "entityTypeKey"
    | "customFieldsReadOnly"
    | "typedCustomFieldRestrictions"
    | "createFields"
    | "editFields"
    | "formKey"
  >;
  propCreateFields?: FieldConfig[];
  propEditFields?: CrudConfig<T>["editFields"];
  model: {
    isCreateModalOpen?: boolean;
    isEditModalOpen?: boolean;
    viewModalOpen?: boolean;
    editingItem?: T | null;
    viewItem?: T | null;
  };
  hostRecord: T | null;
  intent: RecordHostIntent;
  isFieldRestricted: Restriction;
  effectiveIsFieldRestricted: Restriction;
}

function ownerId(item: unknown) {
  return (item as { id?: string } | null)?.id;
}

function visibleFields(
  own: FieldConfig[],
  custom: FieldConfig[],
  restricted: Restriction,
  typed: boolean,
  tableRestricted?: Restriction,
) {
  return [...own, ...custom].filter((field) => {
    return (
      !(tableRestricted && isCrudFieldRestricted(field.name, tableRestricted, typed)) &&
      !isCrudFieldRestricted(field.name, restricted, typed)
    );
  });
}

function resolveFields<T>(source: CrudConfig<T>["editFields"], item: T | null | undefined) {
  // Dynamic field factories require a real record, including during modal dismissal.
  if (typeof source === "function") return item ? source(item) : [];
  return source ?? [];
}

export function useCrudFormFields<T>({
  config,
  propCreateFields,
  propEditFields,
  model,
  hostRecord,
  intent,
  isFieldRestricted,
  effectiveIsFieldRestricted,
}: FieldOptions<T>) {
  const { t } = useCrudI18n();
  const createFields = config?.createFields ?? propCreateFields;
  const editSource = config?.editFields ?? propEditFields ?? propCreateFields ?? createFields;
  const hostEditItem = intent === "edit" ? hostRecord : null;
  const hostViewItem = intent === "view" ? hostRecord : null;
  const typed = config?.typedCustomFieldRestrictions === true;
  const writableEntityTypeKey = config?.customFieldsReadOnly ? undefined : config?.entityTypeKey;
  const customFieldsForCreate = useCustomFieldsFormFields(
    model.isCreateModalOpen ? writableEntityTypeKey : undefined,
    undefined,
  );
  const customFieldsForEdit = useCustomFieldsFormFields(
    model.isEditModalOpen || hostEditItem ? writableEntityTypeKey : undefined,
    ownerId(model.isEditModalOpen ? model.editingItem : hostEditItem),
  );
  const customFieldsForView = useCustomFieldsFormFields(
    model.viewModalOpen || hostViewItem ? config?.entityTypeKey : undefined,
    ownerId(model.viewModalOpen ? model.viewItem : hostViewItem),
  );

  const rawCustomConfigs = customFieldsForCreate.fieldConfigs;
  const createFieldsWithCustom = useMemo(() => {
    const hasCustomFields = rawCustomConfigs.length > 0;
    const hasSendSetupEmail = Boolean(createFields?.some((f) => f.name === "sendSetupEmail"));
    const alreadyHasDeferSwitch = Boolean(
      createFields?.some((f) => f.name === "deferCustomFieldsToSetup"),
    );

    // If there are no custom fields for the entity, do not include deferCustomFieldsToSetup
    let baseFields = createFields ?? [];
    if (!hasCustomFields && alreadyHasDeferSwitch) {
      baseFields = baseFields.filter((f) => f.name !== "deferCustomFieldsToSetup");
    }

    if (!hasCustomFields) {
      return baseFields.filter((field) => !isFieldRestricted(field.name));
    }

    const shouldInjectDeferSwitch = hasSendSetupEmail && !alreadyHasDeferSwitch;
    const hasDeferSwitch = alreadyHasDeferSwitch || shouldInjectDeferSwitch;

    const mappedCustomConfigs = hasDeferSwitch
      ? rawCustomConfigs.map((fc) => ({
          ...fc,
          isVisible: (values: Record<string, unknown>) =>
            (values.sendSetupEmail === false || values.deferCustomFieldsToSetup === false) &&
            (!fc.isVisible || fc.isVisible(values)),
        }))
      : rawCustomConfigs;

    const injectedFields: FieldConfig[] = [];
    if (shouldInjectDeferSwitch) {
      const deferSwitch: FieldConfig = {
        name: "deferCustomFieldsToSetup",
        label: t("admin.deferCustomFieldsToSetup") || "Complete custom fields during account setup",
        type: "switch",
        description:
          t("admin.deferCustomFieldsToSetupDescription") ||
          "Allow completing custom fields during the account setup invitation flow",
        ...customFieldSection,
        defaultValue: false,
        isVisible: (values: Record<string, unknown>) => values.sendSetupEmail !== false,
      };
      injectedFields.push(deferSwitch);
    }

    return [...baseFields, ...injectedFields, ...mappedCustomConfigs].filter(
      (field) => !isCrudFieldRestricted(field.name, isFieldRestricted, typed),
    );
  }, [createFields, rawCustomConfigs, isFieldRestricted, typed, t]);

  const editingItem = model.editingItem;
  const viewingItem = model.viewModalOpen ? model.viewItem : null;
  const ownEditFields = useMemo(
    () => resolveFields(editSource, editingItem),
    [editSource, editingItem],
  );
  const editCustom = customFieldsForEdit.fieldConfigs;
  const viewCustom = customFieldsForView.fieldConfigs;
  const editFieldsWithCustom = useMemo(
    () => visibleFields(ownEditFields, editCustom, isFieldRestricted, typed),
    [ownEditFields, editCustom, isFieldRestricted, typed],
  );
  const viewFieldsWithCustom = useMemo(
    () =>
      visibleFields(resolveFields(editSource, viewingItem), viewCustom, isFieldRestricted, typed),
    [editSource, viewingItem, viewCustom, isFieldRestricted, typed],
  );

  // Adding a custom field must not reset values already typed in the form.
  const editFormKey =
    "edit-form-" +
    (ownerId(editingItem) || "new") +
    "-" +
    JSON.stringify(ownEditFields.map((field) => field.name).sort()) +
    "-" +
    (config?.formKey || 0);

  function resolveHostFields(record: T, mode: RecordHostIntent) {
    return visibleFields(
      resolveFields(editSource, record),
      mode === "edit" ? editCustom : viewCustom,
      isFieldRestricted,
      typed,
      effectiveIsFieldRestricted,
    );
  }
  return {
    canDefineEditFields: Boolean(config?.editFields || propEditFields || createFields),
    resolveHostFields,
    dialogFields: {
      writableEntityTypeKey,
      createFields,
      createFieldsWithCustom,
      editFieldsWithCustom,
      viewFieldsWithCustom,
      editFormKey,
      customFieldsForCreate,
      customFieldsForEdit,
      customFieldsForView,
    },
  };
}
