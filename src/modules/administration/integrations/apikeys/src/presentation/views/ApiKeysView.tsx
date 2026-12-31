"use client";

import { Activity, useCallback, useRef, useSyncExternalStore } from "react";
import { ApiKeyCreationGuide } from "../components/ApiKeyCreationGuide";
import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import { GenericCrudView, CellStatusDot } from "@core/crud";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useI18n } from "@core/providers/i18n-provider";
import { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";
import { useBreadcrumbOverride } from "@core/hooks/use-breadcrumb-override";
import { useRestrictedFields } from "@core/hooks/use-restricted-fields";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { ApiKeyRowActions } from "../components/ApiKeyRowActions";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { ApiKeyPageSummary } from "../components/ApiKeyPageSummary";
import { ApiKeyScopesCell } from "../components/ApiKeyScopesCell";
import { ApiKeyTimestamp, useApiKeyTimeFormat } from "../components/ApiKeyTimestamp";
import { parseUtcDate } from "@core/common/utils";
import { ApiKeyCreationHost } from "../components/GeneratedKeyDialog";
import type { ApiKey } from "../../domain/entities/ApiKey";
import { Button } from "@core/ui/button";
import { ApiKeyScopeFilter } from "../components/ApiKeyScopeFilter";
import { Ban, Clock, KeyRound, Plus, RefreshCw, X } from "lucide-react";

// Row identity uses only the visible lifecycle. Never infer an environment or a
// provider from the name, prefix or grants.
const keyIcons = {
  active: { icon: KeyRound, tone: "border-nx-line bg-nx-raised text-nx-ink-2" },
  expired: { icon: Clock, tone: "border-warning/25 bg-warning/10 text-nx-warning-strong" },
  revoked: { icon: Ban, tone: "border-destructive/25 bg-destructive/10 text-destructive" },
  unknown: { icon: KeyRound, tone: "border-nx-line bg-nx-raised text-nx-ink-2" },
} as const;

function KeyIdentityIcon({ status }: { status: ApiKey["status"] }) {
  const { icon: Icon, tone } = keyIcons[status];
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-nx-md border ${tone}`}>
      <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
    </span>
  );
}

// The shared grid puts inline filters in a sheet below md. Keep scope beside search
// on desktop and visible directly below search on phones, including in focus mode.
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
    // CSS can hide the desktop slot before the media query listener runs.
    if (!event.relatedTarget && inlineFilters !== hasInlineFilters()) restoreFocus.current = true;
  }
  function restoreAfterClose() {
    // Radix closes on resize and its original trigger may already be detached.
    if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
  }
  return { inlineFilters, attachTrigger, restoreAfterClose, rememberHiddenTrigger };
}

export function ApiKeysView() {
  useModuleLocales(() => import("../../../locales"), "apikeys");

  const { t } = useI18n();
  const timeFormat = useApiKeyTimeFormat();
  const router = useRouter();
  const { hasPermission } = usePermissions();
  const canView =
    usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_VIEW) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_VIEW);
  const canRevoke =
    usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE) &&
    hasPermission(INTEGRATIONS_PERMISSIONS.API_KEYS_DELETE);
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
  useBreadcrumbOverride(!canView && !vm.isCreateModalOpen ? t("apikeys.title") : null);
  const configBase = getConfigBase();
  const integrationFields = useRestrictedFields("integrations");

  const canSearch = canView && !hideName;
  const canRevokeRow = canRevoke && !hideStatus;
  const searching = !!vm.searchValue.trim() || selectedScope !== null;
  const { inlineFilters, attachTrigger, restoreAfterClose, rememberHiddenTrigger } =
    useScopePlacement();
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
    (pageItems.length > 0 || searching || selectedStatus !== null);
  const config: CrudConfig<ApiKey> = {
    titleKey: "apikeys.title",
    subtitleKey: "apikeys.description",
    resource: "apikeys",
    customTableProps: {
      // Keep the shared grid controlled when field access removes the search input.
      // No saved views here. Let the grid persist every density choice, including later changes.
      onDensityChange: undefined,
      className:
        "[&_thead_th]:bg-nx-raised/60 [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:text-nx-ink-3 [&[data-density=default]_tbody_td]:py-2.5",
      searchValue: canSearch ? vm.searchValue : "",
      restrictedFields: hideStatus ? [...integrationFields, "status"] : integrationFields,
    },
    clientSideSorting: true,
    searchConfig: {
      enabled: canSearch,
      placeholder: t("apikeys.list.search"),
      debounceMs: 0,
    },
    enableDensityToggle: true,
    toolbarFilters: inlineFilters && scopeFilter,
    toolbarAppliedFilters: canView &&
      !!(selectedStatus || selectedScope || (!inlineFilters && scopeFilter)) && (
        <div className="flex w-full min-w-0 flex-wrap items-center gap-2">
          {!inlineFilters && scopeFilter}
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
            <Button
              type="button"
              variant="outline"
              className="gap-2 bg-nx-surface px-4 font-medium"
              size="default"
              onClick={vm.refresh}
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
            selected={selectedStatus}
            onSelect={selectStatus}
            searching={searching}
            paged={vm.pagination.pagesCount > 1}
          />
        )}
      </div>
    ),
    entityTypeKey: "integrations.api-key",
    integratedToolbar: true,
    columns: [
      {
        key: "name",
        label: t("apikeys.name"),
        sortable: true,
        priority: "core",
        render: (_val: unknown, item: ApiKey) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <KeyIdentityIcon status={hideStatus ? "unknown" : item.status} />
            {canView ? (
              <Link
                href={`/integrations/apikeys/${item.id}`}
                title={item.name || undefined}
                className="min-w-0 max-w-xs text-sm font-medium leading-snug text-nx-ink [overflow-wrap:anywhere] hover:underline md:max-w-52 md:truncate md:focus-visible:whitespace-normal xl:max-w-64"
              >
                <bdi>{item.name || t("apikeys.untitled")}</bdi>
              </Link>
            ) : (
              <bdi className="min-w-0 text-sm font-medium [overflow-wrap:anywhere]">
                {item.name || t("apikeys.untitled")}
              </bdi>
            )}
          </div>
        ),
      },
      {
        key: "prefix",
        label: t("apikeys.prefix"),
        priority: "core",
        render: (_val: unknown, item: ApiKey) =>
          item.prefix ? (
            <span
              dir="ltr"
              className="inline-flex rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs font-medium text-nx-ink-2"
            >
              {item.prefix}…
            </span>
          ) : (
            "—"
          ),
      },
      {
        key: "status",
        label: t("apikeys.statusLabel"),
        priority: "core",
        render: (_val: unknown, item: ApiKey) => {
          if (item.status === "unknown")
            return <span className="text-sm text-nx-ink-2">{t("apikeys.status.unknown")}</span>;
          const tone =
            item.status === "active" ? "success" : item.status === "expired" ? "warning" : "danger";
          return (
            <CellStatusDot
              label={t(`apikeys.status.${item.status}`)}
              tone={tone}
              className="leading-normal [&>span:last-child]:py-0.5"
            />
          );
        },
      },
      {
        key: "scopes",
        label: t("apikeys.list.scopes"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) => <ApiKeyScopesCell scopes={item.scopesList} />,
      },

      {
        key: "expiresAt",
        label: t("apikeys.list.expires"),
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
        label: t("apikeys.list.created"),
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
        key={item.id + String(canRevokeRow)}
        item={item}
        canView={canView}
        canRevoke={canRevokeRow}
        blocked={revokeBlocked}
        onView={(record) => router.push(`/integrations/apikeys/${record.id}`)}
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
        <div className="contents" aria-busy={canView && vm.loading}>
          <GenericCrudView
            viewModel={vm.isCreateModalOpen ? { ...vm, isCreateModalOpen: false } : vm}
            config={config}
            emptyState={
              searching || selectedStatus ? (
                <p className="p-5 text-sm text-nx-ink-2">{t("apikeys.list.noMatch")}</p>
              ) : undefined
            }
          />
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
