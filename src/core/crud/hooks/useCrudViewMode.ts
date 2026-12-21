import { useCallback, useEffect, useState, type RefObject } from "react";
import type { CrudViewMode } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";

interface Shortcuts {
  enabled: boolean;
  canAdd: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  onCreate: () => void;
  onRefresh: () => void;
}

function isEditing(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function useCrudShortcuts({ enabled, canAdd, searchRef, onCreate, onRefresh }: Shortcuts) {
  useEffect(() => {
    if (!enabled) return;
    function handleKeyDown(event: KeyboardEvent) {
      // A global shortcut must never move focus out of another screen's open dialog.
      if (
        event.defaultPrevented ||
        event.isComposing ||
        isEditing(event.target) ||
        document.querySelector(
          '[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]',
        )
      )
        return;
      if (isCommandSearchShortcut(event)) {
        if (searchRef.current) {
          event.preventDefault();
          searchRef.current.focus();
        }
        return;
      }
      // AltGr can report both Alt and Ctrl on multilingual keyboards.
      if (!event.altKey || event.ctrlKey) return;
      if (event.code === "KeyN" && canAdd) {
        event.preventDefault();
        onCreate();
      } else if (event.code === "KeyR") {
        event.preventDefault();
        onRefresh();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, canAdd, searchRef, onCreate, onRefresh]);
}

type ModeConfig = Pick<
  CrudConfig<unknown>,
  "viewModes" | "defaultView" | "integratedToolbar" | "hidePageHeader" | "viewSwitchPosition"
>;

export function useCrudViewMode(config?: ModeConfig) {
  const [choice, setChoice] = useState<CrudViewMode | null>(null);
  const [isTableFocusMode, setIsTableFocusMode] = useState(false);
  const availableViewModes: CrudViewMode[] = config?.viewModes?.length
    ? config.viewModes
    : ["Table"];
  const fallback =
    config?.defaultView && availableViewModes.includes(config.defaultView)
      ? config.defaultView
      : availableViewModes[0];
  const activeViewMode =
    choice && (!config?.viewModes || config.viewModes.includes(choice)) ? choice : fallback;
  const isTableViewMode = activeViewMode === "Table";
  const effectiveTableFocusMode = isTableViewMode && isTableFocusMode;
  const setActiveViewMode = useCallback((mode: CrudViewMode | null) => {
    setChoice(mode);
    if (mode !== "Table") setIsTableFocusMode(false);
  }, []);
  const isIntegratedToolbar = Boolean(config?.integratedToolbar);
  const effectiveViewSwitchPosition =
    config?.viewSwitchPosition ??
    (isIntegratedToolbar || config?.hidePageHeader ? "toolbar" : "header");
  const showToolbarViewSwitcher =
    (effectiveViewSwitchPosition === "toolbar" || effectiveViewSwitchPosition === "both") &&
    availableViewModes.length > 1;
  return {
    activeViewMode,
    setActiveViewMode,
    isTableViewMode,
    isTableFocusMode: effectiveTableFocusMode,
    setIsTableFocusMode,
    availableViewModes,
    isIntegratedToolbar,
    effectiveViewSwitchPosition,
    showToolbarViewSwitcher,
  };
}
