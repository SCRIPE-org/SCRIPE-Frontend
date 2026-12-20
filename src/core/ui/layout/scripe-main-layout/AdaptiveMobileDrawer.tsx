"use client";

/**
 * AdaptiveMobileDrawer — Opaque Tablet & Mobile Overlay Navigation Drawer (`SCRIPE-823`).
 *
 * Implements V03 S01 / V04 S02 repairs (`R-1`, `R-2`, `R-3`, `R-5`):
 *  - Solid opaque charcoal surface (`var(--adaptive-nav-bg)`, `alpha === 1`) — zero bleed-through
 *    in Light, Dark, or Arabic RTL (`V04 07/08/09`).
 *  - Full `Tab`/`Shift+Tab` focus trap while open.
 *  - `Escape` closes the drawer ONLY when no nested menu/dialog already handled it (`defaultPrevented`).
 *  - Restores focus to the triggering control when dismissed.
 */

import React, { useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import styles from "./scripe-main-layout.module.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EXTERNAL_OVERLAY_SELECTOR =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

function isElementFocusableAndVisible(el: HTMLElement | null | undefined): el is HTMLElement {
  if (!el || !el.isConnected) return false;
  if ("disabled" in el && (el as HTMLButtonElement).disabled) return false;
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;
  return true;
}

export interface AdaptiveMobileDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  fallbackFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

export function AdaptiveMobileDrawer({
  open,
  onClose,
  returnFocusRef,
  fallbackFocusRef,
  children,
}: AdaptiveMobileDrawerProps) {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Move focus into the drawer on open and restore focus to a visible trigger on close (R-5)
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      wasOpenRef.current = true;
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const panel = panelRef.current;
      if (panel) {
        const firstFocusable = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        (firstFocusable ?? panel).focus();
      }
    } else if (!open && wasOpenRef.current) {
      wasOpenRef.current = false;
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      const candidates: Array<HTMLElement | null | undefined> = [
        returnFocusRef?.current,
        opener,
        fallbackFocusRef?.current,
      ];
      const visibleTarget = candidates.find((el) => isElementFocusableAndVisible(el));
      visibleTarget?.focus();
    }
  }, [open, returnFocusRef, fallbackFocusRef]);

  // Escape dismissal & Tab/Shift+Tab focus trap
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // Respect nested dropdown menus/popovers closing first (R-5)
        if (event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== "Tab" || event.defaultPrevented) return;
      const panel = panelRef.current;
      if (!panel) return;

      const active = document.activeElement as HTMLElement | null;
      // Do not hijack Tab when a nested/portalled dialog, menu, or popover owns focus
      if (active && !panel.contains(active) && active.closest(EXTERNAL_OVERLAY_SELECTOR)) {
        return;
      }

      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) =>
          el.getAttribute("aria-hidden") !== "true" && !el.closest('[aria-hidden="true"], [inert]'),
      );

      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="adaptive-drawer-backdrop"
        onClick={onClose}
        className={styles.drawerBackdrop}
      />
      <dialog
        ref={panelRef}
        open
        aria-modal="true"
        aria-label={t("chrome.adaptiveShell.navigationDrawer")}
        tabIndex={-1}
        data-testid="adaptive-mobile-drawer"
        data-nav-chrome="dark"
        className={styles.drawerPanel}
      >
        {children}
      </dialog>
    </>
  );
}
