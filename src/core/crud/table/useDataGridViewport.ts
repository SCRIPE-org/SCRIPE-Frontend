"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import { resolvePinnedOffsets } from "./dataGridUtils";
import type { DataGridColumn } from "./types";
function computeRtlScrollDistanceFromStart(scrollLeft: number, maxScroll: number): number {
  if (maxScroll <= 0) return 0;
  // Standard modern engines (Chromium, Firefox, WebKit) emit `0` at inline-start and negative values (`-maxScroll`) as user scrolls toward inline-end in RTL.
  if (scrollLeft <= 0) {
    return Math.min(maxScroll, Math.abs(scrollLeft));
  }
  // Legacy positive-RTL engines start at `maxScroll` and decrease toward `0`.
  return Math.max(0, Math.min(maxScroll, maxScroll - scrollLeft));
}

type ViewportOptions<T> = {
  direction: string;
  enableResponsiveColumns: boolean;
  setContainerWidth: (width: number) => void;
  visibleDataColumns: DataGridColumn<T>[];
  hasSelection: boolean;
  hasExpandableRows: boolean;
  hasVisibleActions: boolean;
  stickyActions: boolean;
  hasCustomActionRenderer: boolean;
  effectiveColumnWidths: Record<string, number>;
  filteredData: readonly T[];
};
export function useDataGridViewport<TItem>({
  direction,
  enableResponsiveColumns,
  setContainerWidth,
  visibleDataColumns,
  hasSelection,
  hasExpandableRows,
  hasVisibleActions,
  stickyActions,
  hasCustomActionRenderer,
  effectiveColumnWidths,
  filteredData,
}: ViewportOptions<TItem>) {
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const headerCellRefs = useRef<Record<string, HTMLTableCellElement | null>>(Object.create(null));

  const [showStartShadow, setShowStartShadow] = useState(false);
  const [showEndShadow, setShowEndShadow] = useState(false);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);
  const [measuredWidths, setMeasuredWidths] = useState<Record<string, number>>({});
  // Compute cumulative sticky offsets for pinned columns, checkbox, expand toggle, and actions
  const pinLayout = useMemo(
    () =>
      resolvePinnedOffsets({
        visibleColumns: visibleDataColumns,
        hasSelection,
        hasExpandableRows,
        hasVisibleActions,
        stickyActions,
        hasCustomActionRenderer,
        columnWidths: effectiveColumnWidths,
        measuredWidths,
      }),
    [
      visibleDataColumns,
      hasSelection,
      hasExpandableRows,
      hasVisibleActions,
      stickyActions,
      hasCustomActionRenderer,
      effectiveColumnWidths,
      measuredWidths,
    ],
  );

  const measurePins = pinLayout.hasLeftPinned || pinLayout.hasRightPinned;
  useEffect(() => {
    const container = tableContainerRef.current;
    if (!container) return;
    const scrollable = container.querySelector<HTMLElement>(".overflow-auto");

    if (!scrollable) return;
    const updateShadows = () => {
      const { scrollLeft, scrollWidth, clientWidth } = scrollable;
      const maxScroll = Math.max(0, scrollWidth - clientWidth);
      const hasOverflow = maxScroll > 1;
      setHasHorizontalOverflow(hasOverflow);
      if (!hasOverflow) {
        setShowStartShadow(false);
        setShowEndShadow(false);
      } else {
        const scrolledFromStart =
          direction === "rtl"
            ? computeRtlScrollDistanceFromStart(scrollLeft, maxScroll)
            : scrollLeft;
        setShowStartShadow(scrolledFromStart > 1);
        setShowEndShadow(scrolledFromStart < maxScroll - 1);
      }
    };
    const measure = () => {
      if (enableResponsiveColumns) {
        const scrollerW = scrollable.clientWidth;
        const cw = scrollerW > 0 ? scrollerW : container.clientWidth;
        if (cw > 0) {
          setContainerWidth(cw);
        }
      }
      updateShadows();
      if (!measurePins) return;
      const widths: Record<string, number> = Object.create(null);
      for (const col of visibleDataColumns) {
        if (col.pin !== "left" && col.pin !== "right") continue;
        const width = headerCellRefs.current[col.key]?.clientWidth;
        if (width) widths[col.key] = width;
      }
      setMeasuredWidths((previous) => {
        const changed = Object.keys(widths).some((key) => widths[key] !== previous[key]);
        return changed ? { ...previous, ...widths } : previous;
      });
    };
    measure();
    scrollable.addEventListener("scroll", updateShadows, { passive: true });
    window.addEventListener("resize", measure);
    const observer =
      typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(scrollable);
    if (enableResponsiveColumns) observer?.observe(container);
    if (scrollable.firstElementChild) observer?.observe(scrollable.firstElementChild);
    // A pinned column can resize while the table's total width stays unchanged.
    if (observer && measurePins) {
      for (const { key, pin } of visibleDataColumns) {
        if (pin !== "left" && pin !== "right") continue;
        const header = headerCellRefs.current[key];
        if (header) observer.observe(header);
      }
    }
    return () => {
      scrollable.removeEventListener("scroll", updateShadows);
      window.removeEventListener("resize", measure);
      observer?.disconnect();
    };
  }, [
    direction,
    enableResponsiveColumns,
    setContainerWidth,
    visibleDataColumns,
    measurePins,
    filteredData,
    stickyActions,
    effectiveColumnWidths,
  ]);
  return {
    tableContainerRef,
    headerCellRefs,
    showStartShadow,
    showEndShadow,
    hasHorizontalOverflow,
    measuredWidths,
    pinLayout,
  };
}
