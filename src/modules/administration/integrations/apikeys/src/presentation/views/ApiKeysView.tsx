"use client";

import { Activity, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ApiKeyCreationGuide } from "../components/ApiKeyCreationGuide";
import { useRouter } from "@core/routing/navigation";
import { CellIdentity, CellStatusDot, GenericCrudView, UsageMeterCell } from "@core/crud";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useI18n } from "@core/providers/i18n-provider";
import { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";
import { useApiKeyDashboardSummary } from "../viewmodels/useApiKeyDashboardSummary";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useIsFieldRestricted, useRestrictedFields } from "@core/hooks/use-restricted-fields";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { ApiKeyRowActions } from "../components/ApiKeyRowActions";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { ApiKeyPageSummary } from "../components/ApiKeyPageSummary";
import { ApiKeyIntelligenceDeck } from "../components/ApiKeyIntelligenceDeck";
import { ApiKeyScopesCell } from "../components/ApiKeyScopesCell";
import { ApiKeySetupGuideLink } from "../components/ApiKeySetupGuideLink";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "../components/ApiKeyTimestamp";
import { parseUtcDate } from "@core/common/utils";
import { ApiKeyCreationHost } from "../components/GeneratedKeyDialog";
import {
  API_KEY_ENVIRONMENTS,
  formatApiKeyDisplayPrefix,
  resolveApiKeyOwnerInitials,
  type ApiKeyEnvironment,
} from "../../domain/entities/ApiKeyMetadata";
import type { ApiKey } from "../../domain/entities/ApiKey";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ApiKeyScopeFilter } from "../components/ApiKeyScopeFilter";
import { Check, Copy, KeyRound, Plus, RefreshCw, X } from "lucide-react";
import {
  formatCompactCount,
  resolveApiKeyEnvironmentBadgeVariant,
  resolveApiKeyIcon,
  resolveApiKeyIconTone,
} from "../apiKeyVisualMeta";

// Keep scope and environment filters visible beside search on desktop and below search on phones.
const inlineFilterQuery = "(min-width: 48rem)";
function hasInlineFilters() {
  return window.matchMedia(inlineFilterQuery).matches;
}

function useScopePlacement() {
  const trigger = useRef<HTMLButtonElement | null>(null);
  const restoreFocus = useRef(false);
  const subscribe = useCallback((update: () => void) => {
    const query = window.matchMedia(inlineFilterQuery);
    function relocate() {
      const current = trigger.current;
      restoreFocus.current ||= current !== null && current === document.activeElement;
      update();
    }
    query.addEventListener("change", relocate);
    return () => query.removeEventListener("change", relocate);
  }, []);
  const inlineFilters = useSyncExternalStore(subscribe, hasInlineFilters, () => false);
  const attachTrigger = useCallback((node: HTMLButtonElement | null) => {
    trigger.current = node;
    if (node && restoreFocus.current) {
      restoreFocus.current = false;
      if (document.activeElement === document.body) node.focus({ preventScroll: true });
    }
  }, []);
  function rememberHiddenTrigger(event: React.FocusEvent<HTMLButtonElement>) {
    if (!event.relatedTarget && inlineFilters !== hasInlineFilters()) restoreFocus.current = true;
  }
  function restoreAfterClose() {
    if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
  }
  return { inlineFilters, attachTrigger, restoreAfterClose, rememberHiddenTrigger };
}

