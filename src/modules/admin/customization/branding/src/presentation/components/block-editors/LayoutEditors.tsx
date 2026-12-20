import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Switch } from "@core/ui/switch";
import { SliderInput } from "../SliderInput";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel, Swatch } from "./EditorControls";

export function DividerEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "divider") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.dividerStyle">
          <Sel
            value={p.style || "line"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              { v: "line", l: t("studio.block.styleLine") },
              { v: "space", l: t("studio.block.styleSpace") },
              { v: "dots", l: t("studio.block.styleDots") },
            ]}
          />
        </Field>
        <Field k="studio.block.lineStyle">
          <Sel
            value={p.lineStyle || "solid"}
            onValueChange={(v) => upd({ lineStyle: v })}
            items={[
              { v: "solid", l: t("studio.block.opt.dividerSolid") },
              { v: "dashed", l: t("studio.block.opt.dividerDashed") },
              { v: "dotted", l: t("studio.block.opt.dividerDotted") },
              { v: "double", l: t("studio.block.opt.dividerDouble") },
            ]}
          />
        </Field>
      </div>
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.thickness">
          <Input
            type="number"
            min={1}
            max={5}
            value={p.thickness ?? 1}
            onChange={(e) => upd({ thickness: +e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.widthPct">
          <Input
            type="number"
            min={25}
            max={100}
            value={p.width ?? 100}
            onChange={(e) => upd({ width: +e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.divColor">
          <Swatch
            ariaLabel={t("studio.block.divColor")}
            value={p.color || "#e5e7eb"}
            onChange={(v) => upd({ color: v })}
          />
        </Field>
      </div>
      <Field k="studio.block.divLabel">
        <Input
          value={p.label || ""}
          onChange={(e) => upd({ label: e.target.value })}
          className="h-7 text-xs"
          placeholder={t("studio.block.divLabelPlaceholder")}
        />
      </Field>
    </div>
  );
}

export function SpacerEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "spacer") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <SliderInput
        label={t("studio.block.height")}
        value={p.height}
        min={8}
        max={80}
        onChange={(v) => upd({ height: v })}
      />
      <div className="flex items-center gap-1">
        <Switch
          checked={!!p.responsiveHalve}
          onCheckedChange={(v) => upd({ responsiveHalve: v })}
        />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.responsiveHalve")}</span>
      </div>
    </div>
  );
}

export function BadgeEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "badge") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.badgeLabel">
          <Input
            value={p.label}
            onChange={(e) => upd({ label: e.target.value.slice(0, 50) })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.icon">
          <Input
            value={p.icon || ""}
            onChange={(e) => upd({ icon: e.target.value })}
            className="h-7 text-xs"
            placeholder={t("studio.block.opt.iconPlaceholderTrophy")}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.variant">
          <Sel
            value={p.variant}
            onValueChange={(v) => upd({ variant: v })}
            items={[
              { v: "success", l: t("studio.block.opt.variantSuccess") },
              { v: "warning", l: t("studio.block.opt.variantWarning") },
              { v: "info", l: t("studio.block.opt.variantInfo") },
              { v: "neutral", l: t("studio.block.opt.variantNeutral") },
              { v: "premium", l: t("studio.block.opt.variantPremium") },
            ]}
          />
        </Field>
        <Field k="studio.block.size">
          <Sel
            value={p.size || "md"}
            onValueChange={(v) => upd({ size: v })}
            items={[
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "md", l: t("studio.block.opt.sizeM") },
            ]}
          />
        </Field>
      </div>
      <div className="flex items-center gap-1">
        <Switch checked={p.pill !== false} onCheckedChange={(v) => upd({ pill: v })} />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.pill")}</span>
      </div>
    </div>
  );
}
