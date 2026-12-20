"use client";

/**
 * ComposableRecordDetail & FormConflictBanner (`SCRIPE-820` / `V07.1 S05`).
 *
 * Implements:
 *  - Structured identity header (theme-aware `--nx-accent-wash` avatar, `<bdi dir="ltr">` code,
 *    and Binding Amendment A `<RecordActionBar>` with `<= 1` primary CTA).
 *  - KPI summary strip (`tabular-nums`, zero Arabic negative letter-spacing).
 *  - Optimistic concurrency `409` `FormConflictBanner` (`Previous / Server / Your draft` diff,
 *    bound strictly to `--nx-danger`, zero `#d45656`).
 *  - Composable information/related/documents/activity sections with:
 *      - Independent per-section states (`loading` via HTML5-valid `<div aria-busy="true"><output className="sr-only">...</output><Skeleton /></div>`,
 *        `error` with inline `Retry` leaving parent interactive, `denied`, `empty`, `ready`).
 *      - Optional section collapse, hide/restore, and accessible Up/Down reorder while keeping
 *        mandatory/permissioned sections permanently locked visible (`S05-DEC-03`).
 */

import React, { useId, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  EyeOff,
  Lock,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Skeleton } from "@core/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import { RecordActionBar } from "./RecordActionMenu";
import type {
  FormConflictSnapshot,
  RecordActionDescriptor,
  RecordSectionDescriptor,
  RecordSectionPreferences,
} from "./types";
import styles from "./record-experience.module.css";

export interface FormConflictBannerProps {
  conflict: FormConflictSnapshot;
  onReloadServer?: () => void;
  onRetryDraft?: () => void;
  className?: string;
}