function PrefixCopyBadge({
  prefix,
  environment,
}: {
  prefix: string;
  environment?: ApiKeyEnvironment;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const display = formatApiKeyDisplayPrefix(prefix, environment);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = () => {
    navigator.clipboard
      ?.writeText(display)
      .then(() => {
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => setCopied(false));
  };

  return (
    <span className="inline-flex items-center gap-1 rounded-nx-sm border border-nx-line bg-nx-raised ps-2 pe-0.5 py-0.5">
      <bdi dir="ltr" className="font-mono text-xs font-medium text-nx-ink-2">
        {display}…
      </bdi>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleCopy}
        aria-label={copied ? t("apikeys.copied") : t("apikeys.copyPrefix")}
        className="size-8 min-h-0 sm:size-6"
      >
        {copied ? (
          <Check className="size-3 text-nx-success" aria-hidden="true" />
        ) : (
          <Copy className="size-3 text-nx-ink-3" aria-hidden="true" />
        )}
      </Button>
    </span>
  );
}

export function ApiKeysView() {
  useModuleLocales(() => import("../../../locales"), "apikeys");

  const { t, language = "en" } = useI18n();
  const timeFormat = useApiKeyTimeFormat();
  const router = useRouter();
  const { hasPermission } = usePermissions();
  const canView =
    usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_VIEW) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_VIEW);
  const canUpdate =
    usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_UPDATE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_UPDATE);
  const canRevoke =
    usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE);

  const [selectedEnv, setSelectedEnv] = useState<ApiKeyEnvironment | null>(null);
  const [nearLimitOnly, setNearLimitOnly] = useState(false);

  const {
    vm,
    getConfigBase,
    generatedKey,
    clearGeneratedKey,
    revoke,
    revokeBlocked,
    hideStatus,
    hideName,
    canCreate,
    scopeCodes,
    selectedScope,
    selectScope,
    pageItems,
    selectedStatus,
    selectStatus,
    catalog,
    unconfirmed,
    hasReceipt,
  } = useApiKeysViewModel(canView);

  const dashboard = useApiKeyDashboardSummary(30, selectedEnv ?? undefined, canView);
  useBreadcrumbOverride(!canView && !vm.isCreateModalOpen ? t("apikeys.title") : null);
  const configBase = getConfigBase();
  const integrationFields = useRestrictedFields("integrations");
  const isApiKeyRestricted = useIsFieldRestricted("apikeys");
  const isIntegrationRestricted = useIsFieldRestricted("integrations");
  const isPrefixRestricted = isApiKeyRestricted("prefix") || isIntegrationRestricted("prefix");

  const canSearch = canView && !hideName;
  const canRevokeRow = canRevoke && !hideStatus;
  const searching = !!vm.searchValue.trim() || selectedScope !== null || selectedEnv !== null;
  const { inlineFilters, attachTrigger, restoreAfterClose, rememberHiddenTrigger } =
    useScopePlacement();

  const filteredItems = vm.items.filter((item) => {
    if (selectedEnv && (item.environment ?? "Production") !== selectedEnv) return false;
    if (nearLimitOnly && !dashboard.nearLimitKeyIds.has(item.id)) return false;
    return true;
  });

  const effectiveVm = selectedEnv || nearLimitOnly ? { ...vm, items: filteredItems } : vm;

  const handleStatusSelect = (status: ApiKey["status"] | null, nearLimit = false) => {
    setNearLimitOnly(nearLimit);
    selectStatus(nearLimit ? null : status);
  };

  const envFilter = canView && (
    <Select
      value={selectedEnv ?? "all"}
      onValueChange={(value) =>
        setSelectedEnv(value === "all" ? null : (value as ApiKeyEnvironment))
      }
    >
      <SelectTrigger
        aria-label={t("apikeys.flagship.table.envFilter")}
        className="h-9 w-[148px] bg-nx-surface text-xs"
      >
        <SelectValue placeholder={t("apikeys.flagship.table.allEnvs")} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{t("apikeys.flagship.table.allEnvs")}</SelectItem>
        {API_KEY_ENVIRONMENTS.map((env) => (
          <SelectItem key={env} value={env}>
            {t(`apikeys.flagship.environments.${env}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  const scopeFilter = canView && scopeCodes.length > 0 && (
    <ApiKeyScopeFilter
      triggerRef={attachTrigger}
      onTriggerBlur={rememberHiddenTrigger}
      onCloseAutoFocus={restoreAfterClose}
      codes={scopeCodes}
      selected={selectedScope}
      onSelect={selectScope}
    />
  );

  const showSummary =
    canView &&
    !hideStatus &&
    !vm.loading &&
    !vm.error &&
    !vm.isPlaceholderData &&
    (pageItems.length > 0 || searching || selectedStatus !== null || nearLimitOnly);

  const config: CrudConfig<ApiKey> = {
    titleKey: "apikeys.title",
    subtitleKey: "apikeys.description",
    resource: "apikeys",
    customTableProps: {
      onDensityChange: undefined,
      searchValue: canSearch ? vm.searchValue : "",
      restrictedFields: hideStatus ? [...integrationFields, "status"] : integrationFields,
    },
    clientSideSorting: true,
    searchConfig: {
      enabled: canSearch,
      placeholder: t("apikeys.flagship.table.searchPlaceholder"),
      debounceMs: 0,
    },
    enableDensityToggle: true,
    toolbarFilters: inlineFilters && (
      <div className="flex items-center gap-2">
        {envFilter}
        {scopeFilter}
      </div>
    ),
    toolbarAppliedFilters: canView &&
      !!(
        selectedStatus ||
        nearLimitOnly ||
        selectedScope ||
        selectedEnv ||
        (!inlineFilters && (scopeFilter || envFilter))
      ) && (
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          {!inlineFilters && envFilter}
          {!inlineFilters && scopeFilter}
          {nearLimitOnly && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setNearLimitOnly(false)}
            >
              {t("apikeys.flagship.statusPills.nearLimit")}
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
          {selectedEnv && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setSelectedEnv(null)}
            >
              {t(`apikeys.flagship.environments.${selectedEnv}`)}
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
          {selectedStatus && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => selectStatus(null)}
            >
              {t(`apikeys.status.${selectedStatus}`)}
              <span className="sr-only">{t("apikeys.list.clearStatus")}</span>
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
          {selectedScope && (
            <Button
              size="sm"
              type="button"
              variant="outline"
              className="min-w-0 gap-2"
              onClick={() => selectScope(null)}
            >
              <span className="sr-only">{t("apikeys.list.clearScope")}</span>
              <bdi dir="ltr" className="max-w-40 truncate font-mono text-xs">
                {selectedScope}
              </bdi>
              <X className="size-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    hidePageHeader: true,
    customHeaderContent: canView && (
      <div className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-ink"
            >
              <KeyRound className="size-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold leading-tight text-nx-ink">
                {t("apikeys.title")}
              </h1>
              <p className="mt-0.5 text-sm font-normal leading-snug text-nx-ink-2">
                {t("apikeys.description")}
              </p>
            </div>
          </div>
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:ms-auto sm:w-auto sm:justify-end">
            <ApiKeySetupGuideLink
              variant="outline"
              size="default"
              className="bg-nx-surface px-4 font-medium"
            />
            <Button
              type="button"
              variant="outline"
              className="gap-2 bg-nx-surface px-4 font-medium"
              size="default"
              onClick={() => {
                vm.refresh();
                dashboard.refetch();
              }}
            >
              <RefreshCw aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t("apikeys.list.refresh")}
            </Button>
            {canCreate && hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_CREATE) && (
              <Button
                type="button"
                size="default"
                className="gap-2 px-4 font-semibold"
                onClick={() => vm.setIsCreateModalOpen(true)}
              >
                <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
                {t("apikeys.guide.title")}
              </Button>
            )}
          </div>
        </header>
        {showSummary && (
          <ApiKeyPageSummary
            items={pageItems}
            summary={dashboard.summary}
            summaryLoading={dashboard.isLoading}
            selected={selectedStatus}
            nearLimitOnly={nearLimitOnly}
            onSelect={handleStatusSelect}
          />
        )}
      </div>
    ),
    entityTypeKey: "integrations.api-key",
    integratedToolbar: true,
    columns: [
      {
        key: "name",
        label: t("apikeys.flagship.table.name"),
        sortable: true,
        priority: "core",
        className: "max-w-[230px]",
        render: (_val: unknown, item: ApiKey) => {
          const icon = resolveApiKeyIcon(item.iconKey, item.useCase);
          const iconTone = resolveApiKeyIconTone(
            item.iconColor,
            item.useCase,
            hideStatus ? "unknown" : item.status,
          );
          return (
            <CellIdentity
              icon={icon}
              iconTone={iconTone}
              primary={<bdi>{item.name || t("apikeys.untitled")}</bdi>}
              secondary={item.description}
              href={canView ? `/integrations/apikeys/${item.id}` : undefined}
              title={item.name || undefined}
            />
          );
        },
      },
      {
        key: "prefix",
        label: t("apikeys.flagship.table.prefix"),
        priority: "core",
        className: "w-[132px] max-w-[132px] whitespace-nowrap",
        render: (_val: unknown, item: ApiKey) =>
          item.prefix && !isPrefixRestricted ? (
            <PrefixCopyBadge prefix={item.prefix} environment={item.environment} />
          ) : (
            <span className="text-xs text-nx-ink-3">—</span>
          ),
      },
      {
        key: "environment",
        label: t("apikeys.flagship.table.environment"),
        priority: "secondary",
        className: "w-[100px] whitespace-nowrap",
        render: (_val: unknown, item: ApiKey) => {
          const env = item.environment ?? "Production";
          return (
            <Badge
              variant={resolveApiKeyEnvironmentBadgeVariant(env)}
              className="py-0.5 text-xs leading-normal"
            >
              {t(`apikeys.flagship.environments.${env}`)}
            </Badge>
          );
        },
      },
      {
        key: "scopes",
        label: t("apikeys.flagship.table.scopes"),
        priority: "secondary",
        className: "max-w-[144px]",
        render: (_val: unknown, item: ApiKey) => <ApiKeyScopesCell scopes={item.scopesList} />,
      },
      {
        key: "usage30d",
        label: t("apikeys.flagship.table.usage30d"),
        priority: "secondary",
        className: "w-[120px]",
        render: (_val: unknown, item: ApiKey) => {
          const usage = dashboard.usageByKeyId.get(item.id);
          if (!usage) return <span className="text-xs text-nx-ink-3">—</span>;
          const hasQuota = usage.monthlyQuota != null && usage.monthlyQuota > 0;
          let pct = 0;
          let barValue = 0;
          let secondaryMetric = "0%";
          let barVariant: "danger" | "warning" | "default" = "default";
          if (hasQuota) {
            pct = Math.min(100, Math.max(0, Math.round(usage.quotaUsedPercent)));
            barValue = pct;
            secondaryMetric = `${pct}%`;
            barVariant = pct >= 100 ? "danger" : usage.isNearLimit ? "warning" : "default";
          } else {
            const totalPeriod = dashboard.summary?.totalRequestsPeriod ?? 0;
            const rawShare = totalPeriod > 0 ? (usage.requestsInPeriod / totalPeriod) * 100 : 0;
            pct = Math.min(100, Math.max(0, Math.round(rawShare)));
            barValue = usage.requestsInPeriod > 0 && pct === 0 ? 1 : pct;
            secondaryMetric = usage.requestsInPeriod > 0 && rawShare < 1 ? "<1%" : `${pct}%`;
            barVariant = "default";
          }
          return (
            <UsageMeterCell
              value={barValue}
              max={100}
              variant={barVariant}
              primaryMetric={formatCompactCount(usage.requestsInPeriod, language)}
              secondaryMetric={secondaryMetric}
            />
          );
        },
      },
      {
        key: "status",
        label: t("apikeys.flagship.table.status"),
        priority: "core",
        className: "min-w-[116px] whitespace-nowrap",
        render: (_val: unknown, item: ApiKey) => {
          if (item.status === "unknown")
            return <span className="text-sm text-nx-ink-2">{t("apikeys.status.unknown")}</span>;
          const isNear = item.status === "active" && dashboard.nearLimitKeyIds.has(item.id);
          const tone =
            item.status === "active"
              ? isNear
                ? "warning"
                : "success"
              : item.status === "expired"
                ? "warning"
                : "danger";
          const label = isNear
            ? t("apikeys.flagship.statusPills.nearLimit")
            : t(`apikeys.status.${item.status}`);
          return <CellStatusDot label={label} tone={tone} />;
        },
      },
      {
        key: "ownerName",
        label: t("apikeys.flagship.table.owner"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) => {
          if (!item.ownerName) return <span className="text-xs text-nx-ink-3">—</span>;
          const initials = item.ownerInitials || resolveApiKeyOwnerInitials(item.ownerName);
          return (
            <span className="inline-flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="grid size-6 shrink-0 place-items-center rounded-full border border-nx-line bg-nx-raised text-xs font-semibold text-nx-ink-2"
              >
                {initials}
              </span>
              <span className="truncate text-xs text-nx-ink-2">{item.ownerName}</span>
            </span>
          );
        },
      },
      {
        key: "expiresAt",
        label: t("apikeys.flagship.table.expiresAt"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) =>
          item.expiresAt === null ? (
            <span className="text-xs text-nx-ink-2">{t("apikeys.neverExpires")}</span>
          ) : item.expiresAt && parseUtcDate(item.expiresAt) ? (
            <span>
              <span className="md:hidden">{t("apikeys.expiresAt")} </span>
              <ApiKeyTimestamp value={item.expiresAt} format={timeFormat} />
            </span>
          ) : (
            "—"
          ),
      },
      {
        key: "createdAt",
        label: t("apikeys.flagship.table.created"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) =>
          item.createdAt && parseUtcDate(item.createdAt) ? (
            <span>
              <span className="md:hidden">{t("apikeys.createdAt")} </span>
              <ApiKeyTimestamp value={item.createdAt} format={timeFormat} />
            </span>
          ) : (
            "—"
          ),
      },
    ],
    createFields: configBase.createFields || [],
    createInitialValues: configBase.createInitialValues,
    getItemDisplayName: configBase.getItemDisplayName,
    permissions: configBase.permissions,
    renderActions: (item) => (
      <ApiKeyRowActions
        key={item.id + String(canRevokeRow) + String(canUpdate)}
        item={item}
        canView={canView}
        canEdit={canUpdate}
        canRevoke={canRevokeRow}
        blocked={revokeBlocked}
        onView={(record) => router.push(`/integrations/apikeys/${record.id}`)}
        onEdit={(record) => router.push(`/integrations/apikeys/${record.id}/edit`)}
        onRevoke={revoke}
      />
    ),
  };

  return (
    <ApiKeyCreationHost
      formOpen={vm.isCreateModalOpen}
      generatedKey={generatedKey}
      onClose={clearGeneratedKey}
    >
      <Activity mode={vm.isCreateModalOpen ? "hidden" : "visible"}>
        <output className="sr-only">{canView && vm.loading ? t("common.loading") : null}</output>
        <div className="space-y-5" aria-busy={canView && vm.loading}>
          <GenericCrudView
            viewModel={
              effectiveVm.isCreateModalOpen
                ? { ...effectiveVm, isCreateModalOpen: false }
                : effectiveVm
            }
            config={config}
            emptyState={
              searching || selectedStatus || nearLimitOnly ? (
                <p className="p-5 text-sm text-nx-ink-2">{t("apikeys.list.noMatch")}</p>
              ) : undefined
            }
          />
          {canView && !hideStatus && !vm.loading && (
            <ApiKeyIntelligenceDeck
              summary={dashboard.summary}
              isLoading={dashboard.isLoading}
              isUnavailable={dashboard.isUnavailable}
              days={30}
              canCreate={canCreate && hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_CREATE)}
              onCreate={() => vm.setIsCreateModalOpen(true)}
              onFilterNearLimit={() => handleStatusSelect(null, true)}
            />
          )}
        </div>
      </Activity>
      {vm.isCreateModalOpen && (
        <ApiKeyCreationGuide
          vm={vm}
          config={config}
          catalog={catalog}
          unconfirmed={unconfirmed}
          hasReceipt={hasReceipt}
        />
      )}
    </ApiKeyCreationHost>
  );
}
