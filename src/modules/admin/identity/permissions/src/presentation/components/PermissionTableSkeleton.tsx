/**
 * Permission Table Skeleton Component
 *
 * Shimmer loading state for the permissions table.
 */
"use client";

import { Skeleton } from "@core/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@core/ui/accordion";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";

interface PermissionTableSkeletonProps {
  /** Number of category groups to show */
  groupCount?: number;
  /** Number of rows per group */
  rowsPerGroup?: number;
}

/**
 * Presentation UI component rendering the permission table skeleton.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*).
 */
export function PermissionTableSkeleton({
  groupCount = 3,
  rowsPerGroup = 4,
}: PermissionTableSkeletonProps) {
  const { t } = useI18n();

  return (
    <output aria-label={t("common.loading")} className="block space-y-4">
      <div className="overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface">
        <div className="flex items-center gap-2.5 border-b border-nx-line bg-nx-raised px-4 py-3">
          <Skeleton shape="circle" className="h-4 w-4 bg-nx-raised" />
          <Skeleton shape="text" className="w-28 bg-nx-raised" />
          <Skeleton shape="chip" className="ms-auto w-8 bg-nx-raised" />
        </div>
        <Accordion type="multiple" className="w-full" defaultValue={["skeleton-0", "skeleton-1"]}>
          {Array.from({ length: groupCount }).map((_, groupIdx) => (
            <AccordionItem
              key={`skeleton-${groupIdx}`}
              value={`skeleton-${groupIdx}`}
              className="border-b border-nx-line last:border-b-0"
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-3">
                  <Skeleton shape="circle" className="h-4 w-4 bg-nx-raised" />
                  <Skeleton shape="text" className="w-32 bg-nx-raised" />
                  <Skeleton shape="chip" className="ms-2 w-8 bg-nx-raised" />
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-0 pb-0 pt-0">
                <div className="overflow-x-auto border-t border-nx-line">
                  <Table>
                    <TableHeader className="bg-nx-raised">
                      <TableRow className="border-b border-nx-line transition-none hover:bg-transparent">
                        <TableHead className="text-nx-ink-2">{t("permission.name")}</TableHead>
                        <TableHead className="text-nx-ink-2">{t("permission.code")}</TableHead>
                        <TableHead className="text-nx-ink-2">{t("permission.resource")}</TableHead>
                        <TableHead className="text-nx-ink-2">{t("permission.action")}</TableHead>
                        <TableHead className="text-nx-ink-2">
                          {t("permission.descriptionCol")}
                        </TableHead>
                        <TableHead className="text-nx-ink-2">{t("permission.scope")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Array.from({ length: rowsPerGroup }).map((_, rowIdx) => (
                        <TableRow
                          key={rowIdx}
                          className="border-b border-nx-line transition-none last:border-b-0 hover:bg-transparent"
                        >
                          <TableCell>
                            <Skeleton shape="text" className="w-28 bg-nx-raised" />
                          </TableCell>
                          <TableCell>
                            <Skeleton shape="text" className="w-32 bg-nx-raised" />
                          </TableCell>
                          <TableCell>
                            <Skeleton shape="text" className="w-16 bg-nx-raised" />
                          </TableCell>
                          <TableCell>
                            <Skeleton shape="text" className="w-12 bg-nx-raised" />
                          </TableCell>
                          <TableCell>
                            <Skeleton shape="text" className="w-40 bg-nx-raised" />
                          </TableCell>
                          <TableCell>
                            <Skeleton shape="chip" className="bg-nx-raised" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </output>
  );
}
