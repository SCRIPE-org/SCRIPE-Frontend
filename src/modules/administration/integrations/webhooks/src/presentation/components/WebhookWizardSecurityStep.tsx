"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bell,
  FlaskConical,
  LockKeyhole,
  Plus,
  Server,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Switch } from "@core/ui/switch";
import {
  MAX_WEBHOOK_TAGS,
  WEBHOOK_ENVIRONMENTS,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
  type WebhookEnvironment,
} from "../../domain/entities/WebhookMetadata";
import type { WebhookOwnerOption } from "../../domain/entities/WebhookDashboard";
import type { WebhookFormViewModel } from "../viewmodels/useWebhookFormViewModel";
import { getOwnerInitials } from "../webhookVisualMeta";

interface WebhookWizardSecurityStepProps {
  vm: WebhookFormViewModel;
  ownerOptions: WebhookOwnerOption[];
  isLoadingOwners: boolean;
}

const UNASSIGNED_OWNER = "__unassigned__";

const ENV_ICON: Record<WebhookEnvironment, typeof Server> = {
  Production: Server,
  Staging: ShieldCheck,
  Development: FlaskConical,
};

/**
 * Step 4 of the 5-step webhook wizard: Environment (immutable warning), Owner steward,
 * ASCII allowlisted Tags chips, Alerting threshold toggle, and HMAC-SHA256 signing summary.
 */
