"use client";

import { resolveIntlLocale } from "@core/common/utils";
import { ApiKeyAddressList, ApiKeyNetworkNotice } from "./ApiKeyAddressList";
import { normalizeApiKeyAddresses, validateApiKeyAddresses } from "../viewmodels/apiKeyAddresses";
import { Bell, CalendarDays, Gauge, Layers, Network, Pencil, ShieldCheck, Zap } from "lucide-react";
import { useIsApiKeyFieldRestricted } from "../viewmodels/useApiKeyRestrictedFields";
import { useApiKeyEditorFocus } from "../viewmodels/useApiKeyEditorFocus";
import { useI18n } from "@core/providers/i18n-provider";
import { apiKeyGuide } from "../apiKeyGuide";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import type { ApiKeyDetail, UpdateApiKeyDetailRequest } from "../../domain/entities/ApiKeyDetail";

interface ApiKeySettingsPanelProps {
  draftState: [SettingsDraft | null, (next: SettingsDraft | null) => void];
  detail: ApiKeyDetail;
  isUpdating: boolean;
  isSaving?: boolean;
  recovery?: string;
  onUpdate: (request: UpdateApiKeyDetailRequest) => Promise<boolean> | void;
  canUpdate: boolean;
}

const limits = [
  {
    field: "rateLimitPerMinute",
    id: "rate-limit",
    label: "apikeys.settings.rateLimit",
    icon: Gauge,
    min: 0,
    max: 2147483647,
    placeholder: "apikeys.settings.rateLimitPlaceholder",
  },
  {
    field: "monthlyQuota",
    id: "monthly-quota",
    label: "apikeys.settings.quota",
    icon: Layers,
    min: 0,
    max: 2147483647,
    placeholder: "apikeys.settings.quotaPlaceholder",
  },
  {
    field: "quotaResetDay",
    id: "reset-day",
    label: "apikeys.settings.resetDay",
    icon: CalendarDays,
    min: 1,
    max: 28,
    placeholder: null,
  },
  {
    field: "alertThresholdPercent",
    id: "alert-threshold",
    label: "apikeys.settings.alert",
    icon: Bell,
    min: 0,
    max: 100,
    placeholder: null,
  },
] as const;
type Draft = Partial<
  Record<"name" | "description" | "ipWhitelist" | (typeof limits)[number]["field"], string>
>;

export type SettingsDraft = { values: Draft; original: Draft; addressBoundary?: number | null };

