import { useState, useCallback } from "react";
import type { LoginSlotId, ContentBlock } from "@core/common/types/login-branding.types";
import {
  type StudioDraftProps as StudioDraft,
  DEFAULT_DRAFT,
  type AuthPageId,
  type AuthPageOverride,
  DEFAULT_PAGE_OVERRIDES,
} from "../../domain/entities/StudioDraft";
export function useStudioDraftEdits() {
  const [draft, setDraft] = useState<StudioDraft>(DEFAULT_DRAFT);
  const [dirtyRevision, setDirtyRevision] = useState<number | null>(null);
  // ── Update any draft field ──
  const updateDraft = useCallback(
    <K extends keyof StudioDraft>(field: K, value: StudioDraft[K]) => {
      setDraft((prev) => ({ ...prev, [field]: value }));
      setDirtyRevision((previous) => (previous ?? 0) + 1);
    },
    [],
  );

  // ── Batch update (for color presets) ──
  const batchUpdateDraft = useCallback((updates: Partial<StudioDraft>) => {
    setDraft((prev) => ({ ...prev, ...updates }));
    setDirtyRevision((previous) => (previous ?? 0) + 1);
  }, []);

  // ── Per-page override helpers ──
  const getPageOverride = useCallback(
    (pageId: AuthPageId): AuthPageOverride => {
      const override = draft.pageOverrides[pageId];
      if (override) return { ...DEFAULT_PAGE_OVERRIDES[pageId], ...override };
      // For login, derive from global draft fields (backward compat)
      if (pageId === "login") {
        return {
          layout: draft.layout,
          headline: draft.headline,
          subtitle: draft.subtitle,
          inheritBackground: false,
        };
      }
      return DEFAULT_PAGE_OVERRIDES[pageId];
    },
    [draft],
  );

  const setPageOverride = useCallback(
    (
      pageId: AuthPageId,
      field: keyof AuthPageOverride,
      value: AuthPageOverride[keyof AuthPageOverride],
    ) => {
      setDraft((prev) => {
        const currentOverride =
          prev.pageOverrides[pageId] ||
          (pageId === "login"
            ? {
                layout: prev.layout,
                headline: prev.headline,
                subtitle: prev.subtitle,
                inheritBackground: false,
              }
            : DEFAULT_PAGE_OVERRIDES[pageId]);
        const newOverride = { ...currentOverride, [field]: value };
        const newOverrides = { ...prev.pageOverrides, [pageId]: newOverride };

        // For login page, also sync global layout/headline/subtitle for backward compatibility
        if (pageId === "login") {
          return {
            ...prev,
            layout: newOverride.layout as StudioDraft["layout"],
            headline: newOverride.headline,
            subtitle: newOverride.subtitle,
            pageOverrides: newOverrides,
          };
        }
        return { ...prev, pageOverrides: newOverrides };
      });
      setDirtyRevision((previous) => (previous ?? 0) + 1);
    },
    [],
  );

  // ── Slot management ──
  const addBlock = useCallback((slotId: LoginSlotId, block: ContentBlock) => {
    setDraft((prev) => {
      const newSlots = { ...prev.slotConfig.slots };
      const existing = newSlots[slotId] || [];
      newSlots[slotId] = [...existing, block];
      return { ...prev, slotConfig: { ...prev.slotConfig, slots: newSlots } };
    });
    setDirtyRevision((previous) => (previous ?? 0) + 1);
  }, []);

  const removeBlock = useCallback((slotId: LoginSlotId, index: number) => {
    setDraft((prev) => {
      const newSlots = { ...prev.slotConfig.slots };
      const existing = [...(newSlots[slotId] || [])];
      existing.splice(index, 1);
      newSlots[slotId] = existing;
      return { ...prev, slotConfig: { ...prev.slotConfig, slots: newSlots } };
    });
    setDirtyRevision((previous) => (previous ?? 0) + 1);
  }, []);

  const moveBlock = useCallback(
    (slotId: LoginSlotId, fromIndex: number, direction: "up" | "down") => {
      setDraft((prev) => {
        const newSlots = { ...prev.slotConfig.slots };
        const existing = [...(newSlots[slotId] || [])];
        const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
        if (toIndex < 0 || toIndex >= existing.length) return prev;
        [existing[fromIndex], existing[toIndex]] = [existing[toIndex], existing[fromIndex]];
        newSlots[slotId] = existing;
        return { ...prev, slotConfig: { ...prev.slotConfig, slots: newSlots } };
      });
      setDirtyRevision((previous) => (previous ?? 0) + 1);
    },
    [],
  );

  const updateBlock = useCallback((slotId: LoginSlotId, index: number, block: ContentBlock) => {
    setDraft((prev) => {
      const newSlots = { ...prev.slotConfig.slots };
      const existing = [...(newSlots[slotId] || [])];
      existing[index] = block;
      newSlots[slotId] = existing;
      return { ...prev, slotConfig: { ...prev.slotConfig, slots: newSlots } };
    });
    setDirtyRevision((previous) => (previous ?? 0) + 1);
  }, []);
  return {
    draft,
    setDraft,
    dirtyRevision,
    setDirtyRevision,
    updateDraft,
    batchUpdateDraft,
    getPageOverride,
    setPageOverride,
    addBlock,
    removeBlock,
    moveBlock,
    updateBlock,
  };
}
