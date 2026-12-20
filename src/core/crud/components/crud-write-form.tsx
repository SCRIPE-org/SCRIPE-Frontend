import { Button } from "@core/ui/button";
import { LoadingRegion } from "@core/ui/loading-region";
import { FormSkeleton } from "@core/ui/skeleton-composites";
import { ErrorMessage } from "@core/ui/error-message";
import { GenericForm, type FieldConfig } from "@core/ui/forms/generic-form";
import { getCustomFieldsExtension } from "../customFieldsExtension";
import { useCrudI18n } from "../hooks/useCrudI18n";
import type { FieldDiscovery } from "../submitCrudForm";

interface WriteFormProps {
  discovery: FieldDiscovery;
  enabled: boolean;
  open: boolean;
  fields: FieldConfig[];
  initialValues: () => Record<string, unknown>;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
}

export function CrudWriteForm({
  discovery,
  enabled,
  open,
  fields,
  initialValues,
  onSubmit,
  onCancel,
}: WriteFormProps) {
  const { t } = useCrudI18n();
  const error = enabled ? discovery.error : null;
  const retry = error && (
    <ErrorMessage message={error.message} size="sm" onRetry={() => void discovery.refetch()} />
  );
  if (enabled && !discovery.hasSettled && (open || error)) {
    return (
      <div className={error ? "space-y-4" : "space-y-4 py-2"}>
        {retry || (
          <LoadingRegion loading={true} label={t("common.loading")}>
            <FormSkeleton fields={4} showActions={false} />
          </LoadingRegion>
        )}
        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    );
  }

  // Keep the form mounted on later refreshes, including failed refreshes.
  const disabled = enabled && (!discovery.isReady || Boolean(error));
  return (
    <>
      {retry && <div className="mb-4">{retry}</div>}
      <GenericForm
        fields={fields}
        initialValues={initialValues()}
        submitDisabled={disabled}
        onSubmit={async (data) => {
          if (!disabled) await onSubmit(data);
        }}
        onCancel={onCancel}
      />
    </>
  );
}

export function CustomFieldsExtensionTrigger(props: {
  entityTypeKey: string;
  entityDisplayName?: string;
  onCreated: () => void;
}) {
  const api = getCustomFieldsExtension();
  if (!api) return null;
  const Trigger = api.InlineAddTrigger;
  return <Trigger {...props} />;
}
