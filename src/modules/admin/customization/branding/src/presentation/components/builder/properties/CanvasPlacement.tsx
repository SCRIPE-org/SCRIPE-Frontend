import { cn } from "@/core/common/utils";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Lock, Unlock } from "lucide-react";
import type {
  CanvasComponent,
  GridAlignment,
  PositionMode,
} from "../../../../domain/entities/CanvasComponent";
import { useI18n } from "@core/providers/i18n-provider";

export interface CanvasPlacementProps {
  component: CanvasComponent;
  positionMode: PositionMode;
  onUpdate: (id: string, updates: Partial<CanvasComponent>) => void;
  onLock: (id: string) => void;
  onUnlock: (id: string) => void;
  onResize: (id: string, width: number, height: number) => void;
}
const ALIGNMENT_VALUES: GridAlignment[] = ["start", "center", "end"];

/** Translate a grid-alignment value into its display label. */
function alignmentLabel(t: (key: string) => string, value: GridAlignment): string {
  switch (value) {
    case "start":
      return t("studio.builder.props.optionStart");
    case "end":
      return t("studio.builder.props.optionEnd");
    default:
      return t("studio.builder.props.optionCenter");
  }
}

/** Parse "N / M" grid string into [start, end] */
function parseGridSpan(span: string): [number, number] {
  const match = span.match(/(\d+)\s*\/\s*(\d+)/);
  if (match) return [parseInt(match[1], 10), parseInt(match[2], 10)];
  return [1, 2];
}

export function CanvasPlacement({
  minWidth = 40,
  minHeight = 20,
  component,
  positionMode,
  onUpdate,
  onLock,
  onUnlock,
  onResize,
}: CanvasPlacementProps & { minWidth?: number; minHeight?: number }) {
  const { t } = useI18n();
  const [colStart, colEnd] = parseGridSpan(component.gridColumn);
  const [rowStart, rowEnd] = parseGridSpan(component.gridRow);
  const isAbsolute = positionMode === "absolute";
  return isAbsolute ? (
    <>
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
          {t("studio.builder.props.position")}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => (component.locked ? onUnlock(component.id) : onLock(component.id))}
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-nx-sm p-0 transition-colors duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none",
            component.locked
              ? "bg-destructive/10 text-nx-danger hover:bg-destructive/15 hover:text-nx-danger"
              : "text-nx-ink-3 hover:bg-nx-hover",
          )}
          title={component.locked ? t("studio.builder.unlock") : t("studio.builder.lock")}
          aria-label={component.locked ? t("studio.builder.unlock") : t("studio.builder.lock")}
        >
          {component.locked ? (
            <Lock className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Unlock className="h-3 w-3" aria-hidden="true" />
          )}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.posX")}</Label>
          <Input
            type="number"
            min={0}
            value={component.x}
            onChange={(e) => onUpdate(component.id, { x: parseInt(e.target.value, 10) || 0 })}
            className="h-8 font-mono text-xs"
            disabled={component.locked}
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.posY")}</Label>
          <Input
            type="number"
            min={0}
            value={component.y}
            onChange={(e) => onUpdate(component.id, { y: parseInt(e.target.value, 10) || 0 })}
            className="h-8 font-mono text-xs"
            disabled={component.locked}
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.dimW")}</Label>
          <Input
            type="number"
            min={minWidth}
            value={component.width || ""}
            onChange={(e) =>
              onResize(component.id, parseInt(e.target.value, 10) || 200, component.height || 0)
            }
            className="h-8 font-mono text-xs"
            disabled={component.locked}
            placeholder="auto"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.dimH")}</Label>
          <Input
            type="number"
            min={minHeight}
            value={component.height || ""}
            onChange={(e) =>
              onResize(component.id, component.width || 200, parseInt(e.target.value, 10) || 0)
            }
            className="h-8 font-mono text-xs"
            disabled={component.locked}
            placeholder="auto"
          />
        </div>
      </div>
    </>
  ) : (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-nx-ink-3">
        {t("studio.builder.props.gridPlacement")}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.colStart")}</Label>
          <Input
            type="number"
            min={1}
            max={12}
            value={colStart}
            onChange={(e) =>
              onUpdate(component.id, { gridColumn: `${e.target.value} / ${colEnd}` })
            }
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.colEnd")}</Label>
          <Input
            type="number"
            min={2}
            max={13}
            value={colEnd}
            onChange={(e) =>
              onUpdate(component.id, { gridColumn: `${colStart} / ${e.target.value}` })
            }
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.rowStart")}</Label>
          <Input
            type="number"
            min={1}
            max={20}
            value={rowStart}
            onChange={(e) => onUpdate(component.id, { gridRow: `${e.target.value} / ${rowEnd}` })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.rowEnd")}</Label>
          <Input
            type="number"
            min={2}
            max={21}
            value={rowEnd}
            onChange={(e) => onUpdate(component.id, { gridRow: `${rowStart} / ${e.target.value}` })}
            className="h-8 text-xs"
          />
        </div>
      </div>

      {/* Alignment */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.hAlign")}</Label>
          <Select
            value={component.alignment}
            onValueChange={(v) => onUpdate(component.id, { alignment: v as GridAlignment })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALIGNMENT_VALUES.map((value) => (
                <SelectItem key={value} value={value} className="text-xs">
                  {alignmentLabel(t, value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.vAlign")}</Label>
          <Select
            value={component.verticalAlignment}
            onValueChange={(v) => onUpdate(component.id, { verticalAlignment: v as GridAlignment })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ALIGNMENT_VALUES.map((value) => (
                <SelectItem key={value} value={value} className="text-xs">
                  {alignmentLabel(t, value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );
}
