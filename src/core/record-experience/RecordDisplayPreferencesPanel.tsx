"use client";

/**
 * RecordDisplayPreferencesPanel — Strict Two-Scope Preference Surface (`SCRIPE-820` / `Amendment A`).
 *
 * Enforces Founder-approved two-scope ownership separation:
 *  - `scope="global"` (`My Account / Personal Preferences / Record display`):
 *      Edits ONLY the user's global personal default (`viewMode` & independent `editMode`).
 *      Explicit `Apply` / `Cancel` (`0` writes on Cancel or mount); blocked when `isImpersonating`.
 *  - `scope="registry"` (`DataGrid / View Toolbar -> Table preferences -> Record display`):
 *      Displays the active global personal default as a read-only hint + non-mutating link to
 *      `/account/preferences#record-display` (ZERO duplicate global settings engine!).
 *      Edits ONLY this `registryKey`'s override (`Inherit` + modes inside `capability.allowed*Modes`),
 *      with explicit `Apply`, `Cancel` (`0` writes), and `Reset override` (reverts ONLY this registry
 *      back to `Inherit` without modifying global preferences or sibling tables).
 */

import React, { useState } from "react";
import Link from "@core/routing/link";
import { ArrowUpRight, RotateCcw, ShieldAlert } from "lucide-react";
import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import {
  RECORD_EDIT_MODES,
  RECORD_VIEW_MODES,
  type GlobalEditPreference,
  type GlobalRecordDisplayPreferences,
  type GlobalViewPreference,
  type RecordExperienceCapability,
  type RegistryEditOverride,
  type RegistryRecordDisplayOverride,
  type RegistryViewOverride,
} from "./types";
import styles from "./record-experience.module.css";

function useModeLabel() {
  const { t } = useI18n();
  return (mode: string): string => {
    switch (mode) {
      case "inherit":
        return t("recordExperience.modes.inherit");
      case "adaptive":
        return t("recordExperience.modes.adaptive");
      case "full_page":
        return t("recordExperience.modes.fullPage");
      case "side_sheet":
        return t("recordExperience.modes.sideSheet");
      case "split_view":
        return t("recordExperience.modes.splitView");
      case "expanded_row":
        return t("recordExperience.modes.expandedRow");
      case "dialog":
        return t("recordExperience.modes.dialog");
      default:
        return mode;
    }
  };
}

export interface GlobalRecordDisplayPreferencesPanelProps {
  scope: "global";
  globalPreferences: GlobalRecordDisplayPreferences;
  onApplyGlobal: (next: GlobalRecordDisplayPreferences) => void | boolean | Promise<void | boolean>;
  onResetGlobal?: () => void | boolean | Promise<void | boolean>;
  onCancel?: () => void;
  isImpersonating?: boolean;
  className?: string;
}

