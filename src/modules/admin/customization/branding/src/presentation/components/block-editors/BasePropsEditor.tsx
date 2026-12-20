import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel } from "./EditorControls";

export function BasePropsEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  const isHidden = p.visible === false;
  return (
    <div className="mt-2 space-y-1.5 border-t border-dashed border-nx-line pt-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.visibility")}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => upd({ visible: isHidden ? true : false })}
          aria-label={t(isHidden ? "studio.block.opt.showBlock" : "studio.block.opt.hideBlock")}
          className="h-auto w-auto rounded-nx-sm p-0.5 transition-colors duration-nx-micro ease-nx-enter focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          {isHidden ? (
            <EyeOff className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />
          ) : (
            <Eye className="h-3.5 w-3.5 text-nx-accent" aria-hidden="true" />
          )}
        </Button>
      </div>
      <Field k="studio.block.animationType">
        <Sel
          value={p.animation || "none"}
          onValueChange={(v) => upd({ animation: v })}
          items={[
            { v: "none", l: t("studio.block.animNone") },
            { v: "fade-in", l: t("studio.block.animFade") },
            { v: "slide-up", l: t("studio.block.animSlideUp") },
            { v: "slide-left", l: t("studio.block.animSlideLeft") },
            { v: "slide-right", l: t("studio.block.animSlideRight") },
            { v: "scale-in", l: t("studio.block.animScale") },
            { v: "bounce", l: t("studio.block.animBounce") },
          ]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.blockPadding">
          <Sel
            value={p.padding || "none"}
            onValueChange={(v) => upd({ padding: v })}
            items={[
              { v: "none", l: t("studio.block.opt.dash") },
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "md", l: t("studio.block.opt.sizeM") },
              { v: "lg", l: t("studio.block.opt.sizeL") },
            ]}
          />
        </Field>
        <Field k="studio.block.blockMargin">
          <Sel
            value={p.marginBottom || "none"}
            onValueChange={(v) => upd({ marginBottom: v })}
            items={[
              { v: "none", l: t("studio.block.opt.dash") },
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "md", l: t("studio.block.opt.sizeM") },
              { v: "lg", l: t("studio.block.opt.sizeL") },
            ]}
          />
        </Field>
      </div>
    </div>
  );
}
