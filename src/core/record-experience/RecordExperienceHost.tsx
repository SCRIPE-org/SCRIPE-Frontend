"use client";

/**
 * RecordExperienceHost — Table-Independent Adaptive Record Presentation Host (`SCRIPE-820`).
 *
 * Reusable across DataGrid, Kanban, Calendar, CardGrid, Dashboards, Search, and Embedded CRUD:
 *  - Measures live host container width (`ResizeObserver` + viewport fallback) and resolves the
 *    effective View or Edit presentation via the binding 4-tier Amendment A resolver.
 *  - Renders all 5 presentation hosts cleanly:
 *      1. `side_sheet`   — Canonical `@core/ui/detail-sheet` (`side="end"`, zero-blur scrim)
 *      2. `split_view`   — Non-stacking desktop side-by-side master/detail (`< minSplitWidth` falls
 *                          back cleanly to `side_sheet`/`full_page` WITHOUT mutating stored prefs!)
 *      3. `dialog`       — Canonical `@core/ui/dialog` (`overlayScrimClasses`, zero blur)
 *      4. `expanded_row` — Accessible inline disclosure panel (falls back cleanly on narrow widths)
 *      5. `full_page`    — Invokes canonical `[id]` route handoff preserving return context
 *  - Restores focus cleanly to `returnFocusRef` when overlays close.
 *  - Supports explicit dirty-form host transfer (`Side sheet -> Full page`) ONLY during active edit
 *    sessions preserving unsaved work (`Amendment A:9`), NEVER as a routine view switcher.
 */

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Info, X } from "lucide-react";
import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import {
  resolveRecordEditPresentation,
  resolveRecordViewPresentation,
} from "./record-presentation-preferences";
import type {
  RecordDisplayPreferencesState,
  RecordEditMode,
  RecordExperienceCapability,
  RecordViewMode,
  ResolvedRecordPresentation,
} from "./types";
import styles from "./record-experience.module.css";

export type RecordHostIntent = "view" | "edit";

export interface RecordExperienceHostProps<TRecord> {
  /** Collection/list surface (DataGrid, Kanban, Calendar, CardGrid, Search results). */
  collection: React.ReactNode;
  /** Currently open record (or `null` when no record is open). */
  activeRecord: TRecord | null;
  /** Stable identifier of the active record. */
  activeRecordId?: string | null;
  /** Human-readable title for overlay accessibility (`SheetTitle`/`DialogTitle`). */
  activeRecordTitle?: string;
  /** Whether the active host session is viewing or editing the record. */
  intent: RecordHostIntent;
  /** Domain capability declaration (allowlists, domain defaults, min widths, canonical route). */
  capability: RecordExperienceCapability;
  /** Active scoped preferences state (`global` + `registries`). */
  preferences: RecordDisplayPreferencesState;
  /** Explicit container width override (primarily for deterministic responsive tests). */
  containerWidthOverride?: number;
  /** True when entered via direct canonical `[id]` route. */
  isCanonicalDeepLink?: boolean;
  /** Current overlay nesting depth (default `0`; `>= 2` escalates to `full_page`). */
  overlayDepth?: number;
  /** Close handler (may be intercepted by dirty-form guard before clearing `activeRecord`). */
  onRequestClose: () => void;
  /** Called when resolved host is `full_page` (or overlay depth escalates to `full_page`). */
  onNavigateFullPage?: (record: TRecord, href: string | null) => void;
  /**
   * Optional explicit dirty-form host transfer callback (`Amendment A:9`):
   * rendered ONLY when `intent === "edit"` inside a `side_sheet` or `dialog` so users can
   * expand an in-progress form to full page without losing unsaved values.
   */
  onTransferEditToFullPage?: (record: TRecord) => void;
  /** Trigger element ref to restore focus to upon closing overlay hosts. */
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  /** Renders the detail or edit form body inside the resolved host. */
  renderRecordContent: (ctx: {
    record: TRecord;
    intent: RecordHostIntent;
    resolved: ResolvedRecordPresentation<RecordViewMode | RecordEditMode>;
  }) => React.ReactNode;
  /** Optional footer slot (e.g., docked Save / Cancel controls for edit mode). */
  renderRecordFooter?: (ctx: {
    record: TRecord;
    intent: RecordHostIntent;
    resolved: ResolvedRecordPresentation<RecordViewMode | RecordEditMode>;
  }) => React.ReactNode;
  className?: string;
}

