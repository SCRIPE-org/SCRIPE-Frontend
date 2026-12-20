import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function ForgotFormProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      {[
        { key: "showBackToLogin", label: t("studio.builder.props.showBackToLogin") },
        { key: "showIcon", label: t("studio.builder.props.showKeyIcon") },
      ].map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between">
          <span className="text-xs text-nx-ink">{label}</span>
          <Switch
            checked={Boolean(props[key] ?? true)}
            onCheckedChange={(checked) => onUpdateProps({ [key]: checked })}
          />
        </div>
      ))}
      <div>
        <Label className="text-[10px] text-nx-ink-3">
          {t("studio.builder.props.descriptionText")}
        </Label>
        <Input
          value={(props.description as string) || ""}
          onChange={(e) => onUpdateProps({ description: e.target.value })}
          placeholder={t("studio.builder.props.forgotDescriptionPlaceholder")}
          className="h-8 text-xs"
        />
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.buttonLabel")}</Label>
        <Input
          value={(props.buttonLabel as string) || ""}
          onChange={(e) => onUpdateProps({ buttonLabel: e.target.value })}
          placeholder={t("studio.builder.props.forgotButtonPlaceholder")}
          className="h-8 text-xs"
        />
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
    </div>
  );
}
