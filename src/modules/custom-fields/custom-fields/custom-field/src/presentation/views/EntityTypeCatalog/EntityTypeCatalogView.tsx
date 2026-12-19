/**
 * Entity Types registry view — Wave 5 row 5.5
 *
 * Read-only reference page at /custom-fields/entity-types over the existing
 * `GET /api/v1/custom-fields/entity-types` endpoint: every entity type a
 * custom field can be defined against, which module owns it, and whether a
 * frontend screen renders its custom fields.
 *
 * PAGE SHAPE — the same call row 5.4 made, for the same reasons plus one
 * ------------------------------------------------------------------------
 * This is NOT a CrudConfig-over-GenericCrudView screen like
 * CustomFieldListView. There is no create, edit or delete affordance: entity
 * types are registered by backend modules at startup
 * (`IEntityTypeCatalog.Register`), and no endpoint exists — or should — to
 * mutate them from a tenant admin screen. A CrudConfig here would mean a fake
 * create form, a fake delete confirm and a fake mutable resource for
 * GenericCrudView's hooks to point at nothing.
 *
 * The extra reason beyond 5.4's: the endpoint returns a FLAT array, not a
 * `PagedResult`. `useCrudViewModel` is built around page/pageSize/totalCount,
 * so driving it from this response would mean fabricating pagination metadata
 * for a fixed, process-lifetime list of ~55 rows. PageHeader + a real
 * `<table>` (the same `@core/ui/table` primitive ValueTypeCatalogView already
 * uses for equivalent flat reference content) is the honest shape.
 *
 * WHY THE "IN THIS APP" AND "STATUS" COLUMNS EXIST
 * ------------------------------------------------
 * `hasFrontendScreen` is a hand-typed literal at each backend registration
 * site — an assertion the backend makes ABOUT this repo. Row 5.5's second
 * deliverable is the drift check between that claim and this repo's own
 * `entityScreenManifest.ts`; those two columns put the same diff in front of
 * an operator instead of only in CI. When they disagree the row says so by
 * name, and which side is ahead. In the current checkout every row is in
 * sync, so the Status column reads uniformly "in sync" — that is the correct
 * rendering of the truth, not a stub.
 *
 * Gated by `custom-fields.view` (PAGE_PERMISSIONS in
 * core/common/types/permissions.ts), the same permission the parent
 * /custom-fields route and the backing endpoint both require.
 */
"use client";

import { useMemo } from "react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { ErrorMessage } from "@core/ui/error-message";
import { SectionState } from "@core/ui/section-state";
import {
  TanStackCrudTable,
  CellStatusDot,
  type CellStatusDotTone,
  type DataGridColumn,
} from "@core/crud";
import { ChevronLeft, ChevronRight, Boxes } from "lucide-react";
import {
  useEntityTypeCatalogViewModel,
  type EntityTypeCatalogRow,
  type EntityTypeScreenAgreement,
} from "../../viewmodels/useEntityTypeCatalogViewModel";

/**
 * Status tone per agreement state. `aligned` is deliberately the quiet
 * `neutral` tone rather than a green success chip: 55 green chips would make
 * the two genuinely interesting states harder to spot, not easier.
 */
const AGREEMENT_STATUS: Record<
  EntityTypeScreenAgreement,
  { tone: CellStatusDotTone; labelKey: string }
> = {
  aligned: { tone: "neutral", labelKey: "customField.entityTypeCatalog.agreement.aligned" },
  backendClaimsScreenOnly: {
    tone: "warning",
    labelKey: "customField.entityTypeCatalog.agreement.backendClaimsScreenOnly",
  },
  frontendScreenOnly: {
    tone: "info",
    labelKey: "customField.entityTypeCatalog.agreement.frontendScreenOnly",
  },
};

type EntityTypeCatalogGridRow = EntityTypeCatalogRow & { id: string };

/**
 * Presentation UI component rendering the read-only Entity Types registry.
 * Uses `TanStackCrudTable` over `@core/ui/table` with accessible table semantics
 * (`<table>`/`<th>`/`<td>`, headers reachable via `getByRole`). All row
 * derivation lives in `useEntityTypeCatalogViewModel`.
 */
