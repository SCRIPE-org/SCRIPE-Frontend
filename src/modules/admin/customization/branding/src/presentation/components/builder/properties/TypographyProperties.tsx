import { cn } from "@/core/common/utils";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Slider } from "@core/ui/slider";
import { ColorInput } from "../../ColorInput";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function TypographyProperties({ type, props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.text")}</Label>
        <Input
          value={(props.text as string) || ""}
          onChange={(e) => onUpdateProps({ text: e.target.value })}
          placeholder={
            type === "heading"
              ? t("studio.builder.comp.headingDesc")
              : t("studio.builder.comp.subtitleDesc")
          }
          className="h-8 text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.fontSizePx")}
          </Label>
          <Input
            type="number"
            min={10}
            max={72}
            value={(props.fontSize as number) || (type === "heading" ? 32 : 16)}
            onChange={(e) => onUpdateProps({ fontSize: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.fontWeight")}
          </Label>
          <Select
            value={String((props.fontWeight as number) || (type === "heading" ? 700 : 400))}
            onValueChange={(v) => onUpdateProps({ fontWeight: parseInt(v, 10) })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[300, 400, 500, 600, 700, 800, 900].map((w) => (
                <SelectItem key={w} value={String(w)} className="text-xs">
                  {w}
                  {w === 400
                    ? ` (${t("studio.builder.props.fontWeightRegular")})`
                    : w === 700
                      ? ` (${t("studio.builder.props.fontWeightBold")})`
                      : ""}
                </SelectItem>
              ))}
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
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.textAlign")}</Label>
        <div className="mt-0.5 flex gap-1">
          {(
            [
              { value: "left", label: t("studio.builder.props.dirLeft") },
              { value: "center", label: t("studio.builder.props.optionCenter") },
              { value: "right", label: t("studio.builder.props.dirRight") },
            ] as const
          ).map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              variant="ghost"
              onClick={() => onUpdateProps({ textAlign: value })}
              className={cn(
                "h-7 flex-1 rounded-nx-sm border p-0 text-[10px] font-medium transition-colors duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none",
                (props.textAlign || "center") === value
                  ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                  : "border-nx-line bg-nx-ground text-nx-ink-3 hover:bg-nx-hover",
              )}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.textTransform")}
          </Label>
          <Select
            value={(props.textTransform as string) || "none"}
            onValueChange={(v) => onUpdateProps({ textTransform: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="text-xs">
                {t("studio.builder.props.optionNone")}
              </SelectItem>
              <SelectItem value="uppercase" className="text-xs">
                {t("studio.builder.props.transformUppercase")}
              </SelectItem>
              <SelectItem value="capitalize" className="text-xs">
                {t("studio.builder.props.transformCapitalize")}
              </SelectItem>
              <SelectItem value="lowercase" className="text-xs">
                {t("studio.builder.props.transformLowercase")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.letterSpacing")}
          </Label>
          <Input
            type="number"
            min={-2}
            max={10}
            step={0.5}
            value={(props.letterSpacing as number) || 0}
            onChange={(e) => onUpdateProps({ letterSpacing: parseFloat(e.target.value) })}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.lineHeight")}</Label>
        <Input
          type="number"
          min={0.8}
          max={3}
          step={0.1}
          value={(props.lineHeight as number) || 1.4}
          onChange={(e) => onUpdateProps({ lineHeight: parseFloat(e.target.value) })}
          className="h-8 text-xs"
        />
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.opacity")}</Label>
        <Slider
          value={[(props.opacity as number) ?? 100]}
          onValueChange={([v]) => onUpdateProps({ opacity: v })}
          min={0}
          max={100}
          step={1}
        />
        <span className="text-[9px] tabular-nums text-nx-ink-3">
          {(props.opacity as number) ?? 100}%
        </span>
      </div>
    </div>
  );
}
