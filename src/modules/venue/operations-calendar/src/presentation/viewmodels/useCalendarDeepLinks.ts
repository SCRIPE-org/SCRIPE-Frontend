"use client";

import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect } from "react";
import type { ReadonlyURLSearchParams } from "@core/routing/navigation";
import { localToUtcInstant } from "./useCalendarLayout";
import type { CalendarResource } from "../../domain/entities/OperationsCalendar";

interface UseCalendarDeepLinksProps {
  searchParams: ReadonlyURLSearchParams | null;
  canCreate: boolean;
  allResources: CalendarResource[];
  facilityResources: CalendarResource[];
  facilityId: string;
  timeZoneId: string;
  setFacilityId: (id: string) => void;
  setDate: (date: string) => void;
  setSelectedResource: (resource: CalendarResource) => void;
  setSelectedInstant: (instantUtc: string | null) => void;
  setSelectedDuration: (minutes: number) => void;
  setClickToBookOpen: (open: boolean) => void;
  setFindSlotsOpen: (open: boolean) => void;
  setCourtNotReadyNotice: (notice: string | null) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Synchronizes URL deep-link action parameters (`findSlot`, `newBooking`, `action=new-booking`)
 * into calendar modal state and strips one-shot query flags afterwards.
 */
export function useCalendarDeepLinks({
  searchParams,
  canCreate,
  allResources,
  facilityResources,
  facilityId,
  timeZoneId,
  setFacilityId,
  setDate,
  setSelectedResource,
  setSelectedInstant,
  setSelectedDuration,
  setClickToBookOpen,
  setFindSlotsOpen,
  setCourtNotReadyNotice,
  t,
}: UseCalendarDeepLinksProps) {
  const navigate = useNavigate();
  const cleanModalActionParams = useCallback(() => {
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      hash: true,
      search: (previous) => {
        const next: Record<string, unknown> = { ...previous };
        for (const key of [
          "newBooking",
          "action",
          "startTime",
          "durationMinutes",
          "customerId",
          "customerContactId",
        ])
          delete next[key];
        return next;
      },
    });
  }, [navigate]);
  useEffect(() => {
    if (searchParams?.get("findSlot") === "true") {
      setFindSlotsOpen(true);
    }
  }, [searchParams, setFindSlotsOpen]);

  useEffect(() => {
    if (!searchParams || !canCreate) return;
    const shouldOpen =
      searchParams.get("newBooking") === "true" || searchParams.get("action") === "new-booking";
    if (!shouldOpen || allResources.length === 0) return;

    const facilityIdParam = searchParams.get("facilityId");
    const resourceIdParam = searchParams.get("resourceId");
    const dateParam = searchParams.get("date");
    const startTimeParam = searchParams.get("startTime");
    const durationParam = searchParams.get("durationMinutes");

    let targetResource: CalendarResource | null = null;
    if (resourceIdParam) {
      const found = allResources.find((r) => r.id === resourceIdParam);
      if (!found) {
        setCourtNotReadyNotice(t("operationsCalendar.readiness.courtNotReady"));
        cleanModalActionParams();
        return;
      }
      if (found.priceEffectiveFromUtc && Date.parse(found.priceEffectiveFromUtc) > Date.now()) {
        setCourtNotReadyNotice(t("operationsCalendar.readiness.courtActivating"));
        cleanModalActionParams();
        return;
      }
      targetResource = found;
      if (found.facilityId !== facilityId) setFacilityId(found.facilityId);
    } else if (facilityIdParam && facilityIdParam !== facilityId) {
      setFacilityId(facilityIdParam);
      targetResource =
        allResources.find((r) => r.facilityId === facilityIdParam) ?? allResources[0] ?? null;
    } else {
      targetResource = facilityResources[0] ?? allResources[0] ?? null;
    }

    if (!targetResource) return;
    setSelectedResource(targetResource);
    if (dateParam) setDate(dateParam);
    setSelectedInstant(
      dateParam && startTimeParam
        ? localToUtcInstant(
            dateParam,
            startTimeParam,
            targetResource.timeZoneId || timeZoneId || "UTC",
          )
        : null,
    );

    const dur = durationParam ? Number(durationParam) : NaN;
    setSelectedDuration(
      Number.isInteger(dur) && dur >= 15
        ? dur
        : (targetResource.slotPolicy?.slotDurationMinutes ?? 60),
    );
    setClickToBookOpen(true);
    cleanModalActionParams();
  }, [
    allResources,
    cleanModalActionParams,
    canCreate,
    facilityId,
    facilityResources,
    searchParams,
    setClickToBookOpen,
    setCourtNotReadyNotice,
    setDate,
    setFacilityId,
    setSelectedDuration,
    setSelectedInstant,
    setSelectedResource,
    t,
    timeZoneId,
  ]);
  return cleanModalActionParams;
}