export function FormConflictBanner({
  conflict,
  onReloadServer,
  onRetryDraft,
  className,
}: FormConflictBannerProps) {
  const { t } = useI18n();

  return (
    <div
      role="alert"
      data-testid="record-form-conflict-banner"
      className={cn(styles.conflictBanner, className)}
    >
      <div className={styles.conflictHeader}>
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{conflict.message ?? t("recordExperience.conflict.title")}</span>
      </div>
      <p className="m-0 text-xs text-nx-ink-2">{t("recordExperience.conflict.description")}</p>

      {conflict.diffs.length > 0 && (
        <Table className={styles.conflictTable}>
          <TableHeader>
            <TableRow className="transition-none hover:bg-transparent">
              <TableHead className="h-auto px-2 py-1.5">
                {t("recordExperience.conflict.fieldColumn")}
              </TableHead>
              <TableHead className="h-auto px-2 py-1.5">
                {t("recordExperience.conflict.previousColumn")}
              </TableHead>
              <TableHead className="h-auto px-2 py-1.5">
                {t("recordExperience.conflict.serverColumn")}
              </TableHead>
              <TableHead className="h-auto px-2 py-1.5">
                {t("recordExperience.conflict.draftColumn")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {conflict.diffs.map((row) => (
              <TableRow key={row.field}>
                <TableCell className="px-2 py-1.5 font-medium text-nx-ink">{row.label}</TableCell>
                <TableCell className="px-2 py-1.5 text-nx-ink-2">{row.previousValue}</TableCell>
                <TableCell className="px-2 py-1.5 font-medium text-nx-ink">
                  {row.serverValue}
                </TableCell>
                <TableCell className="px-2 py-1.5 font-medium text-nx-accent">
                  {row.draftValue}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {onReloadServer && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="record-conflict-reload-btn"
            onClick={onReloadServer}
            className={styles.controlBtn}
          >
            <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("recordExperience.conflict.reloadServer")}</span>
          </Button>
        )}
        {onRetryDraft && (
          <Button
            type="button"
            size="sm"
            data-testid="record-conflict-retry-btn"
            onClick={onRetryDraft}
            className={cn(styles.controlBtn, styles.primaryCta)}
          >
            <span>{t("recordExperience.conflict.retryWithDraft")}</span>
          </Button>
        )}
      </div>
    </div>
  );
}

export interface RecordMetricItem {
  id: string;
  label: string;
  value: string;
  /** Wrap technical codes/currency/dates in `<bdi dir="ltr">` for Arabic RTL safety. */
  isLtrToken?: boolean;
}

export interface ComposableRecordDetailProps<TRecord> {
  record: TRecord;
  title: string;
  /** Stable human-readable code/ID (rendered inside `<bdi dir="ltr">` for RTL BiDi safety). */
  code?: string | null;
  subtitle?: string | null;
  avatarInitials?: string;
  statusBadge?: React.ReactNode;
  metrics?: readonly RecordMetricItem[];
  actions?: readonly RecordActionDescriptor<TRecord>[];
  sections: readonly RecordSectionDescriptor[];
  /** Optional localized tab labels keyed by stable `section.tab` ID. */
  tabLabels?: Readonly<Record<string, string>>;
  /** Optional persisted section preferences (`collapsedIds`, `hiddenOptionalIds`, `sectionOrder`, `defaultTab`). */
  initialSectionPreferences?: Partial<RecordSectionPreferences>;
  onSectionPreferencesChange?: (next: RecordSectionPreferences) => void;
  /** Optional 409 conflict snapshot displayed prominently above sections. */
  conflict?: FormConflictSnapshot | null;
  onReloadServerConflict?: () => void;
  onRetryDraftConflict?: () => void;
  className?: string;
}

export function ComposableRecordDetail<TRecord>({
  record,
  title,
  code,
  subtitle,
  avatarInitials,
  statusBadge,
  metrics = [],
  actions = [],
  sections,
  tabLabels,
  initialSectionPreferences,
  onSectionPreferencesChange,
  conflict,
  onReloadServerConflict,
  onRetryDraftConflict,
  className,
}: ComposableRecordDetailProps<TRecord>) {
  const { t, direction } = useI18n();
  const instanceId = useId();

  const [prefs, setPrefs] = useState<RecordSectionPreferences>(() => ({
    collapsedIds: initialSectionPreferences?.collapsedIds ?? [],
    hiddenOptionalIds: initialSectionPreferences?.hiddenOptionalIds ?? [],
    sectionOrder: initialSectionPreferences?.sectionOrder ?? sections.map((s) => s.id),
    defaultTab: initialSectionPreferences?.defaultTab,
  }));

  const updatePrefs = (updater: (prev: RecordSectionPreferences) => RecordSectionPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      onSectionPreferencesChange?.(next);
      return next;
    });
  };

  // Order sections respecting saved order while appending any newly introduced sections
  const orderMap = new Map(prefs.sectionOrder.map((id, idx) => [id, idx]));
  const orderedSections = [...sections].sort((a, b) => {
    const idxA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
    const idxB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
    return idxA - idxB;
  });

  // Mandatory sections can NEVER be hidden even if present in stale preferences
  const visibleSections = orderedSections.filter(
    (section) => section.mandatory || !prefs.hiddenOptionalIds.includes(section.id),
  );
  const hiddenCount = orderedSections.length - visibleSections.length;

  const ungroupedSections = visibleSections.filter((s) => !s.tab);
  const tabbedSections = visibleSections.filter((s) => Boolean(s.tab));
  const tabs = Array.from(
    new Set(tabbedSections.map((s) => s.tab).filter((v): v is string => Boolean(v))),
  );
  const [activeTab, setActiveTab] = useState<string>(
    () =>
      (prefs.defaultTab && tabs.includes(prefs.defaultTab) ? prefs.defaultTab : tabs[0]) ??
      "overview",
  );

  const resolveTabLabel = (tabId: string): string => {
    if (tabLabels && tabLabels[tabId]) return tabLabels[tabId];
    const customSectionLabel = tabbedSections.find((s) => s.tab === tabId && s.tabLabel)?.tabLabel;
    if (customSectionLabel) return customSectionLabel;
    switch (tabId) {
      case "overview":
        return t("recordExperience.detail.tabs.overview");
      case "related":
        return t("recordExperience.detail.tabs.related");
      case "documents":
        return t("recordExperience.detail.tabs.documents");
      case "activity":
        return t("recordExperience.detail.tabs.activity");
      default:
        return tabId;
    }
  };

  const toggleCollapse = (sectionId: string) => {
    updatePrefs((prev) => {
      const exists = prev.collapsedIds.includes(sectionId);
      return {
        ...prev,
        collapsedIds: exists
          ? prev.collapsedIds.filter((id) => id !== sectionId)
          : [...prev.collapsedIds, sectionId],
      };
    });
  };

  const hideOptionalSection = (section: RecordSectionDescriptor) => {
    if (section.mandatory) return;
    updatePrefs((prev) => ({
      ...prev,
      hiddenOptionalIds: prev.hiddenOptionalIds.includes(section.id)
        ? prev.hiddenOptionalIds
        : [...prev.hiddenOptionalIds, section.id],
    }));
  };

  const restoreHiddenSections = () => {
    updatePrefs((prev) => ({ ...prev, hiddenOptionalIds: [] }));
  };

  const moveSection = (sectionId: string, delta: -1 | 1, visibleSiblingIds: readonly string[]) => {
    const siblingIdx = visibleSiblingIds.indexOf(sectionId);
    const neighborId = visibleSiblingIds[siblingIdx + delta];
    if (siblingIdx < 0 || !neighborId) return;

    updatePrefs((prev) => {
      const currentIds = orderedSections.map((s) => s.id);
      const fromIdx = currentIds.indexOf(sectionId);
      const toIdx = currentIds.indexOf(neighborId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const reordered = [...currentIds];
      [reordered[fromIdx], reordered[toIdx]] = [reordered[toIdx], reordered[fromIdx]];
      return { ...prev, sectionOrder: reordered };
    });
  };

  const renderSectionCard = (
    section: RecordSectionDescriptor,
    index: number,
    visibleSiblingIds: readonly string[],
  ) => {
    const total = visibleSiblingIds.length;
    const isCollapsed = prefs.collapsedIds.includes(section.id);
    const titleId = `${instanceId}-section-title-${section.id}`;
    const bodyId = `${instanceId}-section-body-${section.id}`;

    return (
      <section
        key={section.id}
        aria-labelledby={titleId}
        data-testid={`record-section-${section.id}`}
        data-section-status={section.status}
        data-mandatory={section.mandatory ? "true" : "false"}
        className={styles.sectionCard}
      >
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleGroup}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-expanded={!isCollapsed}
              aria-controls={bodyId}
              aria-label={t("recordExperience.detail.toggleSection", { title: section.title })}
              data-testid={`record-section-toggle-${section.id}`}
              onClick={() => toggleCollapse(section.id)}
              className="h-7 w-7 shrink-0"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
            <h3 id={titleId} className={styles.sectionTitle}>
              {section.title}
            </h3>
            {section.mandatory && (
              <span
                title={t("recordExperience.detail.mandatorySection")}
                className="inline-flex items-center text-nx-ink-3"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sr-only">{t("recordExperience.detail.mandatorySection")}</span>
              </span>
            )}
          </div>

          {!section.mandatory && (
            <div className={styles.sectionControls}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === 0}
                aria-label={t("recordExperience.detail.moveSectionUp", { title: section.title })}
                data-testid={`record-section-up-${section.id}`}
                onClick={() => moveSection(section.id, -1, visibleSiblingIds)}
                className="h-7 w-7"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={index === total - 1}
                aria-label={t("recordExperience.detail.moveSectionDown", { title: section.title })}
                data-testid={`record-section-down-${section.id}`}
                onClick={() => moveSection(section.id, 1, visibleSiblingIds)}
                className="h-7 w-7"
              >
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("recordExperience.detail.hideSection", { title: section.title })}
                data-testid={`record-section-hide-${section.id}`}
                onClick={() => hideOptionalSection(section)}
                className="h-7 w-7"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>

        {!isCollapsed && (
          <div id={bodyId} className={styles.sectionBody}>
            {section.status === "loading" ? (
              <div aria-busy="true" data-testid={`record-section-loading-${section.id}`}>
                <output className="sr-only">{t("common.loading")}</output>
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ) : section.status === "error" ? (
              <div
                role="alert"
                data-testid={`record-section-error-${section.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-nx-md border border-destructive/30 bg-nx-raised p-3 text-sm"
              >
                <div className="flex items-center gap-2 text-nx-danger">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{section.errorMessage ?? t("recordExperience.detail.sectionError")}</span>
                </div>
                {section.onRetry && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    data-testid={`record-section-retry-${section.id}`}
                    onClick={section.onRetry}
                    className={styles.controlBtn}
                  >
                    <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t("common.retry")}</span>
                  </Button>
                )}
              </div>
            ) : section.status === "denied" ? (
              <div data-testid={`record-section-denied-${section.id}`} className={styles.deniedBox}>
                <div className="flex items-center gap-2 font-medium text-nx-ink">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-nx-ink-2" aria-hidden="true" />
                  <span>{section.deniedMessage ?? t("recordExperience.detail.sectionDenied")}</span>
                </div>
              </div>
            ) : section.status === "empty" ? (
              <p
                data-testid={`record-section-empty-${section.id}`}
                className="m-0 text-sm text-nx-ink-2"
              >
                {section.emptyMessage ?? t("recordExperience.detail.sectionEmpty")}
              </p>
            ) : (
              section.content
            )}
          </div>
        )}
      </section>
    );
  };

  return (
    <div
      dir={direction}
      data-testid="composable-record-detail"
      className={cn(styles.detailRoot, className)}
    >
      {/* 1. Identity Header */}
      <header className={styles.identityHeader}>
        <div className={styles.identityLead}>
          {avatarInitials && (
            <span className={styles.identityAvatar} aria-hidden="true">
              {avatarInitials}
            </span>
          )}
          <div className={styles.identityCopy}>
            <div className={styles.identityTitleRow}>
              <h2 className={styles.identityTitle}>
                <bdi>{title}</bdi>
              </h2>
              {code && (
                <span className={styles.identityCode} data-testid="record-identity-code">
                  <bdi dir="ltr">{code}</bdi>
                </span>
              )}
              {statusBadge}
            </div>
            {subtitle && <p className={styles.identitySubtitle}>{subtitle}</p>}
          </div>
        </div>

        {actions.length > 0 && <RecordActionBar record={record} actions={actions} />}
      </header>

      {/* 2. Optional 409 Conflict Banner */}
      {conflict && (
        <FormConflictBanner
          conflict={conflict}
          onReloadServer={onReloadServerConflict}
          onRetryDraft={onRetryDraftConflict}
        />
      )}

      {/* 3. Summary Metrics */}
      {metrics.length > 0 && (
        <div className={styles.metricsStrip} data-testid="record-metrics-strip">
          {metrics.map((metric) => (
            <div key={metric.id} className={styles.metricCard}>
              <span className={styles.metricLabel}>{metric.label}</span>
              <strong className={styles.metricValue}>
                {metric.isLtrToken ? <bdi dir="ltr">{metric.value}</bdi> : metric.value}
              </strong>
            </div>
          ))}
        </div>
      )}

      {/* 4. Hidden Optional Sections Restore Control */}
      {hiddenCount > 0 && (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="record-restore-sections-btn"
            onClick={restoreHiddenSections}
            className={styles.controlBtn}
          >
            <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {t("recordExperience.detail.restoreHiddenSections", { count: hiddenCount })}
            </span>
          </Button>
        </div>
      )}

      {/* 5. Composable Sections (Ungrouped sections always stay visible above tabs) */}
      {tabs.length > 1 ? (
        <div className="space-y-4">
          {ungroupedSections.length > 0 && (
            <div className="space-y-4">
              {ungroupedSections.map((section, idx) =>
                renderSectionCard(
                  section,
                  idx,
                  ungroupedSections.map((s) => s.id),
                ),
              )}
            </div>
          )}
          <Tabs
            value={tabs.includes(activeTab) ? activeTab : tabs[0]}
            onValueChange={(nextTab) => {
              setActiveTab(nextTab);
              updatePrefs((prev) => ({ ...prev, defaultTab: nextTab }));
            }}
            dir={direction}
          >
            <TabsList>
              {tabs.map((tabId) => (
                <TabsTrigger key={tabId} value={tabId} data-testid={`record-tab-${tabId}`}>
                  {resolveTabLabel(tabId)}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((tabId) => {
              const tabSections = tabbedSections.filter((s) => s.tab === tabId);
              const tabSiblingIds = tabSections.map((s) => s.id);
              return (
                <TabsContent key={tabId} value={tabId} className="mt-3 space-y-4">
                  {tabSections.map((section, idx) =>
                    renderSectionCard(section, idx, tabSiblingIds),
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleSections.map((section, idx) =>
            renderSectionCard(
              section,
              idx,
              visibleSections.map((s) => s.id),
            ),
          )}
        </div>
      )}
    </div>
  );
}
