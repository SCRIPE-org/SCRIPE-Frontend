"use client";

import type { Language } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { Progress } from "@core/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { cn, resolveIntlLocale } from "@core/common/utils";
import { MoreHorizontal, ShieldAlert } from "lucide-react";
import { CONTRACT_TABLE_FIXTURES, pickFixtureText } from "../fixtures/deterministic-fixtures";
import { BakeoffSkeleton, BakeoffStateFrame, LoadingRegion } from "./BakeoffSkeletonAdapters";
import type {
  BakeoffContenderId,
  BakeoffDensity,
  BakeoffLifecycleState,
} from "../types/bakeoff-types";

/** Props for Surface 1 (Dynamic FLS DataTable). */
export interface SurfaceFlsDataTableProps {
  contender: BakeoffContenderId;
  state: BakeoffLifecycleState;
  density: BakeoffDensity;
  direction: "ltr" | "rtl";
  language: Language;
  reducedMotion: boolean;
  onRetry: () => void;
  tb: (key: string) => string;
}

const CELL_DENSITY: Record<BakeoffDensity, string> = {
  compact: "py-2 px-3",
  standard: "py-3 px-3",
  comfortable: "py-4 px-4",
};

/**
 * Surface 1: 10-column FLS DataTable (8 visible + 2 FLS masked) preserving header widths
 * and skeletonizing pagination counts without fake `0-0 of 0` placeholders.
 */
