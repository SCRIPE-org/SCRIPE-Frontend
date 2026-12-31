"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Sliders } from "lucide-react";
import { CustomFieldsSection } from "@core/components/custom-fields";
import {
  WEBHOOK_ENTITY_TYPE_KEY,
  type WebhookFormViewModel,
} from "../viewmodels/useWebhookFormViewModel";

interface WebhookFormCustomFieldsSectionProps {
  vm: WebhookFormViewModel;
  hideWhenEmpty?: boolean;
}

/**
 * Presentation UI component rendering the webhook form custom fields section.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function WebhookFormCustomFieldsSection({
  vm,
  hideWhenEmpty = false,
}: WebhookFormCustomFieldsSectionProps) {
  const { t } = useI18n();

  if (hideWhenEmpty && !vm.customFieldsLoading && vm.customFieldConfigs.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
          <Sliders className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-nx-ink">
            {t("webhooks.form.customFieldsSection")}
          </h3>
          <p className="text-xs text-nx-ink-2">{t("webhooks.form.customFieldsSectionDesc")}</p>
        </div>
      </div>

      <CustomFieldsSection
        configs={vm.customFieldConfigs}
        values={vm.customFieldValues}
        onChange={vm.updateCustomFieldValue}
        isLoading={vm.customFieldsLoading}
        emptyMessage={t("webhooks.noCustomFields")}
        entityTypeKey={WEBHOOK_ENTITY_TYPE_KEY}
        entityDisplayName={t("webhooks.title")}
        onFieldCreated={() => void vm.refetchCustomFields()}
      />
    </section>
  );
}
