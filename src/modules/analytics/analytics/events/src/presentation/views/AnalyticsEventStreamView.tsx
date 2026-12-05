/**
 * Analytics Event Stream View
 *
 * Read-only operator surface for the Analytics Event Foundation (2A-11).
 * This is an INTERNAL KERNEL — events are never user-authored; they are
 * recorded in-process by IAnalyticsRecorder from other modules (2B+).
 *
 * What this view shows:
 *   - The append-only metric-event stream (via AnalyticsEventViewModel)
 *
 * Permission: analytics-events.view (single read-only permission, no create/edit/delete)
 *
 * Note: The event stream will be empty until a producing module (2B Facility,
 * 2C Academy, 2D Football Intelligence) emits its first event via IAnalyticsRecorder.
 */
"use client";

import React, { useMemo } from "react";
import { useAnalyticsEventViewModel } from "../../presentation/viewmodels/useAnalyticsEventViewModel";
import type { AnalyticsEvent } from "../../domain/entities/AnalyticsEvent";
import { useI18n } from "@core/providers/i18n-provider";
import {
  TanStackCrudTable,
  CellDate,
  CellIdentity,
  CellNumeric,
  CellStatusDot,
  type DataGridColumn,
} from "@core/crud";
import { StatCard } from "@core/ui/stat-card";
import { EmptyState } from "@core/ui/empty-state";
import { BarChart3, Activity } from "lucide-react";

export const AnalyticsEventStreamView = React.memo(function AnalyticsEventStreamView() {
  const { t, direction } = useI18n();
  const { events, totalCount, page, setPage, loading, error, pageSize, refresh } =
    useAnalyticsEventViewModel();

  const columns = useMemo<DataGridColumn<AnalyticsEvent>[]>(
    () => [
      {
        key: "eventName",
        label: t("analyticsEvents.columns.name"),
        priority: "core",
        locked: true,
        minWidth: 180,
        render: (_, ev) => <CellIdentity primary={ev.eventName} />,
      },
      {
        key: "sourceModule",
        label: t("analyticsEvents.columns.module"),
        priority: "core",
        width: "150px",
        render: (_, ev) => <CellStatusDot label={ev.sourceModule} tone="info" />,
      },
      {
        key: "occurredAt",
        label: t("analyticsEvents.columns.occurredAt"),
        priority: "core",
        width: "170px",
        render: (_, ev) => <CellDate value={ev.occurredAt} format="datetime" muted />,
      },
      {
        key: "subjectEntityTypeKey",
        label: t("analyticsEvents.columns.subjectType"),
        priority: "secondary",
        width: "150px",
        render: (_, ev) => (
          <span className="text-sm text-nx-ink-2">{ev.subjectEntityTypeKey ?? "-"}</span>
        ),
      },
      {
        key: "subjectEntityId",
        label: t("analyticsEvents.columns.subjectId"),
        priority: "detail",
        width: "140px",
        render: (_, ev) => (
          <span className="text-sm tabular-nums text-nx-ink-3" dir="ltr">
            {ev.subjectEntityId ? `${ev.subjectEntityId.slice(0, 8)}...` : "-"}
          </span>
        ),
      },
      {
        key: "value",
        label: t("analyticsEvents.columns.numericValue"),
        priority: "secondary",
        numeric: true,
        align: "end",
        width: "130px",
        render: (_, ev) => <CellNumeric value={ev.value} />,
      },
    ],
    [t],
  );

  return (
    <div className="space-y-6 p-6" dir={direction}>
      {/* Header */}
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-nx-ink">{t("analyticsEvents.title")}</h1>
        <p className="text-sm text-nx-ink-2">{t("analyticsEvents.description")}</p>
      </div>

      {/* Stats bar — the shared StatCard anatomy instead of a bespoke strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label={t("analyticsEvents.totalEvents")}
          value={totalCount.toLocaleString()}
          icon={BarChart3}
          tone="info"
        />
        <StatCard
          label={t("analyticsEvents.statusLabel")}
          value={
            totalCount === 0
              ? t("analyticsEvents.awaitingModules")
              : t("analyticsEvents.activeStatus")
          }
          icon={Activity}
          tone={totalCount === 0 ? "neutral" : "success"}
        />
      </div>

      {/* Event table */}
      <TanStackCrudTable
        tableId="analytics.events"
        data={events}
        columns={columns}
        loading={loading}
        error={error}
        onRetry={refresh}
        onRefresh={refresh}
        enableResponsiveColumns
        enableColumnVisibility
        enableDensityToggle
        emptyState={
          <EmptyState
            bare
            icon={BarChart3}
            title={t("analyticsEvents.emptyTitle")}
            description={t("analyticsEvents.emptyDescription")}
            action={
              <p className="max-w-[60ch] text-xs text-nx-ink-3">
                Verification: run{" "}
                <code className="rounded-nx-sm bg-nx-raised px-1 py-0.5">scripe test backend</code>{" "}
                to confirm Analytics.Application.Tests store, projection, and idempotency.
              </p>
            }
          />
        }
        pagination={
          totalCount > 0
            ? {
                currentPage: page,
                pageSize,
                itemsCount: totalCount,
                onPageChange: setPage,
              }
            : undefined
        }
      />
    </div>
  );
});