export function SurfaceFlsDataTable({
  contender,
  state,
  density,
  direction,
  language,
  reducedMotion,
  onRetry,
  tb,
}: SurfaceFlsDataTableProps) {
  const isLoading = state === "initial_loading";
  const intlLocale = resolveIntlLocale(language);
  const cellClass = CELL_DENSITY[density];
  const skProps = { contender, direction, reducedMotion };

  const columns = [
    { key: "client", label: tb("skeletonBakeoff.surfaces.flsTable.colClient"), width: "w-[190px]" },
    {
      key: "package",
      label: tb("skeletonBakeoff.surfaces.flsTable.colPackage"),
      width: "w-[160px]",
    },
    { key: "status", label: tb("skeletonBakeoff.surfaces.flsTable.colStatus"), width: "w-[110px]" },
    { key: "amount", label: tb("skeletonBakeoff.surfaces.flsTable.colAmount"), width: "w-[130px]" },
    {
      key: "renewal",
      label: tb("skeletonBakeoff.surfaces.flsTable.colRenewal"),
      width: "w-[120px]",
    },
    {
      key: "utilization",
      label: tb("skeletonBakeoff.surfaces.flsTable.colUtilization"),
      width: "w-[120px]",
    },
    {
      key: "autoRenew",
      label: tb("skeletonBakeoff.surfaces.flsTable.colAutoRenew"),
      width: "w-[100px]",
    },
  ];

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="surface-fls-table">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">
            {tb("skeletonBakeoff.surfaces.flsTable.title")}
          </CardTitle>
          <p className="text-xs text-nx-ink-3">
            {tb("skeletonBakeoff.surfaces.flsTable.subtitle")}
          </p>
        </div>
        <Badge variant="neutral" className="max-w-full gap-1.5 whitespace-normal text-start">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-warning" aria-hidden="true" />
          <span>{tb("skeletonBakeoff.surfaces.flsTable.maskedNote")}</span>
        </Badge>
      </CardHeader>

      <CardContent>
        <BakeoffStateFrame
          state={state}
          emptyTitle={tb("skeletonBakeoff.surfaces.flsTable.emptyTitle")}
          errorTitle={tb("skeletonBakeoff.surfaces.flsTable.errorTitle")}
          retryLabel={tb("skeletonBakeoff.surfaces.flsTable.retry")}
          refreshingLabel={tb("skeletonBakeoff.surfaces.flsTable.refreshingPill")}
          onRetry={onRetry}
        >
          <LoadingRegion
            loading={isLoading}
            label={tb("skeletonBakeoff.surfaces.flsTable.loadingLabel")}
            testId="fls-table-region"
          >
            <div className="overflow-hidden rounded-nx-md border border-nx-line">
              <div className="hidden overflow-x-auto md:block">
                <Table className="table-fixed">
                  <TableHeader>
                    <TableRow className="bg-nx-raised hover:bg-nx-raised">
                      <TableHead className="w-11 text-center">
                        <Checkbox aria-label={tb("table.selectAll")} disabled={isLoading} />
                      </TableHead>
                      {columns.map((col) => (
                        <TableHead key={col.key} className={col.width}>
                          {col.label}
                        </TableHead>
                      ))}
                      <TableHead className="w-20 text-end">
                        {tb("skeletonBakeoff.surfaces.flsTable.colActions")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {CONTRACT_TABLE_FIXTURES.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className={cn("text-center", cellClass)}>
                          {isLoading ? (
                            <BakeoffSkeleton
                              {...skProps}
                              shape="block"
                              className="mx-auto h-4 w-4 rounded-nx-sm"
                            />
                          ) : (
                            <Checkbox
                              aria-label={pickFixtureText(row.clubEn, row.clubAr, language)}
                            />
                          )}
                        </TableCell>
                        <TableCell className={cellClass}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="text" className="w-36" />
                          ) : (
                            <span className="block truncate text-sm font-medium text-nx-ink">
                              {pickFixtureText(row.clubEn, row.clubAr, language)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className={cellClass}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="text" className="w-28" />
                          ) : (
                            <span className="block truncate text-sm text-nx-ink-2">
                              {pickFixtureText(row.packageEn, row.packageAr, language)}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className={cellClass}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="chip" className="w-16" />
                          ) : (
                            <Badge variant={row.status === "Active" ? "success" : "warning"}>
                              {pickFixtureText(row.status, row.statusAr, language)}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className={cn("tabular-nums", cellClass)}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="text" className="w-24" />
                          ) : (
                            <bdi dir="ltr" className="text-sm font-medium text-nx-ink">
                              SAR {row.amountSar.toLocaleString(intlLocale)}
                            </bdi>
                          )}
                        </TableCell>
                        <TableCell className={cn("tabular-nums", cellClass)}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="text" className="w-20" />
                          ) : (
                            <bdi dir="ltr" className="text-xs text-nx-ink-2">
                              {row.renewalDate}
                            </bdi>
                          )}
                        </TableCell>
                        <TableCell className={cellClass}>
                          {isLoading ? (
                            <BakeoffSkeleton
                              {...skProps}
                              shape="block"
                              className="h-2.5 w-20 rounded-full"
                            />
                          ) : (
                            <div className="flex items-center gap-2">
                              <Progress value={row.utilizationPct} className="h-2 w-16" />
                              <span className="text-xs tabular-nums text-nx-ink-2">
                                {row.utilizationPct}%
                              </span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className={cellClass}>
                          {isLoading ? (
                            <BakeoffSkeleton {...skProps} shape="chip" className="w-12" />
                          ) : (
                            <span className="text-xs text-nx-ink-2">
                              {row.autoRenew ? "Yes" : "No"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className={cn("text-end", cellClass)}>
                          {isLoading ? (
                            <BakeoffSkeleton
                              {...skProps}
                              shape="block"
                              className="ms-auto h-7 w-7 rounded-nx-md"
                            />
                          ) : (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              aria-label={tb("skeletonBakeoff.surfaces.flsTable.colActions")}
                            >
                              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="space-y-2 p-3 md:hidden">
                {CONTRACT_TABLE_FIXTURES.slice(0, 3).map((row) => (
                  <div
                    key={row.id}
                    className="rounded-nx-md border border-nx-line bg-nx-raised p-3"
                  >
                    {isLoading ? (
                      <div className="space-y-2">
                        <BakeoffSkeleton {...skProps} shape="text" className="w-2/3" />
                        <BakeoffSkeleton {...skProps} shape="text" className="w-1/2" />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-nx-ink">
                          {pickFixtureText(row.clubEn, row.clubAr, language)}
                        </span>
                        <bdi dir="ltr" className="text-xs font-semibold tabular-nums text-nx-ink">
                          SAR {row.amountSar.toLocaleString(intlLocale)}
                        </bdi>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-nx-line bg-nx-surface px-4 py-2.5">
                {isLoading ? (
                  <BakeoffSkeleton {...skProps} shape="text" className="h-4 w-28" />
                ) : (
                  <span className="text-xs font-medium tabular-nums text-nx-ink-2">
                    {tb("skeletonBakeoff.surfaces.flsTable.footerSummary")}
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={isLoading}>
                    1
                  </Button>
                  <Button type="button" size="sm" variant="ghost" disabled={isLoading}>
                    2
                  </Button>
                </div>
              </div>
            </div>
          </LoadingRegion>
        </BakeoffStateFrame>
      </CardContent>
    </Card>
  );
}
