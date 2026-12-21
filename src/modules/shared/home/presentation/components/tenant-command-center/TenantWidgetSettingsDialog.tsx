"use client";

import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@core/ui/dialog";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  TenantOverviewWidgetItem,
  TenantWidgetColSpan,
  TenantWidgetDefinition,
} from "./tenantCustomizationTypes";
import { getWidgetDefinition, clampColSpan } from "./tenantWidgetRegistry";

interface TenantWidgetSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  widgetItem: TenantOverviewWidgetItem | null;
  onSave: (
    widgetInstanceId: string,
    updates: {
      customTitle?: string;
      colSpan: TenantWidgetColSpan;
      settings?: Record<string, unknown>;
    },
  ) => void;
}

const AVAILABLE_SPANS: { span: TenantWidgetColSpan; labelKey: string; defaultLabel: string }[] = [
  { span: 3, labelKey: "tenantCommandCenter.settings.spanQuarter", defaultLabel: "1/4 Width" },
  { span: 4, labelKey: "tenantCommandCenter.settings.spanThird", defaultLabel: "1/3 Width" },
  { span: 6, labelKey: "tenantCommandCenter.settings.spanHalf", defaultLabel: "1/2 Width" },
  { span: 8, labelKey: "tenantCommandCenter.settings.spanTwoThirds", defaultLabel: "2/3 Width" },
  { span: 12, labelKey: "tenantCommandCenter.settings.spanFull", defaultLabel: "Full Width" },
];

type AllowedChartType = "area" | "bar" | "line";

const CHART_TYPE_OPTIONS: { value: AllowedChartType; labelKey: string; defaultLabel: string }[] = [
  { value: "area", labelKey: "tenantCommandCenter.settings.chartTypeArea", defaultLabel: "Area" },
  { value: "bar", labelKey: "tenantCommandCenter.settings.chartTypeBar", defaultLabel: "Bar" },
  { value: "line", labelKey: "tenantCommandCenter.settings.chartTypeLine", defaultLabel: "Line" },
];

function resolveInitialChartType(settings?: Record<string, unknown>): AllowedChartType {
  const raw =
    typeof settings?.chartType === "string" ? settings.chartType.trim().toLowerCase() : "";
  if (raw === "area" || raw === "bar" || raw === "line") {
    return raw;
  }
  return "bar";
}

