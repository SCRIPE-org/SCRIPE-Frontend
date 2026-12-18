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
import styles from "./adaptive-shell.module.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface AdaptiveMobileDrawerProps {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
  children: React.ReactNode;
}

export function AdaptiveMobileDrawer({
  open,
  onClose,
  returnFocusRef,
  children,
}: AdaptiveMobileDrawerProps) {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  // Move focus into the drawer on open and restore focus to trigger on close (R-5)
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
      const target = returnFocusRef?.current ?? previousFocusRef.current;
      previousFocusRef.current = null;
      target?.focus();
    }
  }, [open, returnFocusRef]);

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

      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;

      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) =>
          el.getAttribute("aria-hidden") !== "true" && !el.closest('[aria-hidden="true"], [inert]'),
      );

      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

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
