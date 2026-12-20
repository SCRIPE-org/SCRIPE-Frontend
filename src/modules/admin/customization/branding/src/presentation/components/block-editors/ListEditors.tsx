import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Textarea } from "@core/ui/textarea";
import { Switch } from "@core/ui/switch";
import { Plus, X, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel, Swatch, OptIcon } from "./EditorControls";

export function FeatureListEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "featureList") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-1">
          <Input
            value={item.icon}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], icon: e.target.value };
              upd({ items: u });
            }}
            className="h-7 w-10 px-0 text-center text-xs"
            placeholder={t("studio.block.opt.iconPlaceholderSecurity")}
          />
          <div className="flex-1 space-y-0.5">
            <Input
              value={item.title}
              onChange={(e) => {
                const u = [...items];
                u[i] = { ...u[i], title: e.target.value };
                upd({ items: u });
              }}
              className="h-7 text-xs"
              placeholder={t("studio.block.featureTitle")}
            />
            <Input
              value={item.description}
              onChange={(e) => {
                const u = [...items];
                u[i] = { ...u[i], description: e.target.value };
                upd({ items: u });
              }}
              className="h-7 text-xs"
              placeholder={t("studio.block.featureDesc")}
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => upd({ items: items.filter((_, j) => j !== i) })}
            aria-label={t("studio.blocks.remove")}
            className="mt-1 h-auto w-auto rounded-nx-sm p-0.5 text-destructive/70 transition-colors duration-nx-micro ease-nx-enter hover:text-destructive focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      ))}
      {items.length < 6 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            upd({
              items: [
                ...items,
                { icon: t("studio.block.opt.iconPlaceholderSparkle"), title: "", description: "" },
              ],
            })
          }
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addFeature")}
        </Button>
      )}
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.columns">
          <Sel
            value={String(p.columns || 1)}
            onValueChange={(v) => upd({ columns: v === "1" ? 1 : v === "2" ? 2 : 3 })}
            items={[
              { v: "1", l: "1" },
              { v: "2", l: "2" },
              { v: "3", l: "3" },
            ]}
          />
        </Field>
        <Field k="studio.block.iconSize">
          <Sel
            value={p.iconSize || "md"}
            onValueChange={(v) => upd({ iconSize: v })}
            items={[
              { v: "sm", l: t("studio.block.opt.sizeS") },
              { v: "md", l: t("studio.block.opt.sizeM") },
              { v: "lg", l: t("studio.block.opt.sizeL") },
            ]}
          />
        </Field>
        <Field k="studio.block.iconColor">
          <Swatch
            ariaLabel={t("studio.block.iconColor")}
            value={p.iconColor || "#6366f1"}
            onChange={(v) => upd({ iconColor: v })}
          />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Switch checked={!!p.compactMode} onCheckedChange={(v) => upd({ compactMode: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.compact")}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch checked={!!p.numberedMode} onCheckedChange={(v) => upd({ numberedMode: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.numbered")}</span>
        </div>
      </div>
    </div>
  );
}

export function AccordionEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "accordion") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="space-y-0.5 rounded-nx-sm border border-nx-line p-1.5">
          <div className="flex items-center gap-1">
            <Input
              value={item.title}
              onChange={(e) => {
                const u = [...items];
                u[i] = { ...u[i], title: e.target.value };
                upd({ items: u });
              }}
              className="h-7 flex-1 text-xs"
              placeholder={t("studio.block.accordionTitle")}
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
          <Textarea
            value={item.content}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], content: e.target.value };
              upd({ items: u });
            }}
            rows={2}
            className="resize-y text-xs"
            placeholder={t("studio.block.accordionContent")}
          />
        </div>
      ))}
      {items.length < 5 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => upd({ items: [...items, { title: "", content: "" }] })}
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addItem")}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.style || "bordered"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              { v: "bordered", l: t("studio.block.opt.accordionBordered") },
              { v: "ghost", l: t("studio.block.opt.accordionGhost") },
              { v: "card", l: t("studio.block.opt.styleCard") },
            ]}
          />
        </Field>
        <Field k="studio.block.iconPosition">
          <Sel
            value={p.iconPosition || "right"}
            onValueChange={(v) => upd({ iconPosition: v })}
            items={[
              {
                v: "left",
                l: <OptIcon icon={ArrowLeft}>{t("studio.block.opt.alignLeft")}</OptIcon>,
              },
              {
                v: "right",
                l: <OptIcon icon={ArrowRight}>{t("studio.block.opt.alignRight")}</OptIcon>,
              },
            ]}
          />
        </Field>
      </div>
      <div className="flex items-center gap-1">
        <Switch checked={!!p.allowMultiple} onCheckedChange={(v) => upd({ allowMultiple: v })} />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.allowMultiple")}</span>
      </div>
    </div>
  );
}