export interface RegistryRecordDisplayPreferencesPanelProps {
  scope: "registry";
  registryLabel: string;
  capability: RecordExperienceCapability;
  globalPreferences: GlobalRecordDisplayPreferences;
  registryOverride: RegistryRecordDisplayOverride;
  onApplyRegistry: (
    next: RegistryRecordDisplayOverride,
  ) => void | boolean | Promise<void | boolean>;
  onResetOverride: () => void | boolean | Promise<void | boolean>;
  onCancel?: () => void;
  isImpersonating?: boolean;
  /** Render inside a canonical `DetailSheet` (used by `DataGridToolbar > Table preferences`). */
  asSheet?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export type RecordDisplayPreferencesPanelProps =
  | GlobalRecordDisplayPreferencesPanelProps
  | RegistryRecordDisplayPreferencesPanelProps;

export function RecordDisplayPreferencesPanel(props: RecordDisplayPreferencesPanelProps) {
  const { t, direction } = useI18n();
  const getModeLabel = useModeLabel();
  const isImpersonating = Boolean(props.isImpersonating);

  // Draft values stay local until user explicitly clicks Apply (Cancel = 0 writes)
  const [draftGlobal, setDraftGlobal] = useState<GlobalRecordDisplayPreferences>(() => ({
    ...props.globalPreferences,
  }));
  const [draftRegistry, setDraftRegistry] = useState<RegistryRecordDisplayOverride>(() =>
    props.scope === "registry"
      ? { ...props.registryOverride }
      : { viewMode: "inherit", editMode: "inherit" },
  );
  const [saving, setSaving] = useState(false);

  // Keep drafts synced when authoritative props change externally
  const syncKey =
    props.scope === "global"
      ? `g:${props.globalPreferences.viewMode}:${props.globalPreferences.editMode}`
      : `r:${props.capability.registryKey}:${props.registryOverride.viewMode}:${props.registryOverride.editMode}`;
  const [lastSyncKey, setLastSyncKey] = useState(syncKey);
  if (lastSyncKey !== syncKey) {
    setLastSyncKey(syncKey);
    setDraftGlobal({ ...props.globalPreferences });
    if (props.scope === "registry") {
      setDraftRegistry({ ...props.registryOverride });
    }
  }

  if (props.scope === "global") {
    const isDirty =
      draftGlobal.viewMode !== props.globalPreferences.viewMode ||
      draftGlobal.editMode !== props.globalPreferences.editMode;
    const isDefaultGlobal =
      props.globalPreferences.viewMode === "adaptive" &&
      props.globalPreferences.editMode === "adaptive";

    return (
      <section
        id="record-display"
        dir={direction}
        data-testid="record-display-prefs-global"
        className={cn(styles.prefsCard, props.className)}
      >
        <div>
          <h3 className="m-0 text-base font-semibold text-nx-ink">
            {t("recordExperience.preferences.globalTitle")}
          </h3>
          <p className={styles.prefsHint}>{t("recordExperience.preferences.globalDescription")}</p>
        </div>

        {isImpersonating && (
          <output data-testid="record-prefs-impersonation-notice" className={styles.fallbackNotice}>
            <ShieldAlert className="h-4 w-4 shrink-0 text-nx-warning-strong" aria-hidden="true" />
            <span>{t("recordExperience.preferences.impersonationReadOnly")}</span>
          </output>
        )}

        <div className={styles.prefsFieldGrid}>
          <div className={styles.prefsField}>
            <label htmlFor="global-record-view-mode" className={styles.prefsLabel}>
              {t("recordExperience.preferences.viewModeLabel")}
            </label>
            <Select
              value={draftGlobal.viewMode}
              disabled={isImpersonating || saving}
              onValueChange={(value) =>
                setDraftGlobal((prev) => ({
                  ...prev,
                  viewMode: value as GlobalViewPreference,
                }))
              }
            >
              <SelectTrigger
                id="global-record-view-mode"
                data-testid="global-view-mode-select"
                className={styles.controlBtn}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="adaptive">{getModeLabel("adaptive")}</SelectItem>
                {RECORD_VIEW_MODES.map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {getModeLabel(mode)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className={styles.prefsField}>
            <label htmlFor="global-record-edit-mode" className={styles.prefsLabel}>
              {t("recordExperience.preferences.editModeLabel")}
            </label>
            <Select
              value={draftGlobal.editMode}
              disabled={isImpersonating || saving}
              onValueChange={(value) =>
                setDraftGlobal((prev) => ({
                  ...prev,
                  editMode: value as GlobalEditPreference,
                }))
              }
            >
              <SelectTrigger
                id="global-record-edit-mode"
                data-testid="global-edit-mode-select"
                className={styles.controlBtn}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="adaptive">{getModeLabel("adaptive")}</SelectItem>
                {RECORD_EDIT_MODES.map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {getModeLabel(mode)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className={styles.prefsHint}>{t("recordExperience.preferences.appliesNextOpenHint")}</p>

        <div className={styles.prefsFooter}>
          <span className={styles.prefsHint}>
            {t("recordExperience.preferences.savedViewsIndependentHint")}
          </span>
          <div className={styles.prefsFooterGroup}>
            {props.onResetGlobal && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                data-testid="global-prefs-reset-btn"
                disabled={isImpersonating || saving || isDefaultGlobal}
                onClick={async () => {
                  setSaving(true);
                  try {
                    const result = await props.onResetGlobal?.();
                    if (result !== false) {
                      setDraftGlobal({ viewMode: "adaptive", editMode: "adaptive" });
                    }
                  } finally {
                    setSaving(false);
                  }
                }}
                className={cn(styles.controlBtn, "gap-1.5")}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t("recordExperience.preferences.resetGlobal")}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="global-prefs-cancel-btn"
              disabled={saving}
              onClick={() => {
                setDraftGlobal({ ...props.globalPreferences });
                props.onCancel?.();
              }}
              className={styles.controlBtn}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              data-testid="global-prefs-apply-btn"
              disabled={isImpersonating || saving || !isDirty}
              onClick={async () => {
                setSaving(true);
                try {
                  const result = await props.onApplyGlobal(draftGlobal);
                  if (result === false) {
                    return;
                  }
                } finally {
                  setSaving(false);
                }
              }}
              className={cn(styles.controlBtn, styles.primaryCta)}
            >
              {t("recordExperience.preferences.apply")}
            </Button>
          </div>
        </div>
      </section>
    );
  }

  // ── Scope: Registry / Table Override (NEVER edits global preference!) ───
  const { capability, registryLabel, globalPreferences, registryOverride } = props;
  const hasActiveOverride =
    registryOverride.viewMode !== "inherit" || registryOverride.editMode !== "inherit";
  const isDirty =
    draftRegistry.viewMode !== registryOverride.viewMode ||
    draftRegistry.editMode !== registryOverride.editMode;

  const handleCancelRegistry = () => {
    setDraftRegistry({ ...registryOverride });
    props.onCancel?.();
    props.onOpenChange?.(false);
  };

  const handleApplyRegistry = async () => {
    setSaving(true);
    try {
      const result = await props.onApplyRegistry(draftRegistry);
      if (result !== false) {
        props.onOpenChange?.(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetRegistry = async () => {
    setSaving(true);
    try {
      const result = await props.onResetOverride();
      if (result !== false) {
        setDraftRegistry({ viewMode: "inherit", editMode: "inherit" });
      }
    } finally {
      setSaving(false);
    }
  };

  const registryBody = (
    <div dir={direction} data-testid="record-display-prefs-registry" className="space-y-4">
      {isImpersonating && (
        <output data-testid="record-prefs-impersonation-notice" className={styles.fallbackNotice}>
          <ShieldAlert className="h-4 w-4 shrink-0 text-nx-warning-strong" aria-hidden="true" />
          <span>{t("recordExperience.preferences.impersonationReadOnly")}</span>
        </output>
      )}

      {/* Read-only Global Default readout + non-mutating link to My Account */}
      <div className={styles.prefsGlobalReadout} data-testid="registry-global-readout">
        <div>
          <strong className="font-semibold text-nx-ink">
            {t("recordExperience.preferences.personalDefaultReadout")}
          </strong>
          <div className="mt-0.5 text-xs">
            {t("recordExperience.preferences.viewModeLabel")}:{" "}
            <span className="font-medium text-nx-ink">
              {getModeLabel(globalPreferences.viewMode)}
            </span>{" "}
            · {t("recordExperience.preferences.editModeLabel")}:{" "}
            <span className="font-medium text-nx-ink">
              {getModeLabel(globalPreferences.editMode)}
            </span>
          </div>
        </div>
        <Link
          href="/account/preferences#record-display"
          data-testid="registry-global-account-link"
          className="inline-flex items-center gap-1 text-xs font-semibold text-nx-accent hover:underline"
        >
          <span>{t("recordExperience.preferences.manageInAccount")}</span>
          <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
        </Link>
      </div>

      {/* Registry-scoped overrides constrained strictly to capability.allowed*Modes */}
      <div className={styles.prefsFieldGrid}>
        <div className={styles.prefsField}>
          <label htmlFor={`registry-view-${capability.registryKey}`} className={styles.prefsLabel}>
            {t("recordExperience.preferences.registryViewLabel", { registry: registryLabel })}
          </label>
          <Select
            value={draftRegistry.viewMode}
            disabled={isImpersonating || saving}
            onValueChange={(value) =>
              setDraftRegistry((prev) => ({
                ...prev,
                viewMode: value as RegistryViewOverride,
              }))
            }
          >
            <SelectTrigger
              id={`registry-view-${capability.registryKey}`}
              data-testid="registry-view-mode-select"
              className={styles.controlBtn}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inherit">
                {t("recordExperience.preferences.inheritWithGlobal", {
                  mode: getModeLabel(globalPreferences.viewMode),
                })}
              </SelectItem>
              <SelectItem value="adaptive">{getModeLabel("adaptive")}</SelectItem>
              {capability.allowedViewModes.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {getModeLabel(mode)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className={styles.prefsField}>
          <label htmlFor={`registry-edit-${capability.registryKey}`} className={styles.prefsLabel}>
            {t("recordExperience.preferences.registryEditLabel", { registry: registryLabel })}
          </label>
          <Select
            value={draftRegistry.editMode}
            disabled={isImpersonating || saving}
            onValueChange={(value) =>
              setDraftRegistry((prev) => ({
                ...prev,
                editMode: value as RegistryEditOverride,
              }))
            }
          >
            <SelectTrigger
              id={`registry-edit-${capability.registryKey}`}
              data-testid="registry-edit-mode-select"
              className={styles.controlBtn}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="inherit">
                {t("recordExperience.preferences.inheritWithGlobal", {
                  mode: getModeLabel(globalPreferences.editMode),
                })}
              </SelectItem>
              <SelectItem value="adaptive">{getModeLabel("adaptive")}</SelectItem>
              {capability.allowedEditModes.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {getModeLabel(mode)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className={styles.prefsHint}>{t("recordExperience.preferences.appliesNextOpenHint")}</p>
    </div>
  );

  const registryFooter = (
    <div className={styles.prefsFooter}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-testid="registry-prefs-reset-btn"
        disabled={isImpersonating || saving || !hasActiveOverride}
        onClick={() => void handleResetRegistry()}
        className={styles.controlBtn}
      >
        <RotateCcw className="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
        <span>{t("recordExperience.preferences.resetOverride")}</span>
      </Button>

      <div className={styles.prefsFooterGroup}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-testid="registry-prefs-cancel-btn"
          disabled={saving}
          onClick={handleCancelRegistry}
          className={styles.controlBtn}
        >
          {t("common.cancel")}
        </Button>
        <Button
          type="button"
          size="sm"
          data-testid="registry-prefs-apply-btn"
          disabled={isImpersonating || saving || !isDirty}
          onClick={() => void handleApplyRegistry()}
          className={cn(styles.controlBtn, styles.primaryCta)}
        >
          {t("recordExperience.preferences.apply")}
        </Button>
      </div>
    </div>
  );

  if (props.asSheet) {
    return (
      <DetailSheet
        open={Boolean(props.open)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            setDraftRegistry({ ...registryOverride });
          }
          props.onOpenChange?.(nextOpen);
        }}
        title={t("recordExperience.preferences.registryTitle", { registry: registryLabel })}
        width="md"
        side="end"
        className="rounded-none sm:rounded-s-nx-lg"
      >
        <DetailSheetHeader>
          <h2 className="m-0 text-base font-semibold text-nx-ink">
            {t("recordExperience.preferences.registryTitle", { registry: registryLabel })}
          </h2>
          <p className={styles.prefsHint}>
            {t("recordExperience.preferences.savedViewsIndependentHint")}
          </p>
        </DetailSheetHeader>
        <DetailSheetBody>{registryBody}</DetailSheetBody>
        <DetailSheetFooter>{registryFooter}</DetailSheetFooter>
      </DetailSheet>
    );
  }

  return (
    <section className={cn(styles.prefsCard, props.className)}>
      <div>
        <h3 className="m-0 text-base font-semibold text-nx-ink">
          {t("recordExperience.preferences.registryTitle", { registry: registryLabel })}
        </h3>
        <p className={styles.prefsHint}>
          {t("recordExperience.preferences.savedViewsIndependentHint")}
        </p>
      </div>
      {registryBody}
      {registryFooter}
    </section>
  );
}
