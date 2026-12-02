"use client";

import React, { useState, useTransition } from "react";
import { CellDate, CellIdentity } from "@core/crud/cells";
import { GenericCrudView } from "@core/crud/components/generic-crud-view";
import type { CrudConfig, CrudAction } from "@core/crud/components/generic-crud-view";
import type { DataGridColumn } from "@core/crud/table";
import { useSiteViewModel } from "../viewmodels/useSiteViewModel";
import type { Site } from "../../domain/entities/Site";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import { Pencil, Trash2 } from "lucide-react";
import { VENUE_PERMISSIONS } from "@modules/venue/permission-constants";
import { VenueResourceNav } from "@modules/venue";
import { SiteFormDialog } from "../components/SiteFormDialog";

/**
 * Documentation for module export
 */
export const SiteListView = React.memo(function SiteListView({
  hideNav = false,
  hidePageHeader = false,
  hideHeader = false,
}: {
  hideNav?: boolean;
  hidePageHeader?: boolean;
  hideHeader?: boolean;
} = {}) {
  const { vm } = useSiteViewModel();
  const { t, language } = useI18n();
  const [, startTransition] = useTransition();

  const [formDialog, setFormDialog] = useState<{
    open: boolean;
    site: Site | null;
  }>({
    open: false,
    site: null,
  });

  const columns: DataGridColumn<Site>[] = [
      {
        key: "name",
        label: t("site.fields.name"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (value: string, row: Site) => (
          <CellIdentity primary={value} secondary={row.address} />
        ),
      },
      {
        key: "address",
        label: t("site.fields.address"),
        priority: "secondary",
      },
      {
        key: "timeZone",
        label: t("site.fields.timeZone"),
        priority: "secondary",
      },
      {
        key: "createdAt",
        label: t("common.createdAt"),
        priority: "detail",
        render: (value: string) => (
          <CellDate value={value} format="medium" locale={resolveIntlLocale(language)} muted />
        ),
      },
    ];

  const config: CrudConfig<Site> = {
    tableId: "venue.sites",
    defaultSummaryCollapsed: true,
    titleKey: "site.title",
    subtitleKey: "site.description",
    resource: "sites",
    hidePageHeader: hidePageHeader || hideHeader,
    integratedToolbar: true,
    kpiStyle: "compact",
    enableDensityToggle: true,
    columns,
    onCreateClick: () => {
      setFormDialog({ open: true, site: null });
    },
    getItemDisplayName: (item: Site) => item.name,
    deleteService: (id: string) => vm.deleteItem(id),
    getActions: (_vmInstance, tFn, handleDeleteFn): CrudAction<Site>[] => [
      {
        label: tFn("common.edit"),
        onClick: (item: Site) => {
          setFormDialog({ open: true, site: item });
        },
        variant: "ghost" as const,
        icon: <Pencil className="h-4 w-4" />,
        requiredPermission: VENUE_PERMISSIONS.SITE_UPDATE,
      },
      {
        label: tFn("common.delete"),
        onClick: (item: Site) => handleDeleteFn?.(item),
        variant: "ghost" as const,
        className: "text-destructive hover:text-destructive/80",
        icon: <Trash2 className="h-4 w-4" />,
        requiredPermission: VENUE_PERMISSIONS.SITE_DELETE,
      },
    ],
  };

  return (
    <div className="space-y-4">
      {!hideNav && <VenueResourceNav />}
      <GenericCrudView viewModel={vm} config={config} />
      <SiteFormDialog
        open={formDialog.open}
        onOpenChange={(open) => setFormDialog((prev) => ({ ...prev, open }))}
        site={formDialog.site}
        onSuccess={() => {
          startTransition(() => {
            void vm.refresh();
          });
        }}
      />
    </div>
  );
});
