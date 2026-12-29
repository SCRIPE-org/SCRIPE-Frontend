/* eslint-disable react-hooks/exhaustive-deps */
/**
 * API Keys List View
 *
 * Renders the developer API Key management interface.
 * Uses GenericCrudView for table, filters, and standard columns.
 * Displays generated key plain text in a secure Dialog upon creation.
 */
"use client";

import { Activity, useMemo } from "react";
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
import { Badge } from "@core/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { ApiKeyCreationHost } from "../components/GeneratedKeyDialog";
import { ApiKey } from "../../domain/entities/ApiKey";
import { Key } from "lucide-react";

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
    catalog,
    unconfirmed,
    hasReceipt,
  } = useApiKeysViewModel();
  const configBase = getConfigBase();
  const integrationFields = useRestrictedFields("integrations");

  // Configure GenericCrudView
  const config: CrudConfig<ApiKey> = useMemo(
    () => ({
      titleKey: "apikeys.title",
      subtitleKey: "apikeys.description",
      resource: "apikeys",
      customTableProps: { restrictedFields: integrationFields },
      entityTypeKey: "integrations.api-key",
      integratedToolbar: true,
      columns: [
        {
          key: "name",
          label: t("apikeys.name"),
          sortable: true,
          priority: "core",
          render: (_val: unknown, item: ApiKey) => (
            <div className="flex items-center gap-2">
              <Key className="h-4 w-4 shrink-0 text-nx-accent" />
              <Link
                href={`/integrations/apikeys/${item.id}`}
                className="text-sm font-semibold hover:text-nx-accent hover:underline"
              >
                {item.name || t("apikeys.untitled")}
              </Link>
            </div>
          ),
        },
        {
          key: "prefix",
          label: t("apikeys.prefix"),
          priority: "core",
          render: (_val: unknown, item: ApiKey) => (
            <span
              dir="ltr"
              className="rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs"
            >
              {item.prefix}...
            </span>
          ),
        },
        {
          key: "status",
          label: t("apikeys.statusLabel"),
          priority: "core",
          render: (_val: unknown, item: ApiKey) => {
            const tone =
              item.status === "active"
                ? "success"
                : item.status === "expired"
                  ? "warning"
                  : "danger";
            return <CellStatusDot label={t(`apikeys.status.${item.status}`)} tone={tone} />;
          },
        },
        {
          key: "scopes",
          label: t("apikeys.scopes"),
          priority: "secondary",
          render: (_val: unknown, item: ApiKey) => {
            const list = item.scopesList;
            if (list.length === 0) return <span className="text-xs text-nx-ink-3">—</span>;

            const limit = 2;
            const visible = list.slice(0, limit);
            const extraCount = list.length - limit;

            return (
              <div className="flex max-w-[280px] flex-wrap items-center gap-1">
                {visible.map((scope) => (
                  <Badge
                    key={scope}
                    variant="secondary"
                    className="shrink-0 border border-[color:color-mix(in_srgb,var(--nx-accent)_25%,transparent)] bg-nx-accent-wash px-2 py-0.5 font-mono text-xs text-nx-accent"
                  >
                    {scope}
                  </Badge>
                ))}
                {extraCount > 0 && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Badge
                        variant="outline"
                        className="shrink-0 cursor-pointer border border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-accent)_15%,transparent)] px-2 py-0.5 font-mono text-xs text-nx-accent hover:bg-[color:color-mix(in_srgb,var(--nx-accent)_25%,transparent)]"
                      >
                        +{extraCount} {t("apikeys.more")}
                      </Badge>
                    </PopoverTrigger>
                    <PopoverContent className="w-[320px] p-3 text-xs" align="start">
                      <p className="mb-2 font-semibold text-nx-ink">{t("apikeys.allScopes")}:</p>
                      <div className="flex max-h-[160px] flex-wrap gap-1 overflow-y-auto pe-1">
                        {list.map((scope) => (
                          <Badge
                            key={scope}
                            variant="secondary"
                            className="border border-[color:color-mix(in_srgb,var(--nx-accent)_25%,transparent)] bg-nx-accent-wash px-2 py-0.5 font-mono text-xs text-nx-accent"
                          >
                            {scope}
                          </Badge>
                        ))}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            );
          },
        },
        {
          key: "createdAt",
          label: t("apikeys.createdAt"),
          priority: "detail",
          render: (_val: unknown, item: ApiKey) => (
            <CellDate value={item.createdAt} format="medium" muted />
          ),
        },
        {
          key: "expiresAt",
          label: t("apikeys.expiresAt"),
          priority: "secondary",
          render: (_val: unknown, item: ApiKey) =>
            item.expiresAt ? (
              <CellDate value={item.expiresAt} format="medium" muted />
            ) : (
              <span className="text-xs font-normal text-success">{t("apikeys.neverExpires")}</span>
            ),
        },
      ],
      createFields: configBase.createFields || [],
      createInitialValues: configBase.createInitialValues,
      getItemDisplayName: configBase.getItemDisplayName,
      permissions: configBase.permissions,
      renderActions: (item) => (
        <ApiKeyRowActions
          key={item.id + String(canRevoke)}
          item={item}
          canView={canView}
          canRevoke={canRevoke}
          blocked={revokeBlocked}
          onView={(record) => router.push(`/integrations/apikeys/${record.id}`)}
          onRevoke={revoke}
        />
      ),
    }),
    [t, configBase, router, revoke, revokeBlocked, canView, canRevoke, integrationFields],
  );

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
