"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  type Active,
  type Over,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";
import { Plus, LayoutGrid } from "lucide-react";
import { Button } from "@core/ui/button";
import type { ResolvedQueryUiState } from "@core/query/queryUiStateTypes";
import { useI18n } from "@core/providers/i18n-provider";
import type {
  TenantOverviewLayout,
  TenantOverviewWidgetItem,
  TenantWidgetColSpan,
} from "./tenantCustomizationTypes";
import type { TenantOverviewData, TenantLoginActivityItem } from "./tenantTypes";
import { TenantWidgetCardWrapper } from "./TenantWidgetCardWrapper";
import { TenantWidgetRenderer } from "./TenantWidgetRenderer";
import { TenantWidgetSettingsDialog } from "./TenantWidgetSettingsDialog";
import { TenantWidgetLibraryDialog } from "./TenantWidgetLibraryDialog";
import {
  getWidgetDefinition,
  isWidgetEligible,
  type WidgetAccessContext,
} from "./tenantWidgetRegistry";

const FAIL_CLOSED_WIDGET_ACCESS: WidgetAccessContext = {
  hasPermission: () => false,
};

interface TenantDashboardGridProps {
  layout: TenantOverviewLayout;
  data: TenantOverviewData;
  loginActivity?: TenantLoginActivityItem[];
  isPresentationMode?: boolean;
  isEditing: boolean;
  onLayoutChange: (newLayout: TenantOverviewLayout) => void;
  isLibraryOpen: boolean;
  setIsLibraryOpen: (open: boolean) => void;
  /** Authorization & module entitlement context (fails closed when omitted). */
  widgetAccess?: WidgetAccessContext;
  /** Optional per-widget semantic query UI state map (`UX-DEC-02`). */
  widgetUiStates?: Record<string, Pick<ResolvedQueryUiState<unknown, unknown>, "state" | "error">>;
  /** Optional retry callback forwarded to widget-level ErrorMessage frames. */
  onRetry?: () => void;
}

