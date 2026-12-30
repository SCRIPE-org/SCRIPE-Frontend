import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { GenericModal } from "./generic-modal";
import { GenericForm, type FieldConfig } from "@core/ui/forms/generic-form";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";
import { CrudWriteForm, CustomFieldsExtensionTrigger } from "./crud-write-form";
import { useCrudI18n } from "../hooks/useCrudI18n";
import type { CrudConfig } from "../crud-config";
import {
  submitCrudCreate,
  submitCrudUpdate,
  type FieldDiscovery,
  type CrudWrites,
} from "../submitCrudForm";

type DialogItem<T> = T & Record<string, unknown> & { id: string };

interface DialogProps<T> {
  config?: CrudConfig<T>;
  viewModel: CrudWrites & {
    isCreateModalOpen: boolean;
    isEditModalOpen: boolean;
    editingItem?: DialogItem<T> | null;
    viewModalOpen: boolean;
    viewItem?: DialogItem<T> | null;
    closeViewModal: () => void;
  };
  entity: string;
  title: string;
  createFields?: FieldConfig[];
  createFieldsWithCustom: FieldConfig[];
  editFieldsWithCustom: FieldConfig[];
  viewFieldsWithCustom: FieldConfig[];
  editFormKey: string;
  writableEntityTypeKey?: string;
  customFieldsForCreate: FieldDiscovery;
  customFieldsForEdit: FieldDiscovery;
  customFieldsForView: FieldDiscovery;
  isFieldRestricted: (key: string) => boolean;
}

