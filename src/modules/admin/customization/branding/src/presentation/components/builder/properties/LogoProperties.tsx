import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Slider } from "@core/ui/slider";
import { ImageUploadField } from "@core/ui/image-upload-field";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function LogoProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <ImageUploadField
        value={(props.src as string) || ""}
        onChange={(url) => onUpdateProps({ src: url })}
        label={t("studio.builder.props.logoImage")}
        description={t("studio.builder.props.logoImageDesc")}
        maxSizeBytes={2 * 1024 * 1024}
      />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.maxWidthPx")}
          </Label>
          <Input
            type="number"
            min={50}
            max={400}
            value={(props.maxWidth as number) || 200}
            onChange={(e) => onUpdateProps({ maxWidth: parseInt(e.target.value, 10) || 200 })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.shape")}</Label>
          <Select
            value={(props.shape as string) || "auto"}
            onValueChange={(v) => onUpdateProps({ shape: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto" className="text-xs">
                {t("studio.builder.props.shapeAuto")}
              </SelectItem>
              <SelectItem value="circle" className="text-xs">
                {t("studio.builder.props.shapeCircle")}
              </SelectItem>
              <SelectItem value="square" className="text-xs">
                {t("studio.builder.props.shapeSquare")}
              </SelectItem>
              <SelectItem value="rounded" className="text-xs">
                {t("studio.builder.props.shapeRounded")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.linkUrl")}</Label>
        <Input
          value={(props.linkUrl as string) || ""}
          onChange={(e) => onUpdateProps({ linkUrl: e.target.value })}
          placeholder="https://..."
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
