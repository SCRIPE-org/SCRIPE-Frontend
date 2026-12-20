import { Label } from "@core/ui/label";
import { Checkbox } from "@core/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function SocialLoginProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.providers")}</Label>
        <div className="mt-1 space-y-1.5">
          {["google", "microsoft", "github", "apple"].map((provider) => {
            const providers = (Array.isArray(props.providers) ? props.providers : []) as string[];
            return (
              <div key={provider} className="flex items-center gap-2">
                <Checkbox
                  id={`provider-${provider}`}
                  checked={providers.includes(provider)}
                  onCheckedChange={(checked) => {
                    const updated = checked
                      ? [...providers, provider]
                      : providers.filter((p) => p !== provider);
                    onUpdateProps({ providers: updated });
                  }}
                />
                {/* Provider names are brand names — not localized. */}
                <label
                  htmlFor={`provider-${provider}`}
                  className="cursor-pointer text-xs capitalize text-nx-ink"
                >
                  {provider}
                </label>
              </div>
            );
          })}
        </div>
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.layout")}</Label>
        <Select
          value={(props.layout as string) || "row"}
          onValueChange={(v) => onUpdateProps({ layout: v })}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="row" className="text-xs">
              {t("studio.builder.props.layoutRow")}
            </SelectItem>
            <SelectItem value="column" className="text-xs">
              {t("studio.builder.props.layoutColumn")}
            </SelectItem>
            <SelectItem value="grid" className="text-xs">
              {t("studio.builder.props.optionGrid")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