export function RecordExperienceHost<TRecord>({
  collection,
  activeRecord,
  activeRecordId,
  activeRecordTitle,
  intent,
  capability,
  preferences,
  containerWidthOverride,
  isCanonicalDeepLink = false,
  overlayDepth = 0,
  onRequestClose,
  onNavigateFullPage,
  onTransferEditToFullPage,
  returnFocusRef,
  renderRecordContent,
  renderRecordFooter,
  className,
}: RecordExperienceHostProps<TRecord>) {
  const { t, direction } = useI18n();
  const hostRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(() =>
    typeof window === "undefined" ? 1440 : window.innerWidth,
  );
  const lastDispatchedFullPageRef = useRef<{
    recordRef: TRecord;
    recordId: string | null;
    intent: RecordHostIntent;
    mode: RecordViewMode | RecordEditMode;
  } | null>(null);
  const prevOpenModeRef = useRef<RecordViewMode | RecordEditMode | null>(null);

  useEffect(() => {
    if (typeof containerWidthOverride === "number") return;
    const node = hostRef.current;
    if (!node || typeof ResizeObserver === "undefined") {
      if (typeof window === "undefined") return;
      const onResize = () => setMeasuredWidth(window.innerWidth);
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (typeof width === "number" && width > 0) {
        setMeasuredWidth(Math.round(width));
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [containerWidthOverride]);

  const effectiveWidth =
    typeof containerWidthOverride === "number" ? containerWidthOverride : measuredWidth;

  const resolved: ResolvedRecordPresentation<RecordViewMode | RecordEditMode> =
    intent === "edit"
      ? resolveRecordEditPresentation({
          capability,
          preferences,
          containerWidth: effectiveWidth,
          isCanonicalDeepLink,
          overlayDepth,
        })
      : resolveRecordViewPresentation({
          capability,
          preferences,
          containerWidth: effectiveWidth,
          isCanonicalDeepLink,
          overlayDepth,
        });

  const canonicalHref =
    activeRecordId && capability.getCanonicalHref
      ? capability.getCanonicalHref(activeRecordId)
      : null;

  // Dispatch full-page route handoff once per distinct record+intent activation when full_page is resolved
  useEffect(() => {
    if (!activeRecord || resolved.mode !== "full_page" || !onNavigateFullPage) {
      lastDispatchedFullPageRef.current = null;
      return;
    }
    const prev = lastDispatchedFullPageRef.current;
    const normalizedId = activeRecordId ?? null;
    const isSameRecord =
      prev !== null &&
      prev.intent === intent &&
      prev.mode === resolved.mode &&
      (normalizedId !== null ? prev.recordId === normalizedId : prev.recordRef === activeRecord);
    if (isSameRecord) return;
    lastDispatchedFullPageRef.current = {
      recordRef: activeRecord,
      recordId: normalizedId,
      intent,
      mode: resolved.mode,
    };
    onNavigateFullPage(activeRecord, canonicalHref);
  }, [activeRecord, activeRecordId, intent, resolved.mode, onNavigateFullPage, canonicalHref]);

  // Restore focus to trigger when inline Split View or Expanded Row closes cleanly
  useEffect(() => {
    const prevMode = prevOpenModeRef.current;
    prevOpenModeRef.current = activeRecord ? resolved.mode : null;
    if (!activeRecord && (prevMode === "split_view" || prevMode === "expanded_row")) {
      returnFocusRef?.current?.focus();
    }
  }, [activeRecord, resolved.mode, returnFocusRef]);

  const title = activeRecordTitle ?? t("recordExperience.host.recordDetailsTitle");
  const showEditHostTransfer =
    intent === "edit" &&
    Boolean(onTransferEditToFullPage) &&
    (resolved.mode === "side_sheet" || resolved.mode === "dialog") &&
    capability.allowedEditModes.includes("full_page");

  const fallbackBanner =
    resolved.didFallback && resolved.fallbackReason === "narrow_container_split" ? (
      <output data-testid="record-host-fallback-notice" className={styles.fallbackNotice}>
        <Info className="h-4 w-4 shrink-0 text-nx-accent" aria-hidden="true" />
        <span>{t("recordExperience.host.narrowSplitFallbackNotice")}</span>
      </output>
    ) : null;

  const contentNode = activeRecord
    ? renderRecordContent({ record: activeRecord, intent, resolved })
    : null;
  const footerNode =
    activeRecord && renderRecordFooter
      ? renderRecordFooter({ record: activeRecord, intent, resolved })
      : null;

  return (
    <div
      ref={hostRef}
      dir={direction}
      data-testid="record-experience-host"
      data-registry-key={capability.registryKey}
      data-resolved-mode={resolved.mode}
      data-resolved-source={resolved.source}
      data-did-fallback={resolved.didFallback ? "true" : "false"}
      className={cn(styles.hostRoot, className)}
    >
      {/* 1. Collection Surface + Non-Stacking Desktop Split View (collection NEVER unmounts across open/close) */}
      <div
        data-testid={
          activeRecord && resolved.mode === "split_view" ? "record-host-split-view" : undefined
        }
        className={cn(
          activeRecord && resolved.mode === "split_view" ? styles.splitContainer : "min-w-0 w-full",
        )}
      >
        <div className={styles.splitCollectionPane}>{collection}</div>
        {activeRecord && resolved.mode === "split_view" && (
          <aside
            aria-label={title}
            data-testid="record-host-split-pane"
            className={styles.splitDetailPane}
          >
            <div className={styles.splitDetailHeader}>
              <h2 className="m-0 min-w-0 truncate text-sm font-semibold text-nx-ink">
                <bdi>{title}</bdi>
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("common.close")}
                data-testid="record-host-split-close"
                onClick={onRequestClose}
                className={cn("h-8 w-8 shrink-0", styles.controlBtn)}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
            <div className={styles.splitDetailBody}>{contentNode}</div>
            {footerNode && <div className={styles.dockedFormFooter}>{footerNode}</div>}
          </aside>
        )}
      </div>

      {/* 2. Inline Expanded Row Disclosure */}
      {activeRecord && resolved.mode === "expanded_row" && (
        <section
          aria-label={title}
          data-testid="record-host-expanded-row"
          className={styles.expandedRowPanel}
        >
          <div className={styles.expandedRowHeader}>
            <h2 className="m-0 text-sm font-semibold text-nx-ink">
              <bdi>{title}</bdi>
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("common.close")}
              data-testid="record-host-expanded-close"
              onClick={onRequestClose}
              className={cn("h-8 w-8 shrink-0", styles.controlBtn)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
          {contentNode}
          {footerNode && <div className={styles.dockedFormFooter}>{footerNode}</div>}
        </section>
      )}

      {/* 3. Side Sheet (Canonical DetailSheet, logical side="end", zero-blur scrim) */}
      {activeRecord && resolved.mode === "side_sheet" && (
        <DetailSheet
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onRequestClose();
          }}
          title={title}
          width="lg"
          side="end"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
          className="rounded-none sm:rounded-s-nx-lg"
        >
          <DetailSheetHeader className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="m-0 truncate text-base font-semibold text-nx-ink">
                <bdi>{title}</bdi>
              </h2>
            </div>
            {showEditHostTransfer && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="record-edit-transfer-full-page"
                onClick={() => onTransferEditToFullPage?.(activeRecord)}
                className={styles.controlBtn}
              >
                <span>{t("recordExperience.host.continueInFullPage")}</span>
                <ArrowUpRight className="ms-1.5 h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
              </Button>
            )}
          </DetailSheetHeader>

          <DetailSheetBody className="space-y-4">
            {fallbackBanner}
            <div data-testid="record-host-side-sheet-body">{contentNode}</div>
          </DetailSheetBody>

          {footerNode && <DetailSheetFooter>{footerNode}</DetailSheetFooter>}
        </DetailSheet>
      )}

      {/* 4. Focused Dialog */}
      {activeRecord && resolved.mode === "dialog" && (
        <Dialog
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) onRequestClose();
          }}
        >
          <DialogContent
            data-testid="record-host-dialog"
            onCloseAutoFocus={(event) => {
              if (returnFocusRef?.current) {
                event.preventDefault();
                returnFocusRef.current.focus();
              }
            }}
            className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
          >
            <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-nx-line px-6 py-4">
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate">
                  <bdi>{title}</bdi>
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {t("recordExperience.host.dialogDescription")}
                </DialogDescription>
              </div>
              {showEditHostTransfer && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid="record-edit-transfer-full-page"
                  onClick={() => onTransferEditToFullPage?.(activeRecord)}
                  className={styles.controlBtn}
                >
                  <span>{t("recordExperience.host.continueInFullPage")}</span>
                  <ArrowUpRight
                    className="ms-1.5 h-3.5 w-3.5 rtl:-scale-x-100"
                    aria-hidden="true"
                  />
                </Button>
              )}
            </DialogHeader>
            <div className={cn("p-6", styles.formScrollContainer)}>{contentNode}</div>
            {footerNode && (
              <DialogFooter className="border-t border-nx-line px-6 py-3">
                {footerNode}
              </DialogFooter>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* 5. Inline Full-Page Host Fallback (when no external router handoff callback is wired) */}
      {activeRecord && resolved.mode === "full_page" && !onNavigateFullPage && (
        <section
          aria-label={title}
          data-testid="record-host-full-page"
          className="mt-4 rounded-nx-lg border border-nx-line bg-nx-surface p-4"
        >
          {contentNode}
          {footerNode && <div className={styles.dockedFormFooter}>{footerNode}</div>}
        </section>
      )}
    </div>
  );
}
