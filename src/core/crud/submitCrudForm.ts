import { getCustomFieldsExtension, type useCustomFieldsFormFields } from "./customFieldsExtension";
import { prepareCrudSubmission } from "./prepareCrudSubmission";

export type FieldDiscovery = Pick<
  ReturnType<typeof useCustomFieldsFormFields>,
  "isReady" | "hasSettled" | "error" | "refetch"
>;

type Values = Record<string, unknown>;
type Submission = {
  data: Values;
  isRestricted: (name: string) => boolean;
  discovery: FieldDiscovery;
  entityTypeKey?: string;
  typedCustomFieldRestrictions?: boolean;
};

export interface CrudWrites {
  createItem: (data: Values) => Promise<unknown>;
  updateItem: (id: string, data: Values) => Promise<unknown>;
  confirmCreateSuccess?: () => void;
  confirmUpdateSuccess?: () => void;
  setIsCreateModalOpen: (open: boolean) => void;
  closeEditModal: () => void;
}

// Propagate failures to GenericForm. Success effects must wait for both writes.
async function saveValues(
  entityTypeKey: string,
  ownerId: string,
  values: Values,
  discovery: FieldDiscovery,
) {
  const api = getCustomFieldsExtension();
  if (!api) {
    throw new Error(
      "entityTypeKey was set on a CrudConfig but the CustomFields extension is not registered — check that src/shell/workspace-bootstrap.ts imports the CustomFields bootstrap module.",
    );
  }
  await api.saveValues(entityTypeKey, ownerId, values);
  void discovery.refetch();
}

export async function submitCrudCreate(
  model: Pick<CrudWrites, "createItem" | "confirmCreateSuccess" | "setIsCreateModalOpen">,
  { data, isRestricted, discovery, entityTypeKey, typedCustomFieldRestrictions }: Submission,
) {
  if (entityTypeKey && (!discovery.isReady || discovery.error)) return;
  const { entityData, customFieldValues } = prepareCrudSubmission(
    data,
    isRestricted,
    typedCustomFieldRestrictions,
  );
  const deferred = entityData.deferCustomFieldsToSetup;
  delete entityData.deferCustomFieldsToSetup;
  const created = await model.createItem(entityData);
  if (entityTypeKey && !deferred && Object.keys(customFieldValues).length > 0) {
    const newId = (created as { id?: string } | undefined)?.id;
    if (!newId) {
      throw new Error(
        "Custom field values could not be saved: this screen's create response did not return an id. entityTypeKey requires createItem to resolve to { id }.",
      );
    }
    await saveValues(entityTypeKey, newId, customFieldValues, discovery);
  }
  if (model.confirmCreateSuccess) model.confirmCreateSuccess();
  else model.setIsCreateModalOpen(false);
}

export async function submitCrudUpdate(
  model: Pick<CrudWrites, "updateItem" | "confirmUpdateSuccess" | "closeEditModal">,
  {
    data,
    isRestricted,
    discovery,
    entityTypeKey,
    typedCustomFieldRestrictions,
    recordId,
    closeHost,
  }: Submission & {
    recordId: string;
    closeHost?: () => void;
  },
) {
  const { entityData, customFieldValues } = prepareCrudSubmission(
    data,
    isRestricted,
    typedCustomFieldRestrictions,
  );
  await model.updateItem(recordId, entityData);
  if (entityTypeKey && Object.keys(customFieldValues).length > 0) {
    await saveValues(entityTypeKey, recordId, customFieldValues, discovery);
  }
  if (model.confirmUpdateSuccess) model.confirmUpdateSuccess();
  else if (!closeHost) model.closeEditModal();
  closeHost?.();
}
