import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Switch } from "@core/ui/switch";
import { Plus, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { isValidCtaUrl } from "@core/domain/entities/LoginBrandingTypes";
import { Field, Sel, Swatch } from "./EditorControls";

export function CtaEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "ctaButton") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  const isUrlValid = !p.url || isValidCtaUrl(p.url);
  return (
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.ctaLabel">
          <Input
            value={p.label}
            onChange={(e) => upd({ label: e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.icon">
          <Input
            value={p.icon || ""}
            onChange={(e) => upd({ icon: e.target.value })}
            className="h-7 text-xs"
            placeholder={t("studio.block.opt.iconPlaceholderRocket")}
          />
        </Field>
      </div>
      <Field k="studio.block.ctaUrl">
        <Input
          value={p.url}
          onChange={(e) => upd({ url: e.target.value })}
          className={`h-7 text-xs ${!isUrlValid ? "border-destructive" : ""}`}
          placeholder="https://..."
        />
      </Field>
      {!isUrlValid && (
        <p className="text-[9px] text-destructive">{t("studio.block.ctaUrlInvalid")}</p>
      )}
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.ctaVariant">
          <Sel
            value={p.variant || "default"}
            onValueChange={(v) => upd({ variant: v })}
            items={[
              { v: "default", l: t("studio.block.variantDefault") },
              { v: "outline", l: t("studio.block.variantOutline") },
              { v: "ghost", l: t("studio.block.variantGhost") },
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
              { v: "lg", l: t("studio.block.opt.sizeL") },
              { v: "xl", l: t("studio.block.opt.sizeXl") },
            ]}
          />
        </Field>
        <Field k="studio.block.btnColor">
          <Swatch
            ariaLabel={t("studio.block.btnColor")}
            value={p.color || "#6366f1"}
            onChange={(v) => upd({ color: v })}
          />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Switch checked={!!p.fullWidth} onCheckedChange={(v) => upd({ fullWidth: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.fullWidth")}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch checked={!!p.shadow} onCheckedChange={(v) => upd({ shadow: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.shadow")}</span>
        </div>
      </div>
      <Field k="studio.block.secondaryText">
        <Input
          value={p.secondaryText || ""}
          onChange={(e) => upd({ secondaryText: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
    </div>
  );
}

export function SocialLinksEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "socialLinks") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  const platforms = [
    "Twitter",
    "Facebook",
    "Instagram",
    "LinkedIn",
    "GitHub",
    "YouTube",
    "TikTok",
    "Discord",
  ];
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <Sel
            value={item.platform}
            onValueChange={(v) => {
              const u = [...items];
              u[i] = { ...u[i], platform: v };
              upd({ items: u });
            }}
            items={platforms.map((p2) => ({ v: p2, l: p2 }))}
          />
          <Input
            value={item.url}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], url: e.target.value };
              upd({ items: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder="https://..."
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => upd({ items: items.filter((_, j) => j !== i) })}
            aria-label={t("studio.blocks.remove")}
            className="h-auto w-auto rounded-nx-sm p-0.5 text-destructive/70 transition-colors duration-nx-micro ease-nx-enter hover:text-destructive focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      ))}
      {items.length < 8 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => upd({ items: [...items, { platform: "Twitter", url: "https://" }] })}
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addSocial")}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.style || "icons-only"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              { v: "icons-only", l: t("studio.block.opt.socialIconsOnly") },
              { v: "with-labels", l: t("studio.block.opt.socialWithLabels") },
              { v: "colored-bg", l: t("studio.block.opt.socialColoredBg") },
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
              { v: "lg", l: t("studio.block.opt.sizeL") },
            ]}
          />
        </Field>
      </div>
    </div>
  );
}
