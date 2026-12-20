import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { useI18n } from "@core/providers/i18n-provider";
import { isValidVideoUrl } from "@core/domain/entities/LoginBrandingTypes";
import { Field, Sel } from "./EditorControls";

export function ImageEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "image") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.imageUrl">
        <Input
          value={p.src}
          onChange={(e) => upd({ src: e.target.value })}
          className="h-7 text-xs"
          placeholder="https://..."
        />
      </Field>
      <Field k="studio.block.imageAlt">
        <Input
          value={p.alt}
          onChange={(e) => upd({ alt: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.borderRadius">
          <Input
            type="number"
            min={0}
            max={32}
            value={p.borderRadius ?? 12}
            onChange={(e) => upd({ borderRadius: +e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.maxHeight">
          <Input
            type="number"
            min={50}
            max={800}
            value={p.maxHeight ?? ""}
            onChange={(e) => upd({ maxHeight: e.target.value ? +e.target.value : undefined })}
            className="h-7 text-xs"
            placeholder="px"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.objectFit">
          <Sel
            value={p.objectFit || "cover"}
            onValueChange={(v) => upd({ objectFit: v })}
            items={[
              { v: "cover", l: t("studio.background.fitCover") },
              { v: "contain", l: t("studio.background.fitContain") },
              { v: "fill", l: t("studio.background.fitFill") },
              { v: "none", l: t("studio.background.fitNone") },
            ]}
          />
        </Field>
        <Field k="studio.block.shadow">
          <Sel
            value={p.shadow || "none"}
            onValueChange={(v) => upd({ shadow: v })}
            items={[
              { v: "none", l: t("studio.block.opt.dash") },
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "md", l: t("studio.block.opt.sizeM") },
              { v: "lg", l: t("studio.block.opt.sizeL") },
              { v: "xl", l: t("studio.block.opt.sizeXl") },
            ]}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.hoverEffect">
          <Sel
            value={p.hoverEffect || "none"}
            onValueChange={(v) => upd({ hoverEffect: v })}
            items={[
              { v: "none", l: t("studio.block.opt.dash") },
              { v: "zoom", l: t("studio.block.opt.hoverZoom") },
              { v: "brightness", l: t("studio.block.opt.hoverBrightness") },
              { v: "grayscale", l: t("studio.block.opt.hoverGrayscale") },
            ]}
          />
        </Field>
        <Field k="studio.block.aspectRatio">
          <Sel
            value={p.aspectRatio || "auto"}
            onValueChange={(v) => upd({ aspectRatio: v })}
            items={[
              { v: "auto", l: t("studio.block.opt.aspectAuto") },
              { v: "1:1", l: "1:1" },
              { v: "16:9", l: "16:9" },
              { v: "4:3", l: "4:3" },
            ]}
          />
        </Field>
      </div>
      <Field k="studio.block.linkUrl">
        <Input
          value={p.linkUrl || ""}
          onChange={(e) => upd({ linkUrl: e.target.value })}
          className="h-7 text-xs"
          placeholder="https://..."
        />
      </Field>
      <Field k="studio.block.caption">
        <Input
          value={p.caption || ""}
          onChange={(e) => upd({ caption: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
    </div>
  );
}

export function VideoEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "video") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  const valid = !p.url || isValidVideoUrl(p.url);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.videoUrl">
        <Input
          value={p.url}
          onChange={(e) => upd({ url: e.target.value })}
          className={`h-7 text-xs ${!valid ? "border-destructive" : ""}`}
          placeholder="https://youtube.com/..."
        />
      </Field>
      {!valid && <p className="text-[9px] text-destructive">{t("studio.block.videoUrlInvalid")}</p>}
      <Field k="studio.block.thumbnailUrl">
        <Input
          value={p.thumbnailUrl || ""}
          onChange={(e) => upd({ thumbnailUrl: e.target.value })}
          className="h-7 text-xs"
          placeholder={t("studio.block.opt.aspectAuto")}
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.aspectRatio">
          <Sel
            value={p.aspectRatio || "16:9"}
            onValueChange={(v) => upd({ aspectRatio: v })}
            items={[
              { v: "16:9", l: "16:9" },
              { v: "4:3", l: "4:3" },
            ]}
          />
        </Field>
        <Field k="studio.block.playBtn">
          <Sel
            value={p.playButtonStyle || "centered"}
            onValueChange={(v) => upd({ playButtonStyle: v })}
            items={[
              { v: "centered", l: t("studio.block.opt.playCentered") },
              { v: "corner", l: t("studio.block.opt.playCorner") },
            ]}
          />
        </Field>
      </div>
      <Field k="studio.block.overlayText">
        <Input
          value={p.overlayText || ""}
          onChange={(e) => upd({ overlayText: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
    </div>
  );
}