export function ApiKeySettingsPanel({
  draftState: [edits, setDraft],
  detail,
  isUpdating,
  isSaving = false,
  recovery,
  onUpdate,
  canUpdate,
}: ApiKeySettingsPanelProps) {
  const { t, language } = useI18n();
  const restricted = useIsApiKeyFieldRestricted();
  const draft = edits?.values;
  const visibleLimits = limits.filter(({ field }) => !restricted(field));
  const canEditField = (field: keyof Draft) =>
    !restricted(field) && detail[field] !== undefined && (field !== "name" || !!detail.name.trim());
  const editableLimits = visibleLimits.filter(({ field }) => canEditField(field));
  const editable =
    canUpdate &&
    detail.status === "active" &&
    (editableLimits.length > 0 ||
      canEditField("name") ||
      canEditField("description") ||
      canEditField("ipWhitelist"));
  const focus = useApiKeyEditorFocus(editable && !!draft, () => setDraft(null));
  const number = new Intl.NumberFormat(resolveIntlLocale(language));
  const rows = [
    ...visibleLimits.flatMap(({ field, label, icon }) => {
      const row = { field, label, icon, value: detail[field] };
      if (
        field !== "rateLimitPerMinute" ||
        restricted("burstAllowancePercent") ||
        detail.burstAllowancePercent == null
      )
        return [row];
      // The allowance qualifies the minute limit. It is not an editable limit on this form.
      return [
        row,
        {
          field: "burstAllowancePercent",
          label: "apikeys.settings.burst",
          icon: Zap,
          value: new Intl.NumberFormat(resolveIntlLocale(language), { style: "percent" }).format(
            detail.burstAllowancePercent / 100,
          ),
        },
      ];
    }),
    {
      field: "ipWhitelist",
      label: "apikeys.settings.allowedIPs",
      icon: Network,
      value: detail.ipWhitelist,
    },
  ].filter(({ field }) => !restricted(field));

  if (!rows.length && !editable) return null;
  const guidance = recovery && (
    <Alert variant="warning" className="basis-full">
      <AlertDescription id="key-settings-recovery">{recovery}</AlertDescription>
    </Alert>
  );
  if (!editable || !draft) {
    return (
      <Card className="min-w-0 gap-0">
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0 border-b border-nx-line px-4 py-3 sm:px-5">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
            <ShieldCheck
              aria-hidden="true"
              className="size-4 shrink-0 text-nx-ink-3"
              strokeWidth={1.75}
            />
            {t(rows.length ? "apikeys.settings.title" : "apikeys.detailTitle")}
          </CardTitle>
          {editable && (
            <Button
              type="button"
              ref={focus.triggerRef}
              id="edit-key-settings"
              className="gap-2"
              variant="outline"
              size="sm"
              disabled={isUpdating}
              onClick={() => {
                focus.requestFocus();
                setDraft({ values: {}, original: {} });
              }}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              {t("apikeys.settings.edit")}
            </Button>
          )}
        </CardHeader>
        <CardContent className="px-4 py-3 sm:px-5">
          <dl className="divide-y divide-nx-line text-sm">
            {rows.map(({ field, label, icon: Icon, value }) => (
              <div
                key={field}
                className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2.5 first:pt-0.5 last:pb-0.5"
              >
                <dt className="flex items-center gap-2 text-xs text-nx-ink-2">
                  <Icon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-nx-ink-3"
                    strokeWidth={1.75}
                  />
                  {t(field === "quotaResetDay" ? "apikeys.settings.resetLabel" : label)}
                </dt>
                <dd className="min-w-0 font-medium tabular-nums text-nx-ink [overflow-wrap:anywhere]">
                  {field === "ipWhitelist" && typeof value === "string" && value.trim() ? (
                    <>
                      <ul className="space-y-1 font-mono text-xs">
                        {value.split(",").map((address, index) => (
                          <li key={index} dir="ltr">
                            {address.trim()}
                          </li>
                        ))}
                      </ul>
                      <ApiKeyNetworkNotice value={value} />
                    </>
                  ) : (
                    <bdi>
                      {value === undefined
                        ? t("apikeys.status.unknown")
                        : value === "" || value === null
                          ? t("apikeys.settings.notSet")
                          : typeof value === "number"
                            ? number.format(value)
                            : value}
                    </bdi>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {guidance}
        </CardContent>
      </Card>
    );
  }

  // Only compare touched fields. A refresh may safely replace all other values.
  function edit(field: keyof Draft, value: string, addressBoundary = edits?.addressBoundary) {
    if (!edits) return;
    const original = edits.original[field] ?? String(detail[field] ?? "");
    setDraft({
      addressBoundary,
      values: { ...edits.values, [field]: value },
      original: { ...edits.original, [field]: original },
    });
  }
  const fields = [
    { field: "name", label: "apikeys.settings.name" },
    { field: "description", label: "apikeys.settings.desc" },
    ...editableLimits,
    { field: "ipWhitelist", label: "apikeys.settings.allowedIPs" },
  ] as const;
  const conflicts = fields.filter(({ field }) => {
    if (!canEditField(field) || draft[field] === undefined) return false;
    const current = String(detail[field] ?? "");
    return current !== edits.original[field] && current !== draft[field];
  });
  function acceptCurrentValues() {
    if (!edits || isUpdating) return;
    const values = { ...edits.values };
    const original = { ...edits.original };
    for (const { field } of conflicts) {
      delete values[field];
      delete original[field];
    }
    setDraft({
      values,
      original,
      addressBoundary: values.ipWhitelist === undefined ? null : edits.addressBoundary,
    });
  }

  // Untouched values follow fresh query data. Only explicit edits can enter the PUT.
  const patch: UpdateApiKeyDetailRequest = {};
  const errors: Draft = {};
  for (const field of ["name", "description", "ipWhitelist"] as const) {
    const value = draft[field];
    if (canEditField(field) && value !== undefined && value !== (detail[field] ?? ""))
      patch[field] = value;
  }
  if (patch.name !== undefined && !patch.name.trim())
    errors.name = t("apikeys.settings.nameRequired");
  if (patch.ipWhitelist != null) {
    const issue = validateApiKeyAddresses(patch.ipWhitelist);
    const normalized = normalizeApiKeyAddresses(patch.ipWhitelist);
    if (issue) errors.ipWhitelist = apiKeyGuide(t)(issue);
    else if (normalized === (detail.ipWhitelist ?? "")) delete patch.ipWhitelist;
    else if (!normalized) errors.ipWhitelist = t("apikeys.settings.whitelistRequired");
    else patch.ipWhitelist = normalized;
  }
  for (const { field, min, max } of editableLimits) {
    const input = draft[field];
    if (input == null || input === String(detail[field] ?? "")) continue;
    const value = Number(input);
    if (!input.trim()) errors[field] = t("apikeys.settings.limitsRequired");
    else if (!Number.isInteger(value) || value < min || value > max)
      errors[field] = t("apikeys.settings.integerRange", {
        min: number.format(min),
        max: number.format(max),
      });
    else if (value !== detail[field]) patch[field] = value;
  }

  const valid =
    conflicts.length === 0 && Object.keys(patch).length > 0 && !Object.keys(errors).length;
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || isUpdating || detail.status !== "active" || !canUpdate) return;
    const form = event.currentTarget;
    if (await onUpdate(patch)) focus.close(form);
  }

  return (
    <form ref={focus.formRef} onSubmit={submit} className="min-w-0">
      <Card className="flex h-full flex-col gap-0">
        <CardHeader className="border-b border-nx-line px-4 py-3 sm:px-5">
          <CardTitle className="text-sm font-semibold text-nx-ink">
            {t("apikeys.settings.edit")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 space-y-4 px-4 py-4 sm:px-5">
          {canEditField("name") && (
            <div className="space-y-1.5">
              <Label htmlFor="key-name">{t("apikeys.settings.name")}</Label>
              <Input
                id="key-name"
                maxLength={100}
                value={draft.name ?? detail.name}
                onChange={(e) => edit("name", e.target.value)}
                required
                disabled={isUpdating}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? "key-name-error" : undefined}
              />
              {errors.name && (
                <p className="text-xs text-destructive" role="alert" id="key-name-error">
                  {errors.name}
                </p>
              )}
            </div>
          )}
          {canEditField("description") && (
            <div className="space-y-1.5">
              <Label htmlFor="key-desc">{t("apikeys.settings.desc")}</Label>
              <Textarea
                id="key-desc"
                value={draft.description ?? detail.description}
                maxLength={500}
                rows={2}
                placeholder={t("apikeys.settings.descPlaceholder")}
                onChange={(e) => edit("description", e.target.value)}
                disabled={isUpdating}
              />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {editableLimits.map(({ field, id, label, min, max, placeholder }) => (
              <div key={field} className="min-w-0 space-y-1.5">
                <Label htmlFor={id}>{t(label)}</Label>
                <Input
                  id={id}
                  type="number"
                  step={1}
                  min={min}
                  max={max}
                  value={draft[field] ?? detail[field] ?? ""}
                  placeholder={placeholder ? t(placeholder) : undefined}
                  onChange={(e) => edit(field, e.target.value)}
                  disabled={isUpdating}
                  aria-invalid={!!errors[field]}
                  aria-describedby={errors[field] ? id + "-error" : undefined}
                />
                {errors[field] && (
                  <p className="text-xs text-destructive" role="alert" id={id + "-error"}>
                    {errors[field]}
                  </p>
                )}
              </div>
            ))}
          </div>
          {canEditField("ipWhitelist") && (
            <ApiKeyAddressList
              id="ip-whitelist"
              hint={t("apikeys.guide.addressEditHint")}
              value={draft.ipWhitelist ?? detail.ipWhitelist ?? ""}
              editingFrom={edits.addressBoundary ?? null}
              onChange={(value, boundary) => edit("ipWhitelist", value, boundary)}
              disabled={isUpdating}
              error={errors.ipWhitelist}
            />
          )}
        </CardContent>
        <CardFooter className="flex-wrap justify-end gap-2 border-t border-nx-line px-4 py-3">
          {conflicts.length > 0 && (
            <Alert variant="warning" className="basis-full">
              <AlertDescription id="key-settings-conflict">
                <p>{t("apikeys.settings.changed")}</p>
                <ul className="mt-1 list-inside list-disc font-medium">
                  {conflicts.map(({ field, label }) => (
                    <li key={field}>{t(label)}</li>
                  ))}
                </ul>
              </AlertDescription>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-2"
                disabled={isUpdating}
                onClick={acceptCurrentValues}
                aria-describedby="key-settings-conflict"
              >
                {t("apikeys.settings.useLatest")}
              </Button>
            </Alert>
          )}
          {guidance}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isUpdating}
            onClick={focus.cancel}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            size="sm"
            aria-describedby={recovery ? "key-settings-recovery" : undefined}
            disabled={isUpdating || !valid}
          >
            {isSaving ? t("common.saving") : t("common.saveChanges")}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
