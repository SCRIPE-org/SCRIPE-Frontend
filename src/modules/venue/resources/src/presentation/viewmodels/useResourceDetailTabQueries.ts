"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getVenueContainer } from "@modules/venue/di";
import type { ResourceBlock, TaxCategory } from "@modules/venue/types";

/** Canonical tabs rendered by `ResourceDetailView`. */
export type ResourceDetailTab =
  | "general"
  | "workingHours"
  | "bookingRules"
  | "pricing"
  | "closures"
  | "advanced";

type LazyTabKey = "pricing" | "closures" | "advanced";

/**
 * Lazy per-tab loader for `useResourceDetailViewModel`.
 * Defers tax categories (`pricing`), maintenance/blackout blocks (`closures`), and
 * sibling resources (`advanced`) until the tab becomes active or deep-linked via `?tab=`.
 */
export function useResourceDetailTabQueries(
  resourceId: string,
  profileId: string | undefined,
  activeTab: ResourceDetailTab,
) {
  const { schedulableResourceRepository, availabilityRepository, commercialPricingRepository } =
    getVenueContainer();

  const [taxCategories, setTaxCategories] = useState<TaxCategory[]>([]);
  const [maintenanceBlocks, setMaintenanceBlocks] = useState<ResourceBlock[]>([]);
  const [blackoutBlocks, setBlackoutBlocks] = useState<ResourceBlock[]>([]);
  const [availableParentResources, setAvailableParentResources] = useState<
    Array<{ id: string; name: string }>
  >([]);

  const loadedKeyRef = useRef<{ resourceId: string; tabs: Set<LazyTabKey> }>({
    resourceId: "",
    tabs: new Set(),
  });
  const inFlightRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (loadedKeyRef.current.resourceId === resourceId) return;
    loadedKeyRef.current = { resourceId, tabs: new Set() };
    inFlightRef.current.clear();
    void Promise.resolve().then(() => {
      setTaxCategories([]);
      setMaintenanceBlocks([]);
      setBlackoutBlocks([]);
      setAvailableParentResources([]);
    });
  }, [resourceId]);

  const fetchTab = useCallback(
    async (tab: LazyTabKey, force = false) => {
      if (!resourceId) return;
      if (tab === "advanced" && !profileId) return;
      const store = loadedKeyRef.current;
      if (store.resourceId !== resourceId) {
        loadedKeyRef.current = { resourceId, tabs: new Set() };
      }
      if (!force && loadedKeyRef.current.tabs.has(tab)) return;
      const lockKey = `${resourceId}:${tab}`;
      if (inFlightRef.current.has(lockKey)) return;

      inFlightRef.current.add(lockKey);
      try {
        if (tab === "pricing") {
          const taxes = await commercialPricingRepository.getTaxCategories().catch(() => []);
          loadedKeyRef.current.tabs.add("pricing");
          setTaxCategories(taxes);
        } else if (tab === "closures") {
          const [maint, black] = await Promise.all([
            availabilityRepository.getBlocks("maintenance", resourceId).catch(() => []),
            availabilityRepository.getBlocks("blackout", resourceId).catch(() => []),
          ]);
          loadedKeyRef.current.tabs.add("closures");
          setMaintenanceBlocks(maint);
          setBlackoutBlocks(black);
        } else if (tab === "advanced" && profileId) {
          const siblings = await schedulableResourceRepository
            .getAll({
              facilityResourceProfileIds: [profileId],
              page: 1,
              pageSize: 100,
            })
            .catch(() => null);
          loadedKeyRef.current.tabs.add("advanced");
          setAvailableParentResources(
            siblings?.items
              ? siblings.items
                  .filter((item) => item.id !== resourceId)
                  .map((item) => ({ id: item.id, name: item.name }))
              : [],
          );
        }
      } finally {
        inFlightRef.current.delete(lockKey);
      }
    },
    [
      availabilityRepository,
      commercialPricingRepository,
      profileId,
      resourceId,
      schedulableResourceRepository,
    ],
  );

  useEffect(() => {
    if (activeTab === "pricing" || activeTab === "closures" || activeTab === "advanced") {
      void Promise.resolve().then(() => {
        void fetchTab(activeTab);
      });
    }
  }, [activeTab, fetchTab]);

  const refreshLoadedTabs = useCallback(
    async (explicitTab?: LazyTabKey) => {
      if (explicitTab) {
        await fetchTab(explicitTab, true);
        return;
      }
      const activeLoaded = Array.from(loadedKeyRef.current.tabs);
      if (activeLoaded.length > 0) {
        await Promise.all(activeLoaded.map((t) => fetchTab(t, true)));
      }
    },
    [fetchTab],
  );

  return {
    taxCategories,
    maintenanceBlocks,
    blackoutBlocks,
    availableParentResources,
    refreshLoadedTabs,
  };
}