export function CrudFormDialogs<T>({
  config,
  viewModel,
  entity,
  title,
  createFields,
  createFieldsWithCustom,
  editFieldsWithCustom,
  viewFieldsWithCustom,
  editFormKey,
  writableEntityTypeKey,
  customFieldsForCreate,
  customFieldsForEdit,
  customFieldsForView,
  isFieldRestricted,
}: DialogProps<T>) {
  const { t } = useCrudI18n();
  const initialValues = (item?: DialogItem<T> | null) =>
    config?.editInitialValues && item ? config.editInitialValues(item) : item || {};
  return (
    <>
      {/* Unified Modal for Create */}
      <GenericModal
        open={viewModel.isCreateModalOpen}
        onOpenChange={viewModel.setIsCreateModalOpen}
        title={t("crud.modal.createTitle", { entity })}
        description={t("crud.modal.createDescription", { entity })}
        surface={config?.formSurface}
        // Keep the key tied to the screen's own fields. Including
        // the custom-field configs remounted the form (wiping it) every time
        // the inline "+ Add custom field" dialog added one.
        formKey={`create-form-${JSON.stringify(createFields?.map((f) => f.name).sort())}-${
          config?.formKey || 0
        }`}
      >
        {config?.formSurface === "Wizard" && (
          <div className="mb-4 flex items-center gap-2 rounded-nx-md border border-nx-line bg-nx-hover px-3 py-2 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-accent">
              {t("crud.wizard.stepByStep", { defaultValue: "Step-by-Step Wizard" })}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              {t("crud.wizard.createInstruction", {
                entity,
                defaultValue: `Complete all required sections below to create ${entity}`,
              })}
            </span>
          </div>
        )}
        <CrudWriteForm
          discovery={customFieldsForCreate}
          enabled={Boolean(writableEntityTypeKey)}
          open={viewModel.isCreateModalOpen}
          fields={createFieldsWithCustom}
          initialValues={() => config?.createInitialValues || {}}
          onSubmit={(data) =>
            submitCrudCreate(viewModel, {
              data,
              isRestricted: isFieldRestricted,
              discovery: customFieldsForCreate,
              typedCustomFieldRestrictions: config?.typedCustomFieldRestrictions,
              entityTypeKey: writableEntityTypeKey,
            })
          }
          onCancel={() => viewModel.setIsCreateModalOpen(false)}
        />
        {writableEntityTypeKey && (
          <CustomFieldsExtensionTrigger
            entityTypeKey={writableEntityTypeKey}
            entityDisplayName={title}
            // InlineAddTrigger's onCreated is `() => void`, so handing it
            // `refetch` directly floated the returned promise. refetch never
            // rejects (useCustomFieldsFormFields captures failures into its own
            // `error` state), and the explicit `void` keeps that intentional.
            onCreated={() => {
              void customFieldsForCreate.refetch();
            }}
          />
        )}
      </GenericModal>
      {/* Unified Modal for Edit */}
      <GenericModal
        open={viewModel.isEditModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            viewModel.closeEditModal();
          }
        }}
        title={t("crud.modal.editTitle", { entity })}
        description={t("crud.modal.editDescription", { entity })}
        surface={config?.formSurface}
        formKey={editFormKey}
      >
        {config?.formSurface === "Wizard" && (
          <div className="mb-4 flex items-center gap-2 rounded-nx-md border border-nx-line bg-nx-hover px-3 py-2 text-xs text-nx-ink-2">
            <span className="font-semibold text-nx-accent">
              {t("crud.wizard.stepByStep", { defaultValue: "Step-by-Step Wizard" })}
            </span>
            <span aria-hidden="true">•</span>
            <span>
              {t("crud.wizard.editInstruction", {
                entity,
                defaultValue: `Review and update ${entity} sections below`,
              })}
            </span>
          </div>
        )}
        <CrudWriteForm
          discovery={customFieldsForEdit}
          enabled={Boolean(
            writableEntityTypeKey && viewModel.isEditModalOpen && viewModel.editingItem?.id,
          )}
          open={viewModel.isEditModalOpen}
          fields={editFieldsWithCustom}
          initialValues={() => initialValues(viewModel.editingItem)}
          onSubmit={async (data) => {
            if (!viewModel.editingItem) return;
            await submitCrudUpdate(viewModel, {
              recordId: viewModel.editingItem.id,
              data,
              isRestricted: isFieldRestricted,
              discovery: customFieldsForEdit,
              typedCustomFieldRestrictions: config?.typedCustomFieldRestrictions,
              entityTypeKey: writableEntityTypeKey,
            });
          }}
          onCancel={() => viewModel.closeEditModal()}
        />
        {writableEntityTypeKey && (
          <CustomFieldsExtensionTrigger
            entityTypeKey={writableEntityTypeKey}
            entityDisplayName={title}
            // Same fire-and-forget contract as the create modal's trigger.
            onCreated={() => {
              void customFieldsForEdit.refetch();
            }}
          />
        )}
      </GenericModal>
      {/* View Modal */}
      <Dialog
        open={viewModel.viewModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            viewModel.closeViewModal();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("crud.modal.viewTitle", { entity: title })}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("crud.modal.viewDescription", {
                entity: title,
                defaultValue: `View ${title} details`,
              })}
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const hasViewCustomFieldsGate = Boolean(
              config?.entityTypeKey && viewModel.viewModalOpen && viewModel.viewItem?.id,
            );
            const hasViewDiscoveryPending = Boolean(
              hasViewCustomFieldsGate &&
              !customFieldsForView.hasSettled &&
              !customFieldsForView.error,
            );
            const viewDiscoveryError = hasViewCustomFieldsGate ? customFieldsForView.error : null;

            return (
              <div className="space-y-4">
                {hasViewDiscoveryPending && (
                  <LoadingRegion loading={true} label={t("common.loading")}>
                    <FormSkeleton fields={2} showActions={false} />
                  </LoadingRegion>
                )}
                {viewDiscoveryError && !customFieldsForView.hasSettled && (
                  <ErrorMessage
                    message={viewDiscoveryError.message}
                    size="sm"
                    onRetry={() => void customFieldsForView.refetch()}
                  />
                )}
                <GenericForm
                  fields={viewFieldsWithCustom || createFieldsWithCustom || []}
                  initialValues={initialValues(viewModel.viewItem)}
                  onSubmit={async () => {}} // No-op for read-only
                  onCancel={viewModel.closeViewModal}
                  readOnly={true}
                />
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </>
  );
}
