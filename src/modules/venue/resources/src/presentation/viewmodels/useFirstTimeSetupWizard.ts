import { useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { mapVenueError } from "@modules/venue/shared";
import type { Facility } from "@modules/venue/types";
import type {
  CourtCreationResult,
  CourtSetupItem,
  FirstTimeSetupInput,
} from "../../domain/entities/ResourceWorkspaceItem";
import {
  loadSetupDraft,
  persistSetupDraft,
  readManagementMode,
  saveManagementMode,
  prepareSetup,
  type SetupDraft,
} from "./setupDraft";
export interface SetupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: FirstTimeSetupInput) => Promise<boolean>;
  submitting: boolean;
  errorMessage?: string | null;
  facilities?: Facility[];
  lastResults?: CourtCreationResult[];
}
function resultsFor(items: CourtSetupItem[]): CourtCreationResult[] {
  return items.flatMap((item) =>
    item.success === undefined && !item.stepFailed ? [] : [{ ...item, success: !!item.success }],
  );
}
function newCourts() {
  return [1, 2, 3].map((n) => ({ clientKey: "court-" + (n - 1), name: "Padel Court " + n }));
}
export function useFirstTimeSetupWizard(
  { facilities = [], onSubmit, onOpenChange, lastResults, errorMessage, submitting }: SetupProps,
  key: string,
) {
  const { t, language } = useI18n();
  const [restored] = useState(() => loadSetupDraft(key));
  const [step, setStep] = useState(() =>
    restored?.courtItems.some((item) => !item.success) ? 3 : 1,
  );
  const [managementMode, setManagementMode] = useState<"solo" | "team">(readManagementMode);
  function handleSelectManagementMode(mode: "solo" | "team") {
    setManagementMode(mode);
    saveManagementMode(mode);
  }
  const [facilityMode, setFacilityMode] = useState<"existing" | "new">(
    restored?.facilityMode ?? (facilities.length ? "existing" : "new"),
  );
  const [selectedFacilityId, setSelectedFacilityId] = useState(
    restored?.selectedFacilityId ?? facilities[0]?.id ?? "",
  );
  const [branchName, setBranchName] = useState(
    restored?.branchName ?? facilities[0]?.name ?? "Nasr City",
  );
  const [timeZoneId, setTimeZoneId] = useState(restored?.timeZoneId ?? "Africa/Cairo");
  const [sportType, setSportType] = useState(restored?.sportType ?? "Padel");
  const [courtItems, setCourtItems] = useState<CourtSetupItem[]>(
    () => restored?.courtItems ?? newCourts(),
  );
  const [isOpen247, setIsOpen247] = useState(restored?.isOpen247 ?? true);
  const [opensAt, setOpensAt] = useState(restored?.opensAt ?? "08:00");
  const [closesAt, setClosesAt] = useState(restored?.closesAt ?? "00:00");
  const [slotDurationMinutes, setSlotDurationMinutes] = useState(
    restored?.slotDurationMinutes ?? 60,
  );
  const [pricePerSlot, setPricePerSlot] = useState(restored?.pricePerSlot ?? 800);
  const [currencyCode, setCurrencyCode] = useState(restored?.currencyCode ?? "EGP");
  const [partialResults, setPartialResults] = useState(() =>
    resultsFor(restored?.courtItems ?? []),
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(false);
  const latest = useRef(lastResults);
  useLayoutEffect(() => {
    latest.current = lastResults;
  }, [lastResults]);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function retryFailedCourts() {
    if (busy || submitting) return;
    const failed = courtItems.filter((c) => !c.success);
    if (failed.length) setCourtItems(failed);
    setSubmitError(null);
    setPartialResults([]);
    setStep(3);
  }
  function resetAndClose() {
    setStep(1);
    setCourtItems(newCourts());
    setPartialResults([]);
    setSubmitError(null);
    onOpenChange(false);
  }
  async function handleFinish(publishImmediately: boolean) {
    if (!mounted.current || inFlight.current || submitting) return;
    const existing =
      facilityMode === "existing" ? facilities.find((f) => f.id === selectedFacilityId) : undefined;
    if (facilityMode === "existing" && !existing) {
      setSubmitError(t("resources.wizard.selectFacilityAgain"));
      return;
    }
    if (!courtItems.some((c) => c.name.trim())) {
      setSubmitError(t("resources.wizard.courtRequired"));
      return;
    }
    const draft: SetupDraft = {
      branchName: existing?.name || branchName.trim() || "Main Branch",
      selectedFacilityId: existing?.id,
      facilityMode,
      timeZoneId,
      sportType,
      courtItems,
      isOpen247,
      opensAt,
      closesAt,
      slotDurationMinutes,
      pricePerSlot,
      currencyCode,
    };
    inFlight.current = true;
    setBusy(true);
    setSubmitError(null);
    try {
      const input = prepareSetup(draft, publishImmediately);
      const snapshot = () => input.courtItems.map((item) => ({ ...item }));
      setCourtItems(snapshot());
      persistSetupDraft(key, { ...draft, courtItems: input.courtItems });
      const success = await onSubmit(input);
      if (!mounted.current) return;
      if (success) {
        persistSetupDraft(key);
        setPublished(publishImmediately);
        setStep(4);
        setPartialResults([]);
        return;
      }
      // The workspace annotates the submitted copies. Legacy callers may instead return fresh results via props.
      const items = snapshot();
      if (latest.current !== lastResults && latest.current) {
        const fresh = latest.current;
        for (const item of items) {
          const matches = fresh.filter((r) => r.name === item.name.trim());
          if (
            matches.length === 1 &&
            items.filter((c) => c.name.trim() === item.name.trim()).length === 1
          ) {
            const result = matches[0];
            Object.assign(item, { ...result, resourceId: result.resourceId || item.resourceId });
          }
        }
      }
      setCourtItems(items);
      setPartialResults(resultsFor(items));
      persistSetupDraft(key, { ...draft, courtItems: items });
      setSubmitError(t("resources.wizard.partialSetupError"));
    } catch (err) {
      if (mounted.current) setSubmitError(mapVenueError(err, language).message);
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return {
    step,
    setStep,
    finished: step === 4,
    published,
    submitting: busy || submitting,
    handleFinish,
    resetAndClose,
    facility: {
      facilities,
      facilityMode,
      setFacilityMode,
      selectedFacilityId,
      setSelectedFacilityId,
      branchName,
      setBranchName,
      timeZoneId,
      setTimeZoneId,
      managementMode,
      handleSelectManagementMode,
    },
    courts: { sportType, setSportType, courtItems, setCourtItems },
    schedule: {
      isOpen247,
      setIsOpen247,
      opensAt,
      setOpensAt,
      closesAt,
      setClosesAt,
      slotDurationMinutes,
      setSlotDurationMinutes,
    },
    pricing: {
      branchName,
      sportType,
      courtItems,
      slotDurationMinutes,
      pricePerSlot,
      setPricePerSlot,
      currencyCode,
      setCurrencyCode,
    },
    outcome: { submitError, errorMessage, partialResults, retryFailedCourts },
  };
}
export type SetupSteps = ReturnType<typeof useFirstTimeSetupWizard>;
