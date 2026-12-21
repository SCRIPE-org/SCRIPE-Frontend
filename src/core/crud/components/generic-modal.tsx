"use client";

import React, { memo } from "react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogPortal,
  overlayScrimClasses,
  useScrimScrollLock,
} from "@core/ui/dialog";
import { ScrollArea } from "@core/ui/scroll-area";
import { useI18n } from "@core/providers/i18n-provider";
import { useSudoStore } from "@core/store/useSudoStore";
import { cn } from "@core/common/utils";

interface GenericModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  /** Optional per-entity form surface override from blueprint UI spec */
  surface?: "Modal" | "FullPage" | "SlideOverDrawer" | "Wizard";
  // Enhanced props for unified modal behavior
  formKey?: string; // Key for form re-rendering
  showHeader?: boolean; // Whether to show header (default: true)
  showDescription?: boolean; // Whether to show description (default: true)
  headerClassName?: string; // Custom header classes
  contentClassName?: string; // Custom content classes
}

// Header and body padding ride the Wave-C --spacing-unit var (0.5rem compact
// → 2rem spacious), so the density setting lands here without the former
// four-way JS switches. The title needs no ladder at all: text-* classes are
// rem-based, so they already scale with the --font-size-base root token.
const sectionPaddingClasses = "px-[calc(var(--spacing-unit)*1.5)] py-[var(--spacing-unit)]";

function GenericModalInner({
  open,
  onOpenChange,
  title,
  description,
  children,
  size,
  surface,
  formKey,
  showHeader = true,
  showDescription = true,
  headerClassName,
  contentClassName,
}: GenericModalProps) {
  const { t } = useI18n();
  const isDrawerSurface = surface === "SlideOverDrawer";

  const lockScrimScroll = useScrimScrollLock();

  // Explicit `size` supplies the width; absent size falls back to the
  // standard centered footprint (the retired modalStyle setting is no longer read).
  const getSizeClasses = () => {
    if (!size) return undefined;
    const widths = {
      sm: "sm:max-w-sm",
      md: "sm:max-w-md",
      lg: "sm:max-w-lg",
      xl: "sm:max-w-xl",
      full: "sm:max-w-4xl",
    } as const;
    return cn(isDrawerSurface ? "h-[95dvh] max-h-none" : "w-[95vw] max-h-[90dvh]", widths[size]);
  };

  // Footprint only. Surface chrome comes from DialogContent's nx recipe.
  const getModalClasses = () => {
    const baseClasses = "p-0 overflow-hidden flex flex-col";

    if (surface === "SlideOverDrawer") {
      return cn(baseClasses, "w-full h-[95dvh] max-w-md sm:max-w-lg md:max-w-xl max-h-none");
    }
    if (surface === "FullPage") {
      return cn(
        baseClasses,
        "w-[98vw] h-[95dvh] max-w-none max-h-none sm:w-[95vw] sm:h-[90dvh] md:w-[92vw] md:h-[88dvh]",
      );
    }
    if (surface === "Wizard") {
      return cn(baseClasses, "w-[95vw] max-w-3xl max-h-[90dvh]");
    }

    if (size) return baseClasses;

    return cn(baseClasses, "w-[95vw] max-h-[90dvh]");
  };

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      // Keep parent form/modal mounted with user's edits while step-up Sudo modal is open.
      if (!nextOpen && useSudoStore.getState().modalOpen) {
        return;
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} modal={false}>
      {/* modal={false} is deliberate: Radix's modal mode traps focus inside
          the panel, which breaks the body-portaled searchable-select and
          date-picker dropdowns (their search inputs live outside the trap).
          The cost of non-modal mode is that Radix skips its own overlay, so
          the scrim renders here instead — it swallows background clicks at
          the overlay z step and lets DismissableLayer close on outside
          pointerdown, replacing the old effect pair that blurred and
          disabled every body child on each open. */}
      <DialogPortal>
        <div
          ref={lockScrimScroll}
          aria-hidden="true"
          data-state={open ? "open" : "closed"}
          className={overlayScrimClasses}
        />
      </DialogPortal>
      <DialogContent
        variant={isDrawerSurface ? "drawer" : "default"}
        className={cn(getModalClasses(), getSizeClasses())}
        onPointerDownOutside={(e) => {
          if (useSudoStore.getState().modalOpen) {
            e.preventDefault();
          }
        }}
        onInteractOutside={(e) => {
          if (useSudoStore.getState().modalOpen) {
            e.preventDefault();
          }
        }}
      >
        {showHeader && (
          <DialogHeader
            className={cn(
              sectionPaddingClasses,
              "shrink-0 border-b border-nx-line",
              headerClassName,
            )}
          >
            <DialogTitle>{title}</DialogTitle>
            {showDescription && (
              <DialogDescription className="mt-1">
                {description || t("crud.modal.formDescription")}
              </DialogDescription>
            )}
          </DialogHeader>
        )}

        <div className="min-h-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className={cn(sectionPaddingClasses, "pe-4", contentClassName)}>
              {formKey ? <div key={formKey}>{children}</div> : children}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// P1.4: Memoize to prevent re-renders when parent state changes
export const GenericModal = memo(GenericModalInner);
