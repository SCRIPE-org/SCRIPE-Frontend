import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Textarea } from "@core/ui/textarea";
import { Switch } from "@core/ui/switch";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowRight,
  ArrowDown,
  ArrowDownRight,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel, Swatch, OptIcon } from "./EditorControls";

export function TextEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "text") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Textarea
        value={p.content}
        onChange={(e) => upd({ content: e.target.value.slice(0, 500) })}
        rows={3}
        className="resize-y text-xs"
        placeholder={t("studio.block.textPlaceholder")}
      />
      <p className={`text-[10px] ${p.content.length > 500 ? "text-destructive" : "text-nx-ink-3"}`}>
        {p.content.length}/500
      </p>
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.alignment">
          <Sel
            value={p.alignment || "left"}
            onValueChange={(v) => upd({ alignment: v })}
            items={[
              {
                v: "left",
                l: <OptIcon icon={AlignLeft}>{t("studio.block.opt.alignLeft")}</OptIcon>,
              },
              {
                v: "center",
                l: <OptIcon icon={AlignCenter}>{t("studio.block.opt.alignCenter")}</OptIcon>,
              },
              {
                v: "right",
                l: <OptIcon icon={AlignRight}>{t("studio.block.opt.alignRight")}</OptIcon>,
              },
            ]}
          />
        </Field>
        <Field k="studio.block.fontSize">
          <Sel
            value={p.fontSize || "base"}
            onValueChange={(v) => upd({ fontSize: v })}
            items={[
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "base", l: t("studio.block.opt.sizeM") },
              { v: "lg", l: t("studio.block.opt.sizeL") },
              { v: "xl", l: t("studio.block.opt.sizeXl") },
              { v: "2xl", l: t("studio.block.opt.size2xl") },
            ]}
          />
        </Field>
        <Field k="studio.block.fontWeight">
          <Sel
            value={p.fontWeight || "normal"}
            onValueChange={(v) => upd({ fontWeight: v })}
            items={[
              { v: "normal", l: t("studio.block.opt.weightNormal") },
              { v: "medium", l: t("studio.block.opt.weightMedium") },
              { v: "semibold", l: t("studio.block.opt.weightSemibold") },
              { v: "bold", l: t("studio.block.opt.weightBold") },
            ]}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.textColor">
          <Swatch
            ariaLabel={t("studio.block.textColor")}
            value={p.color && !["auto", "primary", "muted"].includes(p.color) ? p.color : "#666666"}
            onChange={(v) => upd({ color: v })}
          />
        </Field>
        <Field k="studio.block.textTransform">
          <Sel
            value={p.textTransform || "none"}
            onValueChange={(v) => upd({ textTransform: v })}
            items={[
              { v: "none", l: t("studio.block.opt.dash") },
              { v: "uppercase", l: t("studio.block.opt.transformUppercase") },
              { v: "capitalize", l: t("studio.block.opt.transformCapitalize") },
            ]}
          />
        </Field>
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={!!p.highlight} onCheckedChange={(v) => upd({ highlight: v })} />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.highlight")}</span>
      </div>
    </div>
  );
}

export function HeadingEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "heading") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.headingText">
        <Input
          value={p.text}
          onChange={(e) => upd({ text: e.target.value.slice(0, 200) })}
          className="h-7 text-xs"
        />
      </Field>
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.level">
          <Sel
            value={p.level}
            onValueChange={(v) => upd({ level: v })}
            items={[
              { v: "h2", l: t("studio.block.opt.levelH2") },
              { v: "h3", l: t("studio.block.opt.levelH3") },
              { v: "h4", l: t("studio.block.opt.levelH4") },
            ]}
          />
        </Field>
        <Field k="studio.block.alignment">
          <Sel
            value={p.alignment || "left"}
            onValueChange={(v) => upd({ alignment: v })}
            items={[
              {
                v: "left",
                l: <OptIcon icon={AlignLeft}>{t("studio.block.opt.alignLeft")}</OptIcon>,
              },
              {
                v: "center",
                l: <OptIcon icon={AlignCenter}>{t("studio.block.opt.alignCenter")}</OptIcon>,
              },
              {
                v: "right",
                l: <OptIcon icon={AlignRight}>{t("studio.block.opt.alignRight")}</OptIcon>,
              },
            ]}
          />
        </Field>
        <Field k="studio.block.textColor">
          <Swatch
            ariaLabel={t("studio.block.textColor")}
            value={p.color || "#111111"}
            onChange={(v) => upd({ color: v })}
          />
        </Field>
      </div>
      <Field k="studio.block.underline">
        <Sel
          value={p.underlineAccent || "none"}
          onValueChange={(v) => upd({ underlineAccent: v })}
          items={[
            { v: "none", l: t("studio.block.opt.dash") },
            { v: "primary", l: t("studio.block.opt.underlinePrimary") },
            { v: "gradient", l: t("studio.block.opt.underlineGradient") },
          ]}
        />
      </Field>
    </div>
  );
}

export function GradientTextEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "gradientText") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.gradientTextContent">
        <Input
          value={p.text}
          onChange={(e) => upd({ text: e.target.value.slice(0, 200) })}
          className="h-7 text-xs"
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.fromColor">
          <Swatch
            ariaLabel={t("studio.block.fromColor")}
            value={p.fromColor || "#6366f1"}
            onChange={(v) => upd({ fromColor: v })}
          />
        </Field>
        <Field k="studio.block.toColor">
          <Swatch
            ariaLabel={t("studio.block.toColor")}
            value={p.toColor || "#ec4899"}
            onChange={(v) => upd({ toColor: v })}
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.direction">
          <Sel
            value={p.direction || "left-right"}
            onValueChange={(v) => upd({ direction: v })}
            items={[
              {
                v: "left-right",
                l: <OptIcon icon={ArrowRight}>{t("studio.direction.leftToRight")}</OptIcon>,
              },
              {
                v: "top-bottom",
                l: <OptIcon icon={ArrowDown}>{t("studio.direction.topToBottom")}</OptIcon>,
              },
              {
                v: "diagonal",
                l: <OptIcon icon={ArrowDownRight}>{t("studio.direction.diagonal")}</OptIcon>,
              },
            ]}
          />
        </Field>
        <Field k="studio.block.fontSize">
          <Sel
            value={p.fontSize || "2xl"}
            onValueChange={(v) => upd({ fontSize: v })}
            items={[
              { v: "lg", l: t("studio.block.opt.sizeL") },
              { v: "xl", l: t("studio.block.opt.sizeXl") },
              { v: "2xl", l: t("studio.block.opt.size2xl") },
              { v: "3xl", l: t("studio.block.opt.size3xl") },
              { v: "4xl", l: t("studio.block.opt.size4xl") },
            ]}
          />
        </Field>
        <Field k="studio.block.alignment">
          <Sel
            value={p.alignment || "center"}
            onValueChange={(v) => upd({ alignment: v })}
            items={[
              {
                v: "left",
                l: <OptIcon icon={AlignLeft}>{t("studio.block.opt.alignLeft")}</OptIcon>,
              },
              {
                v: "center",
                l: <OptIcon icon={AlignCenter}>{t("studio.block.opt.alignCenter")}</OptIcon>,
              },
              {
                v: "right",
                l: <OptIcon icon={AlignRight}>{t("studio.block.opt.alignRight")}</OptIcon>,
              },
            ]}
          />
        </Field>
      </div>
    </div>
  );
}
