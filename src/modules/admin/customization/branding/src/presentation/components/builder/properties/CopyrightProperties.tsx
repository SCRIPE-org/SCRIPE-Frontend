import { cn } from "@/core/common/utils";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Switch } from "@core/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ColorInput } from "../../ColorInput";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function CopyrightProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.text")}</Label>
        <Input
          value={(props.text as string) || ""}
          onChange={(e) => onUpdateProps({ text: e.target.value })}
          placeholder={t("studio.builder.comp.copyrightDesc")}
          className="h-8 text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.year")}</Label>
          <Select
            value={(props.year as string) || "auto"}
            onValueChange={(v) => onUpdateProps({ year: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto" className="text-xs">
                {t("studio.builder.props.yearAuto")}
              </SelectItem>
              <SelectItem value="2024" className="text-xs">
                2024
              </SelectItem>
              <SelectItem value="2025" className="text-xs">
                2025
              </SelectItem>
              <SelectItem value="2026" className="text-xs">
                2026
              </SelectItem>
              <SelectItem value="2027" className="text-xs">
                2027
              </SelectItem>
              <SelectItem value="2028" className="text-xs">
                2028
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.fontSize")}</Label>
          <Input
            type="number"
            min={8}
            max={18}
            value={(props.fontSize as number) || 12}
            onChange={(e) => onUpdateProps({ fontSize: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-nx-ink">{t("studio.builder.props.poweredBy")}</span>
        <Switch
          checked={Boolean(props.poweredBy)}
          onCheckedChange={(checked) => onUpdateProps({ poweredBy: checked })}
        />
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
    </div>
  );
}
