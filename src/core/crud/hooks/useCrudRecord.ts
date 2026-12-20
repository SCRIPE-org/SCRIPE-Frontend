import { useRouter } from "@core/routing/navigation";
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
  const optionalRouter = useRouter();
  const recordExperienceConfig = config?.recordExperience;
  const [detailDrawerItem, setDetailDrawerItem] = useState<T | null>(null);
  const [recordPrefsOpen, setRecordPrefsOpen] = useState(false);
  const [recordHostIntent, setRecordHostIntent] = useState<RecordHostIntent>("view");
  const [hostEditDirty, setHostEditDirty] = useState(false);
  const [pendingHostLeave, setPendingHostLeave] = useState<
    { kind: "close" } | { kind: "open"; row: T } | null
  >(null);
  const lastActivatedTriggerRef = useRef<HTMLElement | null>(null);
  const activeDetailDrawerItem = useMemo(() => {
    if (!detailDrawerItem) return null;
    const targetId = crudRecordId(detailDrawerItem);
    if (targetId == null) return detailDrawerItem;
    return items?.find((row) => String(crudRecordId(row)) === String(targetId)) ?? detailDrawerItem;
  }, [detailDrawerItem, items]);
  const closeDetailDrawerImmediate = useCallback(() => {
    setDetailDrawerItem(null);
    setRecordHostIntent("view");
    setHostEditDirty(false);
    setPendingHostLeave(null);
  }, [setDetailDrawerItem, setRecordHostIntent, setHostEditDirty, setPendingHostLeave]);
  const closeDetailDrawer = useCallback(() => {
    if (recordExperienceConfig && recordHostIntent === "edit" && hostEditDirty) {
      setPendingHostLeave({ kind: "close" });
      return;
    }
    closeDetailDrawerImmediate();
  }, [
    closeDetailDrawerImmediate,
    hostEditDirty,
    recordExperienceConfig,
    recordHostIntent,
    setPendingHostLeave,
  ]);
  const recordExperienceRowHref = props.getRowHref ?? config?.getRowHref;
  const hasFullPageRecordTarget = Boolean(
    recordExperienceConfig?.onNavigateFullPage ||
    recordExperienceRowHref ||
    recordExperienceConfig?.capability?.getCanonicalHref,
  );
  const { resource } = config ?? {};
  const { capability, registryKey } = recordExperienceConfig ?? {};
  const resolvedRecordCapability = useMemo<RecordExperienceCapability>(() => {
    const defaultViewModes: RecordViewMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "split_view", "dialog", "expanded_row", "full_page"]
      : ["side_sheet", "split_view", "dialog", "expanded_row"];
    const defaultEditModes: RecordEditMode[] = hasFullPageRecordTarget
      ? ["side_sheet", "dialog", "full_page"]
      : ["side_sheet", "dialog"];
    return {
      registryKey: registryKey ?? resource ?? "generic.crud",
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
      ...(capability ?? {}),
    };
  }, [resource, hasFullPageRecordTarget, capability, registryKey, recordExperienceRowHref]);
  const syncedRecordPrefs = useSyncedRecordDisplayPreferences({
    capability: resolvedRecordCapability,
    containerWidth: recordExperienceConfig?.containerWidthOverride ?? 1280,
    enabled: Boolean(recordExperienceConfig),
  });
  const openRecordForView = useCallback(
    (row: T) => {
      if (recordExperienceConfig && recordHostIntent === "edit" && hostEditDirty) {
        setPendingHostLeave({ kind: "open", row });
        return;
      }
      if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
        lastActivatedTriggerRef.current = document.activeElement;
      }
      setHostEditDirty(false);
      setRecordHostIntent("view");
      setDetailDrawerItem(row);
    },
    [
      hostEditDirty,
      recordExperienceConfig,
      recordHostIntent,
      setPendingHostLeave,
      setHostEditDirty,
      setRecordHostIntent,
      setDetailDrawerItem,
    ],
  );
  const handleHostNavigateFullPage =
    recordExperienceConfig && (recordExperienceConfig.onNavigateFullPage || recordExperienceRowHref)
      ? (record: T, href: string | null) => {
          if (recordExperienceConfig.onNavigateFullPage) {
            closeDetailDrawerImmediate();
            recordExperienceConfig.onNavigateFullPage(record, href);
            return;
          }
          const target = href || recordExperienceRowHref?.(record);
          if (target) {
            closeDetailDrawerImmediate();
            if (typeof optionalRouter?.push === "function") {
              optionalRouter.push(target);
            } else if (
              typeof window !== "undefined" &&
              target.startsWith("/") &&
              !target.startsWith("//")
            ) {
              window.location.assign(target);
            }
          }
        }
      : undefined;
  function discardHostChanges() {
    const pending = pendingHostLeave;
    setPendingHostLeave(null);
    setHostEditDirty(false);
    if (!pending) return;
    if (pending.kind === "close") {
      closeDetailDrawerImmediate();
    } else {
      setRecordHostIntent("view");
      setDetailDrawerItem(pending.row);
    }
  }
  return {
    activeDetailDrawerItem,
    handleHostNavigateFullPage,
    closeDetailDrawerImmediate,
    setHostEditDirty,
    pendingHostLeave,
    setPendingHostLeave,
    discardHostChanges,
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
