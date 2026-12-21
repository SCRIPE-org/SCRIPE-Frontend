"use client";

/**
 * Components — live style selectors for surviving workspace component skins.
 *
 * The 13 retired cosmetic skin rows (button, input, badge, avatar, form, modal,
 * tree, date picker, calendar, loading, checkbox, radio, switch) were removed
 * with SCRIPE-818 Decision #5 so shared primitives render canonically without
 * subscribing to workspace settings.
 */

import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import type { TableStyle, ToastStyle, TooltipStyle } from "@core/providers/settings-provider";
import { Toast, ToastContent, ToastProvider } from "@core/ui/enhanced-toast";
import { Choice, GroupPanel, Preview, Row, type ChoiceOption } from "../controls";
import { ROW } from "../settings-map";

// ── Small helpers ─────────────────────────────────────────────────────────

/**
 * The table sample is deliberately plain markup carrying `data-table-style`:
 * globals.css targets that attribute wherever it appears, so the SAME rules
 * that skin a real GenericTable skin this miniature. The full component is
 * what the Stage renders.
 */
function MiniTable({ style, t }: { style: TableStyle; t: (key: string) => string }) {
  return (
    <span aria-hidden data-table-style={style} className="block w-full">
      <span
        data-scripe-grid-surface=""
        className="block w-full overflow-hidden rounded-nx-sm border border-nx-line bg-nx-surface"
      >
        <table className="w-full text-[0.625rem]">
          <thead>
            <tr className="border-b border-nx-line-hi bg-nx-hover text-nx-ink-2">
              <th className="whitespace-nowrap px-2 py-2 text-start font-semibold">
                {t("settings.sampleTable.name")}
              </th>
              <th className="whitespace-nowrap px-2 py-2 text-start font-semibold">
                {t("settings.sampleTable.role")}
              </th>
            </tr>
          </thead>
          <tbody>
            {["john", "jane", "bob"].map((person) => (
              <tr key={person} className="border-b border-nx-line last:border-0">
                <td className="whitespace-nowrap px-2 py-2 text-nx-ink">
                  {t(`settings.sampleTable.data.${person}`)}
                </td>
                <td className="whitespace-nowrap px-2 py-2 text-nx-ink-3">
                  {t("settings.sampleTable.roles.user")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </span>
    </span>
  );
}

// ── Option catalogues ─────────────────────────────────────────────────────

// The five survivors. The seven retired skins still render — globals.css
// aliases each to its nearest survivor — they just stop being offered.
//
// "compact" is a real TableStyle member (types.ts) with its own CSS backing in
// globals.css [data-table-style="compact"]: it tightens row and header density
// for high-signal operational grids.
const TABLE_STYLES: TableStyle[] = ["default", "striped", "bordered", "minimal", "compact"];

const TOOLTIP_STYLES: TooltipStyle[] = [
  "default",
  "rounded",
  "sharp",
  "bubble",
  "glass",
  "neon",
  "minimal",
  "elegant",
];

const TOAST_STYLES: ToastStyle[] = ["classic", "minimal", "modern"];

// ── The group ─────────────────────────────────────────────────────────────

export function ComponentsGroup() {
  const { t } = useI18n();
  const settings = useSettings();

  const tableOptions = useMemo<ChoiceOption<TableStyle>[]>(
    () =>
      TABLE_STYLES.map((value) => ({
        value,
        label: t(`settings.tableStyle.options.${value}.title`),
        description: t(`settings.tableStyle.options.${value}.description`),
        sample: <MiniTable style={value} t={t} />,
      })),
    [t],
  );

  const tooltipOptions = useMemo<ChoiceOption<TooltipStyle>[]>(
    () =>
      TOOLTIP_STYLES.map((value) => ({
        value,
        label: t(`settings.tooltipStyle.options.${value}.name`),
        description: t(`settings.tooltipStyle.options.${value}.description`),
      })),
    [t],
  );

  const toastOptions = useMemo<ChoiceOption<ToastStyle>[]>(
    () =>
      TOAST_STYLES.map((value) => ({
        value,
        label: t(`toast.designOptions.${value}.name`),
        description: t(`toast.designOptions.${value}.description`),
        sample: (
          <Preview patch={{ toastStyle: value }} className="w-full">
            <ToastProvider>
              <Toast variant="success" design={value} className="text-[0.625rem]">
                <ToastContent
                  variant="success"
                  title={t("toast.preview.successTitle")}
                  description={t("toast.preview.successDesc")}
                  showIcon
                />
              </Toast>
            </ToastProvider>
          </Preview>
        ),
      })),
    [t],
  );

  return (
    <GroupPanel title={t("settings.tabs.components")}>
      <Row row={ROW["table-style"]}>
        <Choice
          row={ROW["table-style"]}
          value={settings.tableStyle}
          onSelect={(value) => settings.setTableStyle(value)}
          options={tableOptions}
          settingKey="tableStyle"
          gridClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-2"
        />
      </Row>

      <Row row={ROW["tooltip-style"]}>
        <Choice
          row={ROW["tooltip-style"]}
          value={settings.tooltipStyle}
          onSelect={(value) => settings.setTooltipStyle(value)}
          options={tooltipOptions}
          settingKey="tooltipStyle"
          density="chip"
        />
      </Row>

      <Row row={ROW["toast-style"]}>
        <Choice
          row={ROW["toast-style"]}
          value={settings.toastStyle}
          onSelect={(value) => settings.setToastStyle(value)}
          options={toastOptions}
          settingKey="toastStyle"
          gridClassName="sm:grid-cols-3 lg:grid-cols-3"
        />
      </Row>
    </GroupPanel>
  );
}
