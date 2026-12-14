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

/** Lazy-loaded detail tabs that fetch data on tab activation or deep-link. */
export type LazyTabKey = "pricing" | "closures" | "advanced";

/** Per-tab loading flags for lazy detail queries. */
export type LazyTabLoadingState = Record<LazyTabKey, boolean>;

/** Per-tab error messages for lazy detail queries. */
export type LazyTabErrorState = Record<LazyTabKey, string | null>;

const INITIAL_LOADING: LazyTabLoadingState = { pricing: false, closures: false, advanced: false };
const INITIAL_ERRORS: LazyTabErrorState = { pricing: null, closures: null, advanced: null };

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
  const [tabLoading, setTabLoading] = useState<LazyTabLoadingState>(INITIAL_LOADING);
  const [tabErrors, setTabErrors] = useState<LazyTabErrorState>(INITIAL_ERRORS);

  const activeResourceIdRef = useRef(resourceId);
  const profileIdRef = useRef(profileId);
  const isMountedRef = useRef(true);
  const loadedKeyRef = useRef<{ resourceId: string; tabs: Set<LazyTabKey> }>({
    resourceId: "",
    tabs: new Set(),
  });
  const requestEpochRef = useRef<Record<LazyTabKey, number>>({
    pricing: 0,
    closures: 0,
    advanced: 0,
  });
  const inFlightLockRef = useRef<Record<LazyTabKey, number | null>>({
    pricing: null,
    closures: null,
    advanced: null,
  });

  useEffect(() => {
    activeResourceIdRef.current = resourceId;
    profileIdRef.current = profileId;
  }, [resourceId, profileId]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (loadedKeyRef.current.resourceId === resourceId) return;
    loadedKeyRef.current = { resourceId, tabs: new Set() };
    requestEpochRef.current.pricing += 1;
    requestEpochRef.current.closures += 1;
    requestEpochRef.current.advanced += 1;
    inFlightLockRef.current = { pricing: null, closures: null, advanced: null };
    void Promise.resolve().then(() => {
      if (!isMountedRef.current || activeResourceIdRef.current !== resourceId) return;
      setTaxCategories([]);
      setMaintenanceBlocks([]);
      setBlackoutBlocks([]);
      setAvailableParentResources([]);
      setTabLoading(INITIAL_LOADING);
      setTabErrors(INITIAL_ERRORS);
    });
  }, [resourceId]);

  const fetchTab = useCallback(
    async (tab: LazyTabKey, force = false) => {
      if (!resourceId || !isMountedRef.current || activeResourceIdRef.current !== resourceId) {
        return;
      }
      const currentProfileId = profileIdRef.current;
      if (tab === "advanced" && !currentProfileId) return;
      if (loadedKeyRef.current.resourceId !== resourceId) {
        loadedKeyRef.current = { resourceId, tabs: new Set() };
      }
      if (!force && loadedKeyRef.current.tabs.has(tab)) return;
      if (!force && inFlightLockRef.current[tab] !== null) return;

      const capturedResourceId = resourceId;
      const capturedEpoch = (requestEpochRef.current[tab] += 1);
      inFlightLockRef.current[tab] = capturedEpoch;
      const isStale = () =>
        !isMountedRef.current ||
        activeResourceIdRef.current !== capturedResourceId ||
        requestEpochRef.current[tab] !== capturedEpoch;

      setTabErrors((prev) => ({ ...prev, [tab]: null }));
      setTabLoading((prev) => ({ ...prev, [tab]: true }));

      try {
        if (tab === "pricing") {
          const taxes = await commercialPricingRepository.getTaxCategories();
          if (isStale()) return;
          loadedKeyRef.current.tabs.add("pricing");
          setTaxCategories(taxes);
        } else if (tab === "closures") {
          const [maint, black] = await Promise.all([
            availabilityRepository.getBlocks("maintenance", capturedResourceId),
            availabilityRepository.getBlocks("blackout", capturedResourceId),
          ]);
          if (isStale()) return;
          loadedKeyRef.current.tabs.add("closures");
          setMaintenanceBlocks(maint);
          setBlackoutBlocks(black);
        } else if (tab === "advanced" && currentProfileId) {
          const siblings = await schedulableResourceRepository.getAll?.({
            facilityResourceProfileIds: [currentProfileId],
            page: 1,
            pageSize: 100,
          });
          if (isStale()) return;
          loadedKeyRef.current.tabs.add("advanced");
          setAvailableParentResources(
            siblings?.items
              ? siblings.items
                  .filter((item) => item.id !== capturedResourceId)
                  .map((item) => ({ id: item.id, name: item.name }))
              : [],
          );
        }
      } catch (err) {
        if (isStale()) return;
        loadedKeyRef.current.tabs.delete(tab);
        const message = err instanceof Error && err.message ? err.message : `Failed to load ${tab}`;
        setTabErrors((prev) => ({ ...prev, [tab]: message }));
      } finally {
        if (inFlightLockRef.current[tab] === capturedEpoch) {
          inFlightLockRef.current[tab] = null;
        }
        if (!isStale()) {
          setTabLoading((prev) => ({ ...prev, [tab]: false }));
        }
      }
    },
    [
      availabilityRepository,
      commercialPricingRepository,
      resourceId,
      schedulableResourceRepository,
    ],
  );

  useEffect(() => {
    if (activeTab !== "pricing" && activeTab !== "closures") {
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchTab(activeTab);
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, fetchTab]);

  useEffect(() => {
    if (activeTab !== "advanced" || !profileId) {
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchTab("advanced");
    });
    return () => {
      cancelled = true;
    };
  }, [activeTab, profileId, fetchTab]);

  const retryTab = useCallback(
    async (tab: LazyTabKey) => {
      await fetchTab(tab, true);
    },
    [fetchTab],
  );

  const refreshLoadedTabs = useCallback(
    async (explicitTab?: LazyTabKey, includeInFlight = false) => {
      const tabsToRefresh = new Set<LazyTabKey>(loadedKeyRef.current.tabs);
      if (explicitTab && (explicitTab !== "advanced" || profileIdRef.current)) {
        tabsToRefresh.add(explicitTab);
      }
      if (includeInFlight) {
        for (const key of ["pricing", "closures", "advanced"] as const) {
          if (inFlightLockRef.current[key] !== null) {
            tabsToRefresh.add(key);
          }
        }
      }
      const activeLoaded = Array.from(tabsToRefresh);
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
    tabLoading,
    tabErrors,
    retryTab,
    refreshLoadedTabs,
  };
}
