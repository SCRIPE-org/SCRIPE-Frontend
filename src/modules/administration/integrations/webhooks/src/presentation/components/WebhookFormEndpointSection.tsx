/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Globe,
  Server,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";

interface WebhookFormEndpointSectionProps {
  vm: WebhookFormViewModel;
  hideHeader?: boolean;
}

interface ScopeOption {
  value: string;
  icon: LucideIcon;
  labelKey: string;
  descKey: string;
}

const PLATFORM_SCOPES: ScopeOption[] = [
  {
    value: "platform_only",
    icon: Server,
    labelKey: "webhooks.scopePlatformOnly",
    descKey: "webhooks.scopePlatformOnlyDesc",
  },
  {
    value: "all_tenants",
    icon: Globe,
    labelKey: "webhooks.scopeAllTenants",
    descKey: "webhooks.scopeAllTenantsDesc",
  },
];

const TENANT_SCOPES: ScopeOption[] = [
  {
    value: "tenant_only",
    icon: Building2,
    labelKey: "webhooks.scopeTenantOnly",
    descKey: "webhooks.scopeTenantOnlyDesc",
  },
  {
    value: "tenant_with_children",
    icon: Users,
    labelKey: "webhooks.scopeTenantWithChildren",
    descKey: "webhooks.scopeTenantWithChildrenDesc",
  },
];

const scopeTileClass = (selected: boolean) =>
  selected
    ? "border-[color:color-mix(in_srgb,var(--nx-accent-fill)_58%,var(--nx-line))] bg-[color:color-mix(in_srgb,var(--nx-accent-fill)_14%,var(--nx-surface))] dark:border-[color:color-mix(in_srgb,var(--nx-accent-fill)_38%,transparent)] dark:bg-nx-accent-wash"
    : "border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface hover:border-nx-line-hi hover:bg-nx-hover";

/**
 * Presentation UI component rendering the webhook form endpoint section.
 */
export function WebhookFormEndpointSection({
  vm,
  hideHeader = false,
}: WebhookFormEndpointSectionProps) {
  const { t, direction } = useI18n();
  const scopeOptions = vm.isPlatformScope ? PLATFORM_SCOPES : TENANT_SCOPES;

  return (
    <section className="space-y-5">
      {!hideHeader && (
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-nx-md border border-nx-line bg-nx-raised text-nx-ink-2">
            <Globe className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-nx-ink">
              {t("webhooks.form.endpointSection")}
            </h3>
            <p className="text-xs text-nx-ink-2">{t("webhooks.form.endpointSectionDesc")}</p>
          </div>
        </div>
      )}

      {/* Endpoint URL */}
      <div className="space-y-2">
        <Label htmlFor="webhook-url" className="text-sm font-medium text-nx-ink">
          {t("webhooks.url")} <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <Input
            id="webhook-url"
            dir="ltr"
            placeholder={t("webhooks.urlPlaceholder")}
            value={vm.url}
            onChange={(e) => vm.setUrl(e.target.value)}
            aria-invalid={!!vm.urlError}
            aria-describedby={
              vm.urlError ? "webhook-url-hint webhook-url-error" : "webhook-url-hint"
            }
            className={`pr-9 font-mono text-sm ${
              !vm.urlError && vm.url ? "border-success/50" : ""
            }`}
          />
          {vm.url && !vm.urlError && (
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
              <CheckCircle2 className="size-4 text-success" strokeWidth={1.75} aria-hidden="true" />
            </div>
          )}
        </div>
        <p id="webhook-url-hint" className="flex items-start gap-1.5 text-xs text-nx-ink-3">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{t("webhooks.urlSsrfHint")}</span>
        </p>
        {vm.urlError && (
          <p
            id="webhook-url-error"
            role="alert"
            className="flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {vm.urlError}
          </p>
        )}
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="webhook-desc" className="text-sm font-medium text-nx-ink">
          {t("webhooks.description_field")}
        </Label>
        <Textarea
          id="webhook-desc"
          placeholder={t("webhooks.descriptionPlaceholder")}
          value={vm.description}
          onChange={(e) => vm.setDescription(e.target.value)}
          rows={2}
          className="resize-none text-sm"
        />
      </div>

      {/* Scope Selection */}
      <div className="space-y-3">
        <Label className="text-sm font-medium text-nx-ink">{t("webhooks.scope.label")}</Label>
        <RadioGroup
          dir={direction}
          value={vm.scope}
          onValueChange={(val) => vm.setScope(val as any)}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {scopeOptions.map((option) => {
            const selected = vm.scope === option.value;
            const tileId = `scope-${option.value}`;
            return (
              <Label
                key={option.value}
                htmlFor={tileId}
                className={`flex cursor-pointer flex-col items-stretch gap-2 rounded-nx-md border p-3.5 transition-colors duration-nx-micro ${scopeTileClass(selected)}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <option.icon
                      className="size-4 shrink-0 text-nx-ink-3"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-nx-ink">{t(option.labelKey)}</span>
                  </div>
                  <RadioGroupItem value={option.value} id={tileId} />
                </div>
                <p className="ps-6 text-xs leading-relaxed text-nx-ink-2">{t(option.descKey)}</p>
              </Label>
            );
          })}
        </RadioGroup>
      </div>
    </section>
  );
}
