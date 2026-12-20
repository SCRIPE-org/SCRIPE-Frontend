import { z } from "zod";
import type {
  CourtSetupItem,
  FirstTimeSetupInput,
} from "../../domain/entities/ResourceWorkspaceItem";

const courtSchema = z.object({
  clientKey: z.string().min(1),
  name: z.string(),
  resourceId: z.string().optional(),
  priceIntentFingerprint: z.string().optional(),
  priceIntentKey: z.string().optional(),
  isCalendarSaved: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  isPriceConfigured: z.boolean().optional(),
  stepFailed: z.enum(["create", "calendar", "publish", "pricing"]).optional(),
  success: z.boolean().optional(),
});
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const draftSchema = z.object({
  branchName: z.string(),
  selectedFacilityId: z.string().optional(),
  facilityMode: z.enum(["existing", "new"]),
  timeZoneId: z.string().min(1),
  sportType: z.string().min(1),
  courtItems: z.array(courtSchema).min(1),
  isOpen247: z.boolean(),
  opensAt: time.optional(),
  closesAt: time.optional(),
  slotDurationMinutes: z.number().int().positive(),
  pricePerSlot: z.number().nonnegative(),
  currencyCode: z.string().min(1),
});
export type SetupDraft = z.infer<typeof draftSchema>;
export function loadSetupDraft(key: string) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    const result = draftSchema.safeParse(JSON.parse(raw));
    if (
      result.success &&
      new Set(result.data.courtItems.map((item) => item.clientKey)).size ===
        result.data.courtItems.length
    )
      return result.data;
  } catch {
    /* Storage may be blocked or contain invalid JSON. */
  }
}
export function persistSetupDraft(key: string, draft?: SetupDraft) {
  try {
    if (!draft) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(draftSchema.parse(draft)));
  } catch {
    /* A storage failure must not change the server outcome. */
  }
}
export function prepareSetup(
  draft: SetupDraft,
  publishImmediately: boolean,
): FirstTimeSetupInput & { courtItems: CourtSetupItem[] } {
  const {
    branchName,
    selectedFacilityId,
    facilityMode,
    timeZoneId,
    sportType,
    isOpen247,
    opensAt,
    closesAt,
    slotDurationMinutes,
    pricePerSlot,
    currencyCode,
  } = draft;
  const fingerprint = JSON.stringify([
    currencyCode || "EGP",
    pricePerSlot,
    slotDurationMinutes,
    slotDurationMinutes,
  ]);
  const courtItems = draft.courtItems
    .filter((item) => item.name.trim())
    .map((item) => {
      if (item.priceIntentFingerprint === fingerprint && item.priceIntentKey) return { ...item };
      return {
        ...item,
        priceIntentKey: crypto.randomUUID(),
        priceIntentFingerprint: fingerprint,
        isPriceConfigured: item.priceIntentFingerprint ? false : item.isPriceConfigured,
      };
    });
  return {
    branchName,
    facilityId: facilityMode === "existing" ? selectedFacilityId : undefined,
    timeZoneId,
    sportType,
    courtItems,
    courts: courtItems.map((item) => item.name.trim()),
    existingCourtResources: Object.fromEntries(
      courtItems
        .filter((item) => item.resourceId)
        .map((item) => [item.name.trim(), item.resourceId!]),
    ),
    isOpen247,
    customWorkingHours: isOpen247
      ? undefined
      : {
          opensAt: opensAt ?? "08:00",
          closesAt: !closesAt || closesAt === "00:00" ? "23:59:59" : closesAt,
          days: [0, 1, 2, 3, 4, 5, 6],
        },
    slotDurationMinutes,
    startIncrementMinutes: slotDurationMinutes,
    pricePerSlot,
    currencyCode,
    publishImmediately,
  };
}
export function readManagementMode() {
  try {
    return localStorage.getItem("scripe_venue_management_mode") === "team" ? "team" : "solo";
  } catch {
    return "solo";
  }
}
export function saveManagementMode(mode: "solo" | "team") {
  try {
    localStorage.setItem("scripe_venue_management_mode", mode);
    window.dispatchEvent(new Event("venue-management-mode-changed"));
  } catch {
    /* Keep the in-memory preference. */
  }
}
