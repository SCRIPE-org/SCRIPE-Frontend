"use client";

import { Activity } from "react";
import { ApiKeyCreationGuide } from "../components/ApiKeyCreationGuide";
import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import { GenericCrudView, CellDate, CellStatusDot } from "@core/crud";
import type { CrudConfig } from "@core/crud/components/generic-crud-view";
import { useI18n } from "@core/providers/i18n-provider";
import { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";
import { useRestrictedFields } from "@core/hooks/use-restricted-fields";
import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import { ApiKeyRowActions } from "../components/ApiKeyRowActions";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { ApiKeyPageSummary } from "../components/ApiKeyPageSummary";
import { ApiKeyScopesCell } from "../components/ApiKeyScopesCell";
import { parseUtcDate } from "@core/common/utils";
import { ApiKeyCreationHost } from "../components/GeneratedKeyDialog";
import type { ApiKey } from "../../domain/entities/ApiKey";
import { Button } from "@core/ui/button";
import { KeyRound, X } from "lucide-react";

/**
 * Documentation for module export
 */
export function ApiKeysView() {
  useModuleLocales(() => import("../../../locales"), "apikeys");

  const { t } = useI18n();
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
    pageItems,
    selectedStatus,
    selectStatus,
    catalog,
    unconfirmed,
    hasReceipt,
  } = useApiKeysViewModel();
  const configBase = getConfigBase();
  const integrationFields = useRestrictedFields("integrations");

  const canSearch = canView && !hideName;
  const canRevokeRow = canRevoke && !hideStatus;
  const searching = !!vm.searchValue.trim();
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
      searchValue: canSearch ? vm.searchValue : "",
      restrictedFields: hideStatus ? [...integrationFields, "status"] : integrationFields,
    },
    clientSideSorting: true,
    searchConfig: {
      enabled: canSearch,
      placeholder: t("apikeys.list.search"),
      debounceMs: 0,
    },
    toolbarAppliedFilters: selectedStatus && canView && (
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
    ),
    customHeaderContent: showSummary && (
      <ApiKeyPageSummary
        items={pageItems}
        selected={selectedStatus}
        onSelect={selectStatus}
        searching={searching}
        paged={vm.pagination.pagesCount > 1}
      />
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
            <span className="grid size-8 shrink-0 place-items-center rounded-nx-md bg-nx-accent-wash text-nx-accent">
              <KeyRound aria-hidden="true" className="size-4" />
            </span>
            {canView ? (
              <Link
                href={`/integrations/apikeys/${item.id}`}
                className="min-w-0 max-w-xs text-sm font-semibold text-nx-ink [overflow-wrap:anywhere] hover:underline"
              >
                <bdi>{item.name || t("apikeys.untitled")}</bdi>
              </Link>
            ) : (
              <bdi className="min-w-0 [overflow-wrap:anywhere]">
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
              className="rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs"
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
          return <CellStatusDot label={t(`apikeys.status.${item.status}`)} tone={tone} />;
        },
      },
      {
        key: "scopes",
        label: t("apikeys.scopes"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) => <ApiKeyScopesCell scopes={item.scopesList} />,
      },

      {
        key: "expiresAt",
        label: t("apikeys.expiresAt"),
        priority: "secondary",
        render: (_val: unknown, item: ApiKey) =>
          item.expiresAt === null ? (
            <span className="text-xs text-nx-ink-2">{t("apikeys.neverExpires")}</span>
          ) : item.expiresAt && parseUtcDate(item.expiresAt) ? (
            <span>
              <span className="md:hidden">{t("apikeys.expiresAt")} </span>
              <CellDate value={item.expiresAt} format="medium" muted />
            </span>
          ) : (
            "—"
          ),
      },
      {
        key: "createdAt",
        label: t("apikeys.createdAt"),
        priority: "detail",
        render: (_val: unknown, item: ApiKey) =>
          item.createdAt && parseUtcDate(item.createdAt) ? (
            <span>
              <span className="md:hidden">{t("apikeys.createdAt")} </span>
              <CellDate value={item.createdAt} format="medium" muted />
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
        <GenericCrudView
          viewModel={vm.isCreateModalOpen ? { ...vm, isCreateModalOpen: false } : vm}
          config={config}
          emptyState={
            searching || selectedStatus ? (
              <p className="p-5 text-sm text-nx-ink-2">{t("apikeys.list.noMatch")}</p>
            ) : undefined
          }
        />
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
