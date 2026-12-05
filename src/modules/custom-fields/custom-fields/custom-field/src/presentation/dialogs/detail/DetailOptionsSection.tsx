import React from "react";
import { ListFilter } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";

/**
 * Documentation for module export
 */
export interface DetailOptionsSectionProps {
  optionsList: Array<{ en: string; ar: string }>;
}

/**
 * Documentation for DetailOptionsSection
 */
export function DetailOptionsSection({
  optionsList,
}: DetailOptionsSectionProps): React.ReactElement {
  const { t } = useI18n();

  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-xs font-semibold text-nx-ink-2">
        <ListFilter className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
        {t("customField.details.sections.options", {
          count: optionsList.length,
        })}
      </h3>
      {optionsList.length === 0 ? (
        <div className="rounded-nx-md border border-dashed border-nx-line p-4 text-center text-xs text-nx-ink-3">
          {t("customField.details.optionsTable.empty")}
        </div>
      ) : (
        <div className="overflow-hidden rounded-nx-md border border-nx-line bg-nx-surface">
          <Table>
            <TableHeader sticky>
              <TableRow className="bg-nx-raised hover:bg-nx-raised">
                <TableHead variant="numeric" className="w-12 text-center">
                  {t("customField.details.optionsTable.index")}
                </TableHead>
                <TableHead>{t("customField.details.optionsTable.labelEn")}</TableHead>
                <TableHead>{t("customField.details.optionsTable.labelAr")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {optionsList.map((row, idx) => (
                <TableRow key={idx}>
                  <TableCell variant="numeric" className="text-center text-xs text-nx-ink-3">
                    {idx + 1}
                  </TableCell>
                  <TableCell className="text-sm font-medium text-nx-ink">{row.en || "—"}</TableCell>
                  <TableCell className="text-sm text-nx-ink-2">
                    {row.ar || <span className="text-nx-ink-3">—</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