export function TenantDashboardGrid({
  layout,
  data,
  loginActivity,
  isPresentationMode,
  isEditing,
  onLayoutChange,
  isLibraryOpen,
  setIsLibraryOpen,
  widgetAccess = FAIL_CLOSED_WIDGET_ACCESS,
  widgetUiStates,
  onRetry,
}: TenantDashboardGridProps) {
  const { t } = useI18n();

  // Active dragging widget id
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  // Widget settings dialog state
  const [configuringWidget, setConfiguringWidget] = useState<TenantOverviewWidgetItem | null>(null);

  // Dnd-kit sensors supporting both pointer drag (distance guarded) and keyboard reordering
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const accessibilityConfig = useMemo(() => {
    const resolveWidgetTitle = (id: string): string => {
      const widget = layout.widgets.find((w) => w.id === id);
      if (!widget) return id;
      if (widget.customTitle?.trim()) return widget.customTitle.trim();
      const titleKey = getWidgetDefinition(widget.widgetId)?.titleKey;
      return titleKey ? t(titleKey) : widget.widgetId;
    };

    return {
      screenReaderInstructions: {
        draggable: t("tenantCommandCenter.customization.dndInstructions"),
      },
      announcements: {
        onDragStart: ({ active }: { active: Active }) =>
          t("tenantCommandCenter.customization.dndPickedUp", {
            name: resolveWidgetTitle(String(active.id)),
          }),
        onDragOver: ({ active, over }: { active: Active; over: Over | null }) => {
          if (!over) return undefined;
          return t("tenantCommandCenter.customization.dndOverTarget", {
            name: resolveWidgetTitle(String(active.id)),
            target: resolveWidgetTitle(String(over.id)),
          });
        },
        onDragEnd: ({ active, over }: { active: Active; over: Over | null }) => {
          const name = resolveWidgetTitle(String(active.id));
          if (!over) {
            return t("tenantCommandCenter.customization.dndCancelled", { name });
          }
          return t("tenantCommandCenter.customization.dndDropped", {
            name,
            target: resolveWidgetTitle(String(over.id)),
          });
        },
        onDragCancel: ({ active }: { active: Active }) =>
          t("tenantCommandCenter.customization.dndCancelled", {
            name: resolveWidgetTitle(String(active.id)),
          }),
      },
    };
  }, [layout.widgets, t]);

  const activeDragItem = activeDragId ? layout.widgets.find((w) => w.id === activeDragId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);

    if (over && active.id !== over.id) {
      const oldIndex = layout.widgets.findIndex((w) => w.id === active.id);
      const newIndex = layout.widgets.findIndex((w) => w.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const reorderedWidgets = arrayMove(layout.widgets, oldIndex, newIndex);
        onLayoutChange({
          ...layout,
          widgets: reorderedWidgets,
        });
      }
    }
  };

  const handleResize = (widgetInstanceId: string, colSpan: TenantWidgetColSpan) => {
    const updated = layout.widgets.map((w) => (w.id === widgetInstanceId ? { ...w, colSpan } : w));
    onLayoutChange({ ...layout, widgets: updated });
  };

  const handleRemove = (widgetInstanceId: string) => {
    const updated = layout.widgets.filter((w) => w.id !== widgetInstanceId);
    onLayoutChange({ ...layout, widgets: updated });
  };

  const handleSaveSettings = (
    widgetInstanceId: string,
    updates: {
      customTitle?: string;
      colSpan: TenantWidgetColSpan;
      settings?: Record<string, unknown>;
    },
  ) => {
    const updated = layout.widgets.map((w) =>
      w.id === widgetInstanceId ? { ...w, ...updates } : w,
    );
    onLayoutChange({ ...layout, widgets: updated });
  };

  const handleAddWidget = (widgetId: Parameters<typeof getWidgetDefinition>[0]) => {
    const definition = getWidgetDefinition(widgetId);
    if (!definition || !isWidgetEligible(definition, widgetAccess)) return;

    const newInstanceId = `widget-${widgetId}-${Date.now()}`;
    const newWidget: TenantOverviewWidgetItem = {
      id: newInstanceId,
      widgetId,
      colSpan: definition.defaultColSpan,
      visible: true,
    };

    onLayoutChange({
      ...layout,
      widgets: [...layout.widgets, newWidget],
    });
  };

  const handleRemoveByWidgetId = (widgetId: Parameters<typeof getWidgetDefinition>[0]) => {
    const target = layout.widgets.find((w) => w.widgetId === widgetId);
    if (target) {
      handleRemove(target.id);
    }
  };

  const visibleWidgets = useMemo(
    () =>
      layout.widgets.filter(
        (w) => w.visible && isWidgetEligible(getWidgetDefinition(w.widgetId), widgetAccess),
      ),
    [layout.widgets, widgetAccess],
  );

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        accessibility={accessibilityConfig}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={visibleWidgets.map((w) => w.id)} strategy={rectSortingStrategy}>
          {visibleWidgets.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-nx-lg border-2 border-dashed border-nx-line bg-nx-raised p-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-nx-md bg-nx-accent-wash text-nx-accent">
                <LayoutGrid className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-nx-ink">
                {t("tenantCommandCenter.grid.emptyTitle") || "Your overview layout is empty"}
              </h3>
              <p className="mb-4 mt-1 max-w-sm text-xs text-nx-ink-3">
                {t("tenantCommandCenter.grid.emptySubtitle") ||
                  "Add widgets from the widget library to customize your organization control center."}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsLibraryOpen(true)}
                className="gap-1.5 font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>{t("tenantCommandCenter.library.addWidget") || "Add Widget"}</span>
              </Button>
            </div>
          ) : (
            <div className="tenant-dashboard-grid">
              {visibleWidgets.map((item) => (
                <TenantWidgetCardWrapper
                  key={item.id}
                  item={item}
                  isEditing={isEditing}
                  onRemove={handleRemove}
                  onResize={handleResize}
                  onConfigure={setConfiguringWidget}
                >
                  <TenantWidgetRenderer
                    item={item}
                    data={data}
                    loginActivity={loginActivity}
                    isPresentationMode={isPresentationMode}
                    uiState={widgetUiStates?.[item.widgetId]}
                    onRetry={onRetry}
                  />
                </TenantWidgetCardWrapper>
              ))}
            </div>
          )}
        </SortableContext>

        {/* Drag Overlay Ghost */}
        <DragOverlay adjustScale={false}>
          {activeDragItem ? (
            <div className="cursor-grabbing rounded-nx-lg border-2 border-nx-accent bg-nx-surface p-3 opacity-95 shadow-nx-modal">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-nx-ink">
                  {activeDragItem.customTitle ||
                    getWidgetDefinition(activeDragItem.widgetId)?.titleKey ||
                    activeDragItem.widgetId}
                </span>
                <span className="rounded-nx-sm bg-nx-accent-wash px-1.5 py-0.5 text-[11px] font-semibold text-nx-accent">
                  {t("tenantCommandCenter.customization.moving")}
                </span>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Widget Settings Dialog */}
      <TenantWidgetSettingsDialog
        isOpen={configuringWidget !== null}
        onClose={() => setConfiguringWidget(null)}
        widgetItem={configuringWidget}
        onSave={handleSaveSettings}
      />

      {/* Widget Library Dialog */}
      <TenantWidgetLibraryDialog
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        currentWidgets={layout.widgets}
        onAddWidget={handleAddWidget}
        onRemoveWidget={handleRemoveByWidgetId}
        widgetAccess={widgetAccess}
      />
    </>
  );
}
