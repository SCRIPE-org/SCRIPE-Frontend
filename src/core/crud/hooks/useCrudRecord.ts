import { useCallback, useMemo, useRef, useState } from "react";
import {
  useSyncedRecordDisplayPreferences,
  type RecordEditMode,
  type RecordExperienceCapability,
  type RecordHostIntent,
  type RecordViewMode,
} from "@core/record-experience";
import type { GenericCrudViewProps } from "../components/generic-crud-view-props";

type RecordOptions<T> = Pick<
  GenericCrudViewProps<T>,
  "config" | "getRowHref" | "detailDrawerTitle"
>;

export function crudRecordId(item: unknown) {
  return (item as { id?: string } | null)?.id;
}

export function getCrudRecordTitle<T>(
  { config, detailDrawerTitle }: RecordOptions<T>,
  item: T | null,
  title: string,
) {
  if (!item) return title;
  const row = item as Record<string, unknown>;
  return (
    (detailDrawerTitle ?? config?.detailDrawerTitle)?.(item) ??
    config?.getItemDisplayName?.(item) ??
    String(row.name ?? row.title ?? row.id ?? title)
  );
}

export function useCrudRecord<T>(props: RecordOptions<T>, items: readonly T[] | undefined) {
  const { config } = props;
  const recordExperienceConfig = config?.recordExperience;
  const [detailDrawerItem, setDetailDrawerItem] = useState<T | null>(null);
  const [recordPrefsOpen, setRecordPrefsOpen] = useState(false);
  const [recordHostIntent, setRecordHostIntent] = useState<RecordHostIntent>("view");
  const lastActivatedTriggerRef = useRef<HTMLElement | null>(null);
  const activeDetailDrawerItem = useMemo(() => {
    if (!detailDrawerItem) return null;
    const targetId = crudRecordId(detailDrawerItem);
    if (targetId == null) return detailDrawerItem;
    return items?.find((row) => String(crudRecordId(row)) === String(targetId)) ?? detailDrawerItem;
  }, [detailDrawerItem, items]);
  const closeDetailDrawer = useCallback(() => {
    setDetailDrawerItem(null);
    setRecordHostIntent("view");
  }, []);
  const recordExperienceRowHref = props.getRowHref ?? config?.getRowHref;
  const hasFullPageRecordTarget = Boolean(
    recordExperienceConfig?.onNavigateFullPage ||
    recordExperienceRowHref ||
    recordExperienceConfig?.capability?.getCanonicalHref,
  );
  const resolvedRecordCapability = useMemo<RecordExperienceCapability>(() => {
    const defaultViewModes: RecordViewMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "split_view", "dialog", "expanded_row", "full_page"]
      : ["side_sheet", "split_view", "dialog", "expanded_row"];
    const defaultEditModes: RecordEditMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "dialog", "full_page"]
      : ["side_sheet", "dialog"];
    return {
      registryKey: recordExperienceConfig?.registryKey ?? config?.resource ?? "generic.crud",
      allowedViewModes: defaultViewModes,
      allowedEditModes: defaultEditModes,
      domainDefaultView: "side_sheet",
      domainDefaultEdit: "dialog",
      ...(recordExperienceRowHref
        ? {
            getCanonicalHref: (recordId: string) =>
              recordExperienceRowHref({ id: recordId } as unknown as T) ?? "",
          }
        : {}),
      ...(recordExperienceConfig?.capability ?? {}),
    };
  }, [
    config?.resource,
    hasFullPageRecordTarget,
    recordExperienceConfig?.capability,
    recordExperienceConfig?.registryKey,
    recordExperienceRowHref,
  ]);
  const syncedRecordPrefs = useSyncedRecordDisplayPreferences({
    capability: resolvedRecordCapability,
    containerWidth: recordExperienceConfig?.containerWidthOverride ?? 1280,
    enabled: Boolean(recordExperienceConfig),
  });
  const openRecordForView = useCallback((row: T) => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      lastActivatedTriggerRef.current = document.activeElement;
    }
    setRecordHostIntent("view");
    setDetailDrawerItem(row);
  }, []);

  return {
    activeDetailDrawerItem,
    closeDetailDrawer,
    openRecordForView,
    setDetailDrawerItem,
    recordHostIntent,
    setRecordHostIntent,
    recordPrefsOpen,
    setRecordPrefsOpen,
    lastActivatedTriggerRef,
    resolvedRecordCapability,
    syncedRecordPrefs,
  };
}
