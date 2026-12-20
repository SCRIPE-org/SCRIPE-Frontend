import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ColorInput } from "../../ColorInput";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function DividerProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.dividerType")}
          </Label>
          <Select
            value={(props.style as string) || "line"}
            onValueChange={(v) => onUpdateProps({ style: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="line" className="text-xs">
                {t("studio.builder.props.dividerTypeLine")}
              </SelectItem>
              <SelectItem value="space" className="text-xs">
                {t("studio.builder.props.dividerTypeSpace")}
              </SelectItem>
              <SelectItem value="dots" className="text-xs">
                {t("studio.builder.props.dividerTypeDots")}
              </SelectItem>
              <SelectItem value="gradient" className="text-xs">
                {t("studio.builder.props.dividerTypeGradient")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.lineStyle")}</Label>
          <Select
            value={(props.lineStyle as string) || "solid"}
            onValueChange={(v) => onUpdateProps({ lineStyle: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="solid" className="text-xs">
                {t("studio.builder.props.lineStyleSolid")}
              </SelectItem>
              <SelectItem value="dashed" className="text-xs">
                {t("studio.builder.props.lineStyleDashed")}
              </SelectItem>
              <SelectItem value="dotted" className="text-xs">
                {t("studio.builder.props.lineStyleDotted")}
              </SelectItem>
              <SelectItem value="double" className="text-xs">
                {t("studio.builder.props.lineStyleDouble")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <ColorInput
          label={t("studio.builder.props.color")}
          value={(props.color as string) !== "inherit" ? (props.color as string) || "" : ""}
          onChange={(v) => onUpdateProps({ color: v })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.thicknessPx")}
          </Label>
          <Input
            type="number"
            min={1}
            max={10}
            value={(props.thickness as number) || 1}
            onChange={(e) => onUpdateProps({ thickness: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.widthPercent")}
          </Label>
          <Input
            type="number"
            min={10}
            max={100}
            value={(props.widthPercent as number) || 100}
            onChange={(e) => onUpdateProps({ widthPercent: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.marginYPx")}</Label>
        <Input
          type="number"
          min={0}
          max={60}
          value={(props.marginY as number) || 16}
          onChange={(e) => onUpdateProps({ marginY: parseInt(e.target.value, 10) })}
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}
