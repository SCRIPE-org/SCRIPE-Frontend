import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ColorInput } from "../../ColorInput";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function LoginFormProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <Label className="text-[10px] font-semibold text-nx-ink-3">
        {t("studio.builder.props.visibilitySection")}
      </Label>
      {[
        { key: "showSocial", label: t("studio.builder.props.showSocial") },
        { key: "showRemember", label: t("studio.builder.props.showRemember") },
        { key: "showForgot", label: t("studio.builder.props.showForgot") },
        { key: "showRegister", label: t("studio.builder.props.showRegister") },
      ].map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between">
          <span className="text-xs text-nx-ink">{label}</span>
          <Switch
            checked={Boolean(props[key])}
            onCheckedChange={(checked) => onUpdateProps({ [key]: checked })}
          />
        </div>
      ))}
      <div className="border-nx-line border-t pt-2">
        <Label className="text-[10px] font-semibold text-nx-ink-3">
          {t("studio.builder.props.formStyleSection")}
        </Label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.style")}</Label>
          <Select
            value={(props.formStyle as string) || "card"}
            onValueChange={(v) => onUpdateProps({ formStyle: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="card" className="text-xs">
                {t("studio.builder.props.styleCard")}
              </SelectItem>
              <SelectItem value="flat" className="text-xs">
                {t("studio.builder.props.styleFlat")}
              </SelectItem>
              <SelectItem value="glass" className="text-xs">
                {t("studio.builder.props.styleGlass")}
              </SelectItem>
              <SelectItem value="bordered" className="text-xs">
                {t("studio.builder.props.styleBordered")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.borderRadius")}
          </Label>
          <Input
            type="number"
            min={0}
            max={32}
            value={(props.borderRadius as number) ?? 12}
            onChange={(e) => onUpdateProps({ borderRadius: parseInt(e.target.value, 10) })}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <div>
        <ColorInput
          label={t("studio.builder.props.cardBackground")}
          value={(props.cardBg as string) || ""}
          onChange={(v) => onUpdateProps({ cardBg: v })}
        />
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.paddingPx")}</Label>
        <Input
          type="number"
          min={0}
          max={60}
          value={(props.padding as number) ?? 24}
          onChange={(e) => onUpdateProps({ padding: parseInt(e.target.value, 10) })}
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}
