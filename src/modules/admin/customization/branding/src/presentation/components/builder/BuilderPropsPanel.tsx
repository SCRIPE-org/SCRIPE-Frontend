/**
 * BuilderPropsPanel — Properties editor for the selected canvas component
 *
 * Shows grid placement controls and component-specific props.
 * Renders dynamically based on the selected component's type.
 */
"use client";

import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Trash2, Eye, EyeOff, Copy, ArrowUp, ArrowDown } from "lucide-react";
import { COMPONENT_CATALOG } from "../../../domain/entities/CanvasComponent";
import { useI18n } from "@core/providers/i18n-provider";
import { CanvasPlacement, type CanvasPlacementProps } from "./properties/CanvasPlacement";
import { ComponentProperties } from "./properties/ComponentProperties";
interface BuilderPropsPanelProps extends CanvasPlacementProps {
  onUpdateProps: (id: string, props: Record<string, unknown>) => void;
  onRemove: (id: string) => boolean;
  onDuplicate: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onReorderZ: (id: string, direction: "forward" | "back") => void;
}
export function BuilderPropsPanel({
  component,
  positionMode,
  onUpdate,
  onUpdateProps,
  onRemove,
  onDuplicate,
  onToggleVisibility,
  onReorderZ,
  onLock,
  onUnlock,
  onResize,
}: BuilderPropsPanelProps) {
  const { t } = useI18n();
  const catalog = COMPONENT_CATALOG.find((c) => c.type === component.type);
  const visibilityLabel = t("studio.builder.visibility");

  return (
    <div className="mt-4 space-y-4 border-t border-nx-line pt-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-nx-ink">
          {t(catalog?.labelKey || "") || component.type}
        </p>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onToggleVisibility(component.id)}
            className="flex h-7 w-7 items-center justify-center rounded-nx-sm p-0 transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
            title={visibilityLabel}
            aria-label={visibilityLabel}
          >
            {component.visible ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDuplicate(component.id)}
            className="flex h-7 w-7 items-center justify-center rounded-nx-sm p-0 transition-colors duration-nx-micro ease-nx-enter hover:bg-nx-hover focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
            title={t("studio.builder.duplicate")}
            aria-label={t("studio.builder.duplicate")}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          {!catalog?.required && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onRemove(component.id)}
              className="flex h-7 w-7 items-center justify-center rounded-nx-sm p-0 text-nx-danger transition-colors duration-nx-micro ease-nx-enter hover:bg-destructive/10 hover:text-nx-danger focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
              title={t("studio.builder.remove")}
              aria-label={t("studio.builder.remove")}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>

      {/* Position Section */}
      <div className="space-y-3">
        <CanvasPlacement
          minWidth={catalog?.minWidth || undefined}
          minHeight={catalog?.minHeight || undefined}
          component={component}
          positionMode={positionMode}
          onUpdate={onUpdate}
          onLock={onLock}
          onUnlock={onUnlock}
          onResize={onResize}
        />
        {/* Z-Order */}
        <div className="flex items-center gap-2">
          <Label className="flex-1 text-[10px] text-nx-ink-3">
            {t("studio.builder.props.zIndex")}
          </Label>
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => onReorderZ(component.id, "forward")}
            aria-label={t("studio.builder.bringForward")}
          >
            <ArrowUp className="h-3 w-3" aria-hidden="true" />
          </Button>
          <span className="w-6 text-center font-mono text-xs tabular-nums">{component.zIndex}</span>
          <Button
            variant="outline"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={() => onReorderZ(component.id, "back")}
            aria-label={t("studio.builder.sendBack")}
          >
            <ArrowDown className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Component-Specific Props */}
      <div className="space-y-3 border-t border-nx-line pt-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
          {t("studio.builder.props.componentSettings")}
        </p>
        <ComponentProperties
          type={component.type}
          props={component.props}
          onUpdateProps={(newProps) => onUpdateProps(component.id, newProps)}
        />
      </div>
    </div>
  );
}
