import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Trash2 } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function FeatureListProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  const featureItems = (Array.isArray(props.items) ? props.items : []) as Array<{
    title: string;
    desc?: string;
  }>;
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.variant")}</Label>
        <Select
          value={(props.variant as string) || "list"}
          onValueChange={(v) => onUpdateProps({ variant: v })}
        >
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="list" className="text-xs">
              {t("studio.builder.props.variantList")}
            </SelectItem>
            <SelectItem value="grid" className="text-xs">
              {t("studio.builder.props.optionGrid")}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.maxItems")}</Label>
        <Input
          type="number"
          min={1}
          max={12}
          value={(props.maxItems as number) || 6}
          onChange={(e) => onUpdateProps({ maxItems: parseInt(e.target.value, 10) || 6 })}
          className="h-8 text-xs"
        />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.items")}</Label>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              const newItems = [
                ...featureItems,
                { title: `Feature ${featureItems.length + 1}`, desc: "" },
              ];
              onUpdateProps({ items: newItems });
            }}
            className="h-auto p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-ink motion-reduce:transition-none"
          >
            + {t("studio.builder.props.addItem")}
          </Button>
        </div>
        {featureItems.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-1 rounded-nx-sm border border-nx-line bg-nx-raised p-1.5"
          >
            <div className="flex-1 space-y-1">
              <Input
                value={item.title || ""}
                onChange={(e) => {
                  const updated = [...featureItems];
                  updated[idx] = { ...updated[idx], title: e.target.value };
                  onUpdateProps({ items: updated });
                }}
                placeholder={t("studio.builder.props.featureTitle")}
                className="h-6 text-[10px]"
              />
              <Input
                value={item.desc || ""}
                onChange={(e) => {
                  const updated = [...featureItems];
                  updated[idx] = { ...updated[idx], desc: e.target.value };
                  onUpdateProps({ items: updated });
                }}
                placeholder={t("studio.builder.props.featureDesc")}
                className="h-6 text-[10px]"
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                const updated = featureItems.filter((_, i) => i !== idx);
                onUpdateProps({ items: updated });
              }}
              className="mt-0.5 h-auto w-auto shrink-0 p-0.5 text-nx-ink-3 transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-danger motion-reduce:transition-none"
              aria-label={t("studio.builder.props.removeItem")}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </Button>
          </div>
        ))}
        {featureItems.length === 0 && (
          <p className="text-[10px] italic text-nx-ink-3">{t("studio.builder.props.noItems")}</p>
        )}
      </div>
    </div>
  );
}