export function EntityTypeCatalogView() {
  useModuleLocales(() => import("../../../../locales"), "customFields");
  const { t, language, direction } = useI18n();
  const { rows, stats, isLoading, isError, refetch, sortBy, sortDirection, handleSortChange } =
    useEntityTypeCatalogViewModel();
  const BackIcon = direction === "rtl" ? ChevronRight : ChevronLeft;

  const gridRows = useMemo<EntityTypeCatalogGridRow[]>(
    () => rows.map((row) => ({ ...row, id: row.entityType.key })),
    [rows],
  );

  const columns = useMemo<DataGridColumn<EntityTypeCatalogGridRow>[]>(
    () => [
      {
        key: "entityType",
        label: t("customField.entityTypeCatalog.columns.entityType"),
        priority: "core",
        sortable: true,
        locked: true,
        render: (_value, row) => (
          <span className="font-medium text-nx-ink">
            {language === "ar" ? row.entityType.displayNameAr : row.entityType.displayNameEn}
          </span>
        ),
      },
      {
        key: "key",
        label: t("customField.entityTypeCatalog.columns.key"),
        priority: "core",
        sortable: true,
        render: (_value, row) => (
          /* Always LTR-read: the key is a machine identifier (`{module}.{entity}`), not translated copy. */
          <code className="font-mono text-xs text-nx-ink-2" dir="ltr">
            {row.entityType.key}
          </code>
        ),
      },
      {
        key: "owningModule",
        label: t("customField.entityTypeCatalog.columns.owningModule"),
        priority: "secondary",
        sortable: true,
        render: (_value, row) => (
          <span className="text-sm text-nx-ink-2">{row.entityType.owningModule}</span>
        ),
      },
      {
        key: "backendScreen",
        label: t("customField.entityTypeCatalog.columns.backendScreen"),
        priority: "secondary",
        sortable: true,
        render: (_value, row) => (
          <CellStatusDot
            tone={row.backendClaimsScreen ? "success" : "neutral"}
            label={row.backendClaimsScreen ? t("common.yes") : t("common.no")}
          />
        ),
      },
      {
        key: "frontendScreen",
        label: t("customField.entityTypeCatalog.columns.frontendScreen"),
        priority: "secondary",
        sortable: true,
        render: (_value, row) => (
          <CellStatusDot
            tone={row.frontendHasScreen ? "success" : "neutral"}
            label={row.frontendHasScreen ? t("common.yes") : t("common.no")}
          />
        ),
      },
      {
        key: "status",
        label: t("customField.entityTypeCatalog.columns.status"),
        priority: "core",
        sortable: true,
        render: (_value, row) => {
          const status = AGREEMENT_STATUS[row.agreement];
          return <CellStatusDot tone={status.tone} label={t(status.labelKey)} />;
        },
      },
    ],
    [language, t],
  );

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader
        icon={Boxes}
        title={t("customField.entityTypeCatalog.title")}
        description={t("customField.entityTypeCatalog.description")}
        eyebrow={
          <Link href="/custom-fields">
            <Button variant="ghost" size="sm">
              <BackIcon className="me-2 h-4 w-4 shrink-0" aria-hidden="true" />
              {t("common.back")}
            </Button>
          </Link>
        }
        meta={[
          { label: t("customField.entityTypeCatalog.stats.total"), value: stats.total },
          { label: t("customField.entityTypeCatalog.stats.withScreen"), value: stats.withScreen },
          { label: t("customField.entityTypeCatalog.stats.drift"), value: stats.drift },
        ]}
      />

      {isError ? (
        // The module's own specific message rather than SectionState's
        // generic `common.error`: "entity types failed to load" is the one
        // thing that can go wrong on this page, and the definitions screen
        // already surfaces the identical string for the identical query.
        <ErrorMessage
          message={t("customField.entityTypeCatalog.loadFailed")}
          onRetry={() => refetch()}
        />
      ) : (
        <SectionState
          isLoading={isLoading}
          isEmpty={rows.length === 0}
          skeletonType="rows"
          skeletonRows={8}
          emptyMessage={t("customField.entityTypeCatalog.empty")}
        >
          <TanStackCrudTable
            tableId="custom-fields.entity-types"
            data={gridRows}
            columns={columns}
            hidePagination
            enableColumnVisibility
            enableDensityToggle
            enableResponsiveColumns
            sortColumn={sortBy}
            sortDirection={sortDirection}
            onSortChange={handleSortChange}
            onRefresh={() => void refetch()}
          />
        </SectionState>
      )}
    </div>
  );
}
