/**
 * Permission Module Accordion Component
 *
 * Renders the backend-driven Module → Category → Permissions hierarchy.
 * ZERO client-side grouping — tree comes directly from the API.
 *
 * Backend endpoint: GET /permissions/grouped
 * Returns: PermissionModuleGroup[] (Module → categories: PermissionCategoryGroup[])
 */
"use client";

import { Badge } from "@core/ui/badge";
import { Layers, Key } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@core/ui/accordion";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";
import type { PermissionModuleGroup } from "../../domain/entities/Permission";

interface PermissionCategoryAccordionProps {
  groups: PermissionModuleGroup[];
  /** Expand all module categories initially (e.g. while search/category filters are active). */
  defaultExpandAll?: boolean;
}

/**
 * Presentation UI component rendering the permission category accordion.
 * Collapses categories after the first category by default to keep initial DOM light and calm.
 */
export function PermissionCategoryAccordion({
  groups,
  defaultExpandAll = false,
}: PermissionCategoryAccordionProps) {
  const { t, language } = useI18n();

  return (
    <div className="space-y-4">
      {groups.map((moduleGroup, moduleIndex) => {
        const defaultExpandedValues = defaultExpandAll
          ? moduleGroup.categories.map((c) => `${moduleGroup.module}:${c.category}`)
          : moduleIndex === 0 && moduleGroup.categories.length > 0
            ? [`${moduleGroup.module}:${moduleGroup.categories[0].category}`]
            : [];

        return (
          <div
            key={moduleGroup.module}
            className="overflow-hidden rounded-nx-lg border border-nx-line bg-nx-surface"
          >
            {/* ── Module Header ── */}
            <div className="flex items-center gap-2.5 border-b border-nx-line bg-nx-raised px-4 py-3">
              <Layers className="h-4 w-4 text-nx-accent" aria-hidden="true" />
              <span className="text-sm font-semibold text-nx-ink">{moduleGroup.module}</span>
              <Badge
                variant="outline"
                className="ms-auto border-nx-line bg-nx-surface text-xs tabular-nums text-nx-ink-2"
              >
                {moduleGroup.categories.reduce((sum, cat) => sum + cat.permissions.length, 0)}
              </Badge>
            </div>

            {/* ── Category Accordions within Module ── */}
            <Accordion type="multiple" className="w-full" defaultValue={defaultExpandedValues}>
              {moduleGroup.categories.map((categoryGroup) => (
                <AccordionItem
                  key={categoryGroup.category}
                  value={`${moduleGroup.module}:${categoryGroup.category}`}
                  className="border-b border-nx-line last:border-b-0"
                >
                  <AccordionTrigger className="px-4 py-3 hover:bg-nx-hover hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Key className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
                      <span className="text-sm font-medium text-nx-ink">
                        {categoryGroup.category}
                      </span>
                      <Badge
                        variant="outline"
                        className="ms-1 border-nx-line bg-nx-raised text-xs tabular-nums text-nx-ink-2"
                      >
                        {categoryGroup.permissions.length}
                      </Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="px-0 pb-0 pt-0">
                    <div className="overflow-x-auto border-t border-nx-line">
                      <Table>
                        <TableHeader className="bg-nx-raised">
                          <TableRow className="border-b border-nx-line hover:bg-transparent">
                            <TableHead className="text-nx-ink-2">{t("permission.name")}</TableHead>
                            <TableHead className="text-nx-ink-2">{t("permission.code")}</TableHead>
                            <TableHead className="text-nx-ink-2">
                              {t("permission.resource")}
                            </TableHead>
                            <TableHead className="text-nx-ink-2">
                              {t("permission.action")}
                            </TableHead>
                            <TableHead className="text-nx-ink-2">
                              {t("permission.descriptionCol")}
                            </TableHead>
                            <TableHead className="text-nx-ink-2">{t("permission.scope")}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {categoryGroup.permissions.map((permission) => (
                            <TableRow
                              key={permission.id}
                              className="border-b border-nx-line last:border-b-0 hover:bg-nx-hover"
                            >
                              <TableCell className="text-sm font-medium text-nx-ink">
                                {permission.getLocalizedName(language)}
                              </TableCell>
                              <TableCell>
                                <code
                                  dir="ltr"
                                  className="inline-block w-fit whitespace-nowrap font-mono text-xs text-nx-ink-3"
                                >
                                  {permission.code}
                                </code>
                              </TableCell>
                              <TableCell className="text-sm text-nx-ink-2">
                                {permission.resource}
                              </TableCell>
                              <TableCell className="text-sm text-nx-ink-2">
                                {permission.action}
                              </TableCell>
                              <TableCell className="max-w-xs truncate text-sm text-nx-ink-2">
                                {permission.getLocalizedDescription(language) || "—"}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className="whitespace-nowrap border-nx-line bg-nx-raised text-xs text-nx-ink-2"
                                >
                                  {permission.defaultScope}
                                </Badge>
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
        );
      })}
    </div>
  );
}