function WidgetSettingsForm({
  widgetItem,
  definition,
  onSave,
  onClose,
}: {
  widgetItem: TenantOverviewWidgetItem;
  definition: TenantWidgetDefinition;
  onSave: TenantWidgetSettingsDialogProps["onSave"];
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [customTitle, setCustomTitle] = useState(widgetItem.customTitle || "");
  const [colSpan, setColSpan] = useState<TenantWidgetColSpan>(widgetItem.colSpan);
  const [chartType, setChartType] = useState<AllowedChartType>(() =>
    resolveInitialChartType(widgetItem.settings),
  );

  const handleApply = () => {
    const finalSpan = clampColSpan(widgetItem.widgetId, colSpan);
    let nextSettings: Record<string, unknown> | undefined;
    if (definition.supportsChartType) {
      nextSettings = { ...widgetItem.settings, chartType };
      delete nextSettings.itemLimit;
    }
    onSave(widgetItem.id, {
      customTitle: customTitle.trim() ? customTitle.trim() : undefined,
      colSpan: finalSpan,
      ...(nextSettings ? { settings: nextSettings } : {}),
    });
    onClose();
  };

  const defaultTitle = t(definition.titleKey) || definition.id;

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2">
          <DialogTitle className="text-base font-bold text-nx-ink">
            {t("tenantCommandCenter.settings.configureWidget") || "Configure Widget"}
          </DialogTitle>
          <Badge variant="outline" className="border-nx-line text-[11px] capitalize text-nx-ink-3">
            {t(`tenantCommandCenter.library.categories.${definition.category}`) ||
              definition.category}
          </Badge>
        </div>
        <p className="text-xs text-nx-ink-3">
          {t(definition.descriptionKey) ||
            "Configure presentation and grid settings for this widget."}
        </p>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* Custom Display Title */}
        <div className="space-y-1.5">
          <Label htmlFor="widget-title" className="text-xs font-semibold text-nx-ink">
            {t("tenantCommandCenter.settings.displayTitle") || "Display Title"}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="widget-title"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={defaultTitle}
              className="h-9 border-nx-line bg-nx-surface text-xs text-nx-ink"
            />
            {customTitle && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCustomTitle("")}
                className="h-9 text-xs text-nx-ink-3 hover:text-nx-ink"
              >
                {t("tenantCommandCenter.settings.resetTitle") || "Reset"}
              </Button>
            )}
          </div>
          <p className="text-[11px] text-nx-ink-3">
            {t("tenantCommandCenter.settings.titleHelp") || "Leave blank to use the default title."}
          </p>
        </div>

        {/* Column Span Width */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-nx-ink">
            {t("tenantCommandCenter.settings.columnWidth") || "Grid Width"}
          </Label>
          <fieldset className="grid grid-cols-5 gap-1.5 border-0 p-0">
            <legend className="sr-only">
              {t("tenantCommandCenter.settings.columnWidth") || "Grid Width"}
            </legend>
            {AVAILABLE_SPANS.map(({ span, labelKey, defaultLabel }) => {
              const isAllowed = span >= definition.minColSpan && span <= definition.maxColSpan;
              const isSelected = colSpan === span;

              return (
                <Button
                  key={span}
                  type="button"
                  variant="ghost"
                  disabled={!isAllowed}
                  aria-pressed={isSelected}
                  onClick={() => setColSpan(span)}
                  className={`h-auto flex-col items-center justify-center rounded-nx-md border p-2 text-center transition-all ${
                    isSelected
                      ? "border-nx-accent/40 bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash"
                      : isAllowed
                        ? "border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
                        : "cursor-not-allowed border-nx-line bg-nx-raised text-nx-ink-3 opacity-50"
                  }`}
                >
                  <span className="text-xs">{t(labelKey) || defaultLabel}</span>
                  <span className="text-[11px] text-nx-ink-3">
                    {t(
                      span <= 10
                        ? "tenantCommandCenter.settings.colsCount_few"
                        : "tenantCommandCenter.settings.colsCount_many",
                      { count: span },
                    )}
                  </span>
                </Button>
              );
            })}
          </fieldset>
          <p className="text-[11px] text-nx-ink-3">
            {t("tenantCommandCenter.settings.widthHelp") ||
              "Controls how many columns this widget occupies on a 12-column desktop layout."}
          </p>
        </div>

        {/* Chart Visualization Type (supportsChartType widgets only) */}
        {definition.supportsChartType && (
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-nx-ink">
              {t("tenantCommandCenter.settings.chartType")}
            </Label>
            <fieldset className="grid grid-cols-3 gap-1.5 border-0 p-0">
              <legend className="sr-only">{t("tenantCommandCenter.settings.chartType")}</legend>
              {CHART_TYPE_OPTIONS.map((option) => {
                const isSelected = chartType === option.value;
                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant="ghost"
                    aria-pressed={isSelected}
                    onClick={() => setChartType(option.value)}
                    className={`h-9 rounded-nx-md border text-xs transition-all ${
                      isSelected
                        ? "border-nx-accent/40 bg-nx-accent-wash font-semibold text-nx-accent hover:bg-nx-accent-wash"
                        : "border-nx-line bg-nx-surface text-nx-ink hover:border-nx-line-hi hover:bg-nx-raised"
                    }`}
                  >
                    {t(option.labelKey) || option.defaultLabel}
                  </Button>
                );
              })}
            </fieldset>
            <p className="text-[11px] text-nx-ink-3">
              {t("tenantCommandCenter.settings.chartTypeHelp")}
            </p>
          </div>
        )}
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          className="border-nx-line"
        >
          {t("common.cancel") || "Cancel"}
        </Button>
        <Button type="button" size="sm" onClick={handleApply}>
          {t("common.save") || "Save Settings"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function TenantWidgetSettingsDialog({
  isOpen,
  onClose,
  widgetItem,
  onSave,
}: TenantWidgetSettingsDialogProps) {
  const definition = widgetItem ? getWidgetDefinition(widgetItem.widgetId) : undefined;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md border-nx-line bg-nx-surface text-nx-ink sm:max-w-lg">
        {widgetItem && definition ? (
          <WidgetSettingsForm
            key={widgetItem.id}
            widgetItem={widgetItem}
            definition={definition}
            onSave={onSave}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
