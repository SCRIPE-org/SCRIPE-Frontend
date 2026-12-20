import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ColorInput } from "../../ColorInput";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function CtaButtonProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.label")}</Label>
        <Input
          value={(props.label as string) || ""}
          onChange={(e) => onUpdateProps({ label: e.target.value })}
          placeholder={t("studio.builder.comp.ctaButton")}
          className="h-8 text-xs"
        />
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.linkUrl")}</Label>
        <Input
          value={(props.url as string) || ""}
          onChange={(e) => onUpdateProps({ url: e.target.value })}
          placeholder="https://..."
          className="h-8 text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.variant")}</Label>
          <Select
            value={(props.variant as string) || "default"}
            onValueChange={(v) => onUpdateProps({ variant: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default" className="text-xs">
                {t("studio.builder.props.ctaVariantFilled")}
              </SelectItem>
              <SelectItem value="outline" className="text-xs">
                {t("studio.builder.props.ctaVariantOutline")}
              </SelectItem>
              <SelectItem value="ghost" className="text-xs">
                {t("studio.builder.props.ctaVariantGhost")}
              </SelectItem>
              <SelectItem value="secondary" className="text-xs">
                {t("studio.builder.props.ctaVariantSecondary")}
              </SelectItem>
              <SelectItem value="destructive" className="text-xs">
                {t("studio.builder.props.ctaVariantDestructive")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.size")}</Label>
          <Select
            value={(props.size as string) || "md"}
            onValueChange={(v) => onUpdateProps({ size: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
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
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-xs text-nx-ink">{t("studio.builder.props.fullWidth")}</span>
        <Switch
          checked={Boolean(props.fullWidth)}
          onCheckedChange={(checked) => onUpdateProps({ fullWidth: checked })}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.borderRadiusPx")}
          </Label>
          <Input
            type="number"
            min={0}
            max={50}
            value={(props.borderRadius as number) ?? 8}
            onChange={(e) => onUpdateProps({ borderRadius: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.iconPosition")}
          </Label>
          <Select
            value={(props.iconPosition as string) || "none"}
            onValueChange={(v) => onUpdateProps({ iconPosition: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none" className="text-xs">
                {t("studio.builder.props.iconPositionNone")}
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
      <div>
        <ColorInput
          label={t("studio.builder.props.bgColor")}
          value={(props.bgColor as string) || ""}
          onChange={(v) => onUpdateProps({ bgColor: v })}
        />
      </div>
      <div>
        <ColorInput
          label={t("studio.builder.props.textColorField")}
          value={(props.textColor as string) || ""}
          onChange={(v) => onUpdateProps({ textColor: v })}
        />
      </div>
    </div>
  );
}
