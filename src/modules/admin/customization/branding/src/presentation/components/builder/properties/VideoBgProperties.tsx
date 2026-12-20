import { Switch } from "@core/ui/switch";
import { ImageUploadField } from "@core/ui/image-upload-field";
import { VideoUploadField } from "@core/ui/video-upload-field";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function VideoBgProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <VideoUploadField
        value={(props.src as string) || ""}
        onChange={(url) => onUpdateProps({ src: url })}
        label={t("studio.builder.props.videoUrl")}
        description={t("studio.builder.props.videoUrlHint")}
      />
      <ImageUploadField
        value={(props.poster as string) || ""}
        onChange={(url) => onUpdateProps({ poster: url })}
        label={t("studio.builder.props.posterImage")}
        description={t("studio.builder.props.posterImageDesc")}
      />
      {[
        { key: "autoplay", label: t("studio.builder.props.autoplay") },
        { key: "muted", label: t("studio.builder.props.muted") },
        { key: "loop", label: t("studio.builder.props.loop") },
      ].map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between">
          <span className="text-xs text-nx-ink">{label}</span>
          <Switch
            checked={Boolean(props[key] ?? true)}
            onCheckedChange={(checked) => onUpdateProps({ [key]: checked })}
          />
        </div>
      ))}
    </div>
  );

  // forgotForm and resetForm are handled above
  // with full form style/radius/button controls
}
