import { cn } from "@/core/common/utils";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ImageUploadField } from "@core/ui/image-upload-field";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function TestimonialProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.quote")}</Label>
        <Textarea
          value={(props.quote as string) || ""}
          onChange={(e) => onUpdateProps({ quote: e.target.value })}
          placeholder={t("studio.builder.comp.testimonialDesc")}
          className="h-20 resize-none text-xs"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.author")}</Label>
          <Input
            value={(props.author as string) || ""}
            onChange={(e) => onUpdateProps({ author: e.target.value })}
            className="h-8 text-xs"
          />
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.role")}</Label>
          <Input
            value={(props.role as string) || ""}
            onChange={(e) => onUpdateProps({ role: e.target.value })}
            className="h-8 text-xs"
          />
        </div>
      </div>
      <ImageUploadField
        value={(props.avatar as string) || ""}
        onChange={(url) => onUpdateProps({ avatar: url })}
        label={t("studio.builder.props.avatar")}
        description={t("studio.builder.props.avatarDesc")}
      />
      <div>
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.rating")}</Label>
        <div className="mt-0.5 flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((star) => (
            <Button
              key={star}
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onUpdateProps({ rating: star })}
              className={cn(
                "h-auto w-auto p-0 text-lg transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none",
                star <= ((props.rating as number) || 0)
                  ? "text-warning hover:text-warning"
                  : "text-nx-ink-3 hover:text-warning/70",
              )}
              aria-label={t("studio.builder.props.ratingValue", { count: star })}
            >
              ★
            </Button>
          ))}
          <Button
            type="button"
            variant="ghost"
            onClick={() => onUpdateProps({ rating: 0 })}
            className="ms-1 h-auto p-0 text-[10px] font-normal text-nx-ink-3 hover:bg-transparent hover:text-nx-ink"
          >
            {t("studio.builder.props.clear")}
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.style")}</Label>
          <Select
            value={(props.variant as string) || "card"}
            onValueChange={(v) => onUpdateProps({ variant: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="card" className="text-xs">
                {t("studio.builder.props.styleCard")}
              </SelectItem>
              <SelectItem value="minimal" className="text-xs">
                {t("studio.builder.props.styleMinimal")}
              </SelectItem>
              <SelectItem value="bordered" className="text-xs">
                {t("studio.builder.props.styleBordered")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-[10px] text-nx-ink-3">
            {t("studio.builder.props.quoteStyle")}
          </Label>
          <Select
            value={(props.quoteStyle as string) || "italic"}
            onValueChange={(v) => onUpdateProps({ quoteStyle: v })}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="italic" className="text-xs">
                {t("studio.builder.props.quoteStyleItalic")}
              </SelectItem>
              <SelectItem value="normal" className="text-xs">
                {t("studio.builder.props.quoteStyleNormal")}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