export function WebhookWizardSecurityStep({
  vm,
  ownerOptions,
  isLoadingOwners,
}: WebhookWizardSecurityStepProps) {
  const { t, direction } = useI18n();
  const [alertRateDraft, setAlertRateDraft] = useState(() => String(vm.alertFailureRatePercent));
  const [alertWindowDraft, setAlertWindowDraft] = useState(() => String(vm.alertWindowMinutes));

  function parseNumericDraft(raw: string, setter: (next: number) => void) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setter(Number.NaN);
      return;
    }
    const parsed = Number(trimmed);
    setter(Number.isInteger(parsed) ? parsed : Number.NaN);
  }

  return (
    <div className="space-y-5">
      <p className="text-xs leading-relaxed text-nx-ink-2">
        {t("webhooks.flagship.wizard.metadataAndAlertingHint")}
      </p>

      {/* Environment & Owner */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="wizard-sec-env" className="text-sm font-medium text-nx-ink">
            {t("webhooks.flagship.wizard.envLabel")} <span className="text-destructive">*</span>
          </Label>
          <Select
            value={vm.environment}
            onValueChange={(val) => vm.setEnvironment(val as WebhookEnvironment)}
          >
            <SelectTrigger id="wizard-sec-env" className="bg-nx-surface text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEBHOOK_ENVIRONMENTS.map((env) => {
                const EnvIcon = ENV_ICON[env];
                return (
                  <SelectItem key={env} value={env}>
                    <span className="inline-flex items-center gap-2">
                      <EnvIcon className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                      <span>{t(`webhooks.flagship.environments.${env}`)}</span>
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
          <p className="text-xs text-nx-ink-3">
            {t("webhooks.flagship.environments.immutableNote")}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="wizard-sec-owner" className="text-sm font-medium text-nx-ink">
            {t("webhooks.flagship.owner.label")}
          </Label>
          <Select
            value={vm.ownerUserId ?? UNASSIGNED_OWNER}
            onValueChange={(val) => vm.setOwnerUserId(val === UNASSIGNED_OWNER ? null : val)}
          >
            <SelectTrigger id="wizard-sec-owner" className="bg-nx-surface text-sm">
              <SelectValue placeholder={t("webhooks.flagship.owner.placeholder")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={UNASSIGNED_OWNER}>
                {t("webhooks.flagship.owner.unassigned")}
              </SelectItem>
              {ownerOptions.map((opt) => (
                <SelectItem key={opt.userId} value={opt.userId}>
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-grid size-5 shrink-0 place-items-center rounded-full bg-[color:color-mix(in_srgb,var(--nx-raised)_90%,var(--nx-line))] text-xs font-medium text-nx-ink-2"
                    >
                      {getOwnerInitials(opt.displayName, opt.initials)}
                    </span>
                    <span>{opt.displayName}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-nx-ink-3">
            {ownerOptions.length === 0 && !isLoadingOwners
              ? t("webhooks.flagship.wizard.noOwnerOption")
              : t("webhooks.flagship.owner.stewardHint")}
          </p>
        </div>
      </div>

      {/* Tags */}
      <section className="space-y-2.5 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
        <div className="flex items-center gap-2">
          <Tag className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
          <Label htmlFor="wizard-tag-input" className="text-sm font-semibold text-nx-ink">
            {t("webhooks.flagship.tags.label")}
          </Label>
          <Badge variant="outline" className="ms-auto font-mono text-xs tabular-nums">
            <bdi dir="ltr">
              {vm.tags.length} / {MAX_WEBHOOK_TAGS}
            </bdi>
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id="wizard-tag-input"
            dir={vm.tagDraft ? "ltr" : direction}
            value={vm.tagDraft}
            onChange={(e) => vm.setTagDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                vm.addTag();
              }
            }}
            placeholder={t("webhooks.flagship.tags.placeholder")}
            className="h-9 min-w-0 flex-1 basis-48 font-mono text-xs"
            disabled={vm.tags.length >= MAX_WEBHOOK_TAGS}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1.5"
            disabled={vm.tags.length >= MAX_WEBHOOK_TAGS || !vm.tagDraft.trim()}
            onClick={() => vm.addTag()}
          >
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{t("webhooks.flagship.tags.addAction")}</span>
          </Button>
        </div>
        {vm.tagError && (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            {vm.tagError}
          </p>
        )}
        <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.tags.hint")}</p>
        {vm.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {vm.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1 py-0.5 pe-1 font-mono text-xs">
                <bdi dir="ltr">{tag}</bdi>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t("webhooks.flagship.tags.removeAria", { tag })}
                  className="size-4 rounded-full p-0 text-nx-ink-3 hover:text-nx-ink"
                  onClick={() => vm.removeTag(tag)}
                >
                  <X className="size-3" aria-hidden="true" />
                </Button>
              </Badge>
            ))}
          </div>
        )}
      </section>

      {/* Alerting */}
      <section className="space-y-3 rounded-xl border border-[color:color-mix(in_srgb,var(--nx-line)_70%,transparent)] bg-nx-surface p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-nx-line bg-nx-raised text-nx-ink-2">
              <Bell className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <Label htmlFor="wizard-alert-switch" className="text-sm font-semibold text-nx-ink">
                {t("webhooks.flagship.alerting.enableLabel")}
              </Label>
              <p className="text-xs text-nx-ink-3">{t("webhooks.flagship.alerting.enableHint")}</p>
            </div>
          </div>
          <Switch
            id="wizard-alert-switch"
            checked={vm.alertingEnabled}
            onCheckedChange={vm.setAlertingEnabled}
          />
        </div>
        {vm.alertingEnabled && (
          <div className="grid grid-cols-1 gap-3 border-t border-nx-line pt-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wizard-alert-rate" className="text-xs font-medium text-nx-ink">
                {t("webhooks.flagship.alerting.failureRateLabel")}
              </Label>
              <Input
                id="wizard-alert-rate"
                type="number"
                min={1}
                max={100}
                value={alertRateDraft}
                onChange={(e) => {
                  setAlertRateDraft(e.target.value);
                  parseNumericDraft(e.target.value, vm.setAlertFailureRatePercent);
                }}
                aria-invalid={Boolean(vm.alertRateError)}
                className="h-9 text-sm tabular-nums"
              />
              {vm.alertRateError && (
                <p role="alert" className="text-xs text-destructive">
                  {vm.alertRateError}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wizard-alert-window" className="text-xs font-medium text-nx-ink">
                {t("webhooks.flagship.alerting.windowMinutesLabel")}
              </Label>
              <Input
                id="wizard-alert-window"
                type="number"
                min={5}
                max={1440}
                value={alertWindowDraft}
                onChange={(e) => {
                  setAlertWindowDraft(e.target.value);
                  parseNumericDraft(e.target.value, vm.setAlertWindowMinutes);
                }}
                aria-invalid={Boolean(vm.alertWindowError)}
                className="h-9 text-sm tabular-nums"
              />
              {vm.alertWindowError && (
                <p role="alert" className="text-xs text-destructive">
                  {vm.alertWindowError}
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* HMAC-SHA256 Signing Summary (zero plaintext secret on create form) */}
      <section className="flex items-start gap-2.5 rounded-xl border border-nx-line bg-[color:color-mix(in_srgb,var(--nx-raised)_55%,var(--nx-surface))] p-4">
        <LockKeyhole
          className="mt-0.5 size-4 shrink-0 text-nx-ink-3"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1.5 text-xs leading-relaxed text-nx-ink-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-nx-ink">
              {t("webhooks.flagship.wizard.signatureSummaryTitle")}
            </span>
            <Badge variant="outline" className="font-mono text-xs">
              <bdi dir="ltr">{WEBHOOK_SIGNATURE_HEADER}</bdi>
            </Badge>
            <Badge variant="outline" className="font-mono text-xs">
              <bdi dir="ltr">{WEBHOOK_TIMESTAMP_HEADER}</bdi>
            </Badge>
          </div>
          <p>{t("webhooks.flagship.wizard.signatureSummaryBody")}</p>
        </div>
      </section>
    </div>
  );
}
