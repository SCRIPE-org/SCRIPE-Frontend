"use client";

import { resolveIntlLocale } from "@core/common/utils";
import type { ReactNode } from "react";
import { FileKey, ListChecks, Pencil, SlidersHorizontal } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { apiKeyGuide } from "../apiKeyGuide";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { EntityIconTile } from "@core/ui/entity-icon-tile";
import {
  isApiKeyEnvironment,
  isApiKeyIconColor,
  isApiKeyIconKey,
  isApiKeyUseCase,
  splitAllowedOriginsInput,
} from "../../domain/entities/ApiKeyMetadata";
import type { ApiKeyOwnerOption } from "../../domain/entities/ApiKeyInsights";
import {
  resolveApiKeyEnvironmentBadgeVariant,
  resolveApiKeyIcon,
  resolveApiKeyIconTone,
} from "../apiKeyVisualMeta";
import type { useApiKeyCreationGuide } from "../viewmodels/useApiKeyCreationGuide";
import { ApiKeyScopeReview } from "./ApiKeyScopePicker";

type Guide = ReturnType<typeof useApiKeyCreationGuide>;
const sectionIcons = { basics: FileKey, permissions: ListChecks, security: SlidersHorizontal };

function ReviewGroup({
  section,
  onEdit,
  children,
  count,
}: {
  count?: string;
  section: keyof typeof sectionIcons;
  onEdit?: Guide["back"];
  children: ReactNode;
}) {
  const { t } = useI18n();
  const Icon = sectionIcons[section];
  const title = apiKeyGuide(t)(section);
  return (
    <section
      aria-label={title}
      className={
        section === "permissions"
          ? "min-w-0 space-y-1 border-t border-nx-line pt-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-s lg:border-t-0 lg:ps-5 lg:pt-0"
          : section === "security"
            ? "min-w-0 space-y-2 border-t border-nx-line pt-2"
            : "min-w-0 space-y-1"
      }
    >
      <header className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-nx-ink">
          <Icon className="size-4 text-nx-ink-3" strokeWidth={1.75} aria-hidden="true" />
          {title}
          {count !== undefined && (
            <span className="text-xs font-medium tabular-nums text-nx-ink-3">({count})</span>
          )}
        </h3>
        {onEdit && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={() => onEdit(section)}
            aria-label={t("apikeys.guide.editSection", { section: title })}
          >
            <Pencil aria-hidden="true" className="size-3.5" />
            {t("common.edit")}
          </Button>
        )}
      </header>
      {children}
    </section>
  );
}

export function ApiKeySetupReview({
  guide,
  duration,
  ownerOptions = [],
}: {
  guide: Guide;
  duration?: string;
  ownerOptions?: readonly ApiKeyOwnerOption[];
}) {
  const { t, language } = useI18n();
  const { values, addresses, selected, options, locked, busy } = guide;
  const edit = locked || busy ? undefined : guide.back;
  const numbers = new Intl.NumberFormat(resolveIntlLocale(language));
  const limits = guide.visible.filter((f) =>
    ["expiryDays", "rateLimitPerMinute", "monthlyQuota"].includes(f.name),
  );
  const description = String(values.description ?? "").trim();
  const environment = isApiKeyEnvironment(values.environment) ? values.environment : "Production";
  const useCase = isApiKeyUseCase(values.useCase) ? values.useCase : "system_integration";
  const iconKey = isApiKeyIconKey(values.iconKey) ? values.iconKey : undefined;
  const iconColor = isApiKeyIconColor(values.iconColor) ? values.iconColor : undefined;
  const UseCaseIcon = resolveApiKeyIcon(iconKey, useCase);
  const useCaseTone = resolveApiKeyIconTone(iconColor, useCase);
  const ownerId = typeof values.ownerUserId === "string" ? values.ownerUserId.trim() : "";
  const ownerMatch = ownerId ? ownerOptions.find((item) => item.userId === ownerId) : undefined;
  const origins =
    typeof values.allowedOrigins === "string"
      ? splitAllowedOriginsInput(values.allowedOrigins)
      : [];
  const label = apiKeyGuide(t);
  return (
    <div className="grid min-w-0 gap-y-3 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-5">
      <ReviewGroup section="basics" onEdit={edit}>
        <div className="flex items-start gap-3">
          <EntityIconTile icon={UseCaseIcon} tone={useCaseTone} size="md" />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold text-nx-ink [overflow-wrap:anywhere]">
                <bdi>{String(values.name ?? "").trim()}</bdi>
              </p>
              <Badge variant={resolveApiKeyEnvironmentBadgeVariant(environment)}>
                {t(`apikeys.flagship.environments.${environment}`)}
              </Badge>
            </div>
            <p className="text-xs text-nx-ink-2">
              {t(`apikeys.flagship.useCases.${useCase}`)}
              {ownerMatch && (
                <>
                  {" · "}
                  {t("apikeys.flagship.owner.label")}:{" "}
                  <span className="font-medium text-nx-ink">{ownerMatch.displayName}</span>
                </>
              )}
            </p>
          </div>
        </div>
        {description && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-nx-ink-2 [overflow-wrap:anywhere]">
            <bdi>{description}</bdi>
          </p>
        )}
      </ReviewGroup>
      <ReviewGroup section="permissions" onEdit={edit} count={numbers.format(selected.length)}>
        <ApiKeyScopeReview options={options} selected={selected} permissions={guide.permissions} />
      </ReviewGroup>
      {(limits.length > 0 || "ipWhitelist" in values || "allowedOrigins" in values) && (
        <ReviewGroup section="security" onEdit={edit}>
          <dl className="grid min-w-0 grid-cols-2 items-end gap-3 text-sm sm:grid-cols-3">
            {limits.map((f) => {
              const raw = String(values[f.name] ?? "").trim();
              const content =
                f.name === "expiryDays"
                  ? duration
                  : raw
                    ? numbers.format(Number(raw))
                    : label(f.name === "monthlyQuota" ? "noMonthlyLimit" : "defaults");
              return (
                <div key={f.name} className="min-w-0 space-y-1 max-sm:first:col-span-full">
                  <dt className="text-xs text-nx-ink-2">{f.label}</dt>
                  <dd className="font-semibold tabular-nums text-nx-ink [overflow-wrap:anywhere]">
                    <bdi>{content}</bdi>
                  </dd>
                </div>
              );
            })}
            {"ipWhitelist" in values && (
              <div className="col-span-full min-w-0 space-y-1">
                <dt className="text-xs text-nx-ink-2">{label("addresses")}</dt>
                <dd>
                  {addresses ? (
                    <ul className="flex flex-wrap gap-2">
                      {addresses.split(",").map((address) => (
                        <li
                          key={address}
                          className="min-w-0 rounded-nx-md border border-nx-line bg-nx-ground px-2 py-1 font-mono text-xs text-nx-ink [overflow-wrap:anywhere]"
                          dir="ltr"
                        >
                          {address}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    label("noIpLimit")
                  )}
                </dd>
              </div>
            )}
            {"allowedOrigins" in values && origins.length > 0 && (
              <div className="col-span-full min-w-0 space-y-1">
                <dt className="text-xs text-nx-ink-2">{t("apikeys.flagship.origins.title")}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {origins.map((origin) => (
                      <li
                        key={origin}
                        className="min-w-0 rounded-nx-md border border-nx-line bg-nx-ground px-2 py-1 font-mono text-xs text-nx-ink [overflow-wrap:anywhere]"
                        dir="ltr"
                      >
                        {origin}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        </ReviewGroup>
      )}
    </div>
  );
}
