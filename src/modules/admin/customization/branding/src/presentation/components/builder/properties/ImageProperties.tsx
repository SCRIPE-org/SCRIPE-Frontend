import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Slider } from "@core/ui/slider";
import { ImageUploadField } from "@core/ui/image-upload-field";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function ImageProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <ImageUploadField
        value={(props.src as string) || ""}
        onChange={(url) => onUpdateProps({ src: url })}
        label={t("studio.builder.props.imageSource")}
        description={t("studio.builder.props.imageSourceDesc")}
      />
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.altText")}</Label>
        <Input
          value={(props.alt as string) || ""}
          onChange={(e) => onUpdateProps({ alt: e.target.value })}
          className="h-8 text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.objectFit")}</Label>
          <Select
            value={(props.objectFit as string) || "cover"}
            onValueChange={(v) => onUpdateProps({ objectFit: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cover" className="text-xs">
                {t("studio.builder.props.objectFitCover")}
              </SelectItem>
              <SelectItem value="contain" className="text-xs">
                {t("studio.builder.props.objectFitContain")}
              </SelectItem>
              <SelectItem value="fill" className="text-xs">
                {t("studio.builder.props.objectFitFill")}
              </SelectItem>
              <SelectItem value="none" className="text-xs">
                {t("studio.builder.props.optionNone")}
              </SelectItem>
              <SelectItem value="scale-down" className="text-xs">
                {t("studio.builder.props.objectFitScaleDown")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.objectPosition")}
          </Label>
          <Select
            value={(props.objectPosition as string) || "center"}
            onValueChange={(v) => onUpdateProps({ objectPosition: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="center" className="text-xs">
                {t("studio.builder.props.optionCenter")}
              </SelectItem>
              <SelectItem value="top" className="text-xs">
                {t("studio.builder.props.dirTop")}
              </SelectItem>
              <SelectItem value="bottom" className="text-xs">
                {t("studio.builder.props.dirBottom")}
              </SelectItem>
              <SelectItem value="left" className="text-xs">
                {t("studio.builder.props.dirLeft")}
              </SelectItem>
              <SelectItem value="right" className="text-xs">
                {t("studio.builder.props.dirRight")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.borderRadiusPx")}
          </Label>
          <Input
            type="number"
            min={0}
            max={200}
            value={(props.borderRadius as number) || 8}
            onChange={(e) => onUpdateProps({ borderRadius: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.shadowLabel")}
          </Label>
          <Select
            value={(props.shadow as string) || "none"}
            onValueChange={(v) => onUpdateProps({ shadow: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="text-xs">
                {t("studio.builder.props.optionNone")}
              </SelectItem>
              <SelectItem value="sm" className="text-xs">
                {t("studio.builder.props.scaleSmall")}
              </SelectItem>
              <SelectItem value="md" className="text-xs">
                {t("studio.builder.props.scaleMedium")}
              </SelectItem>
              <SelectItem value="lg" className="text-xs">
                {t("studio.builder.props.scaleLarge")}
              </SelectItem>
              <SelectItem value="xl" className="text-xs">
                {t("studio.builder.props.scaleExtraLarge")}
              </SelectItem>
              <SelectItem value="2xl" className="text-xs">
                {t("studio.builder.props.scaleDramatic")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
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
