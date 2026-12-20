import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Switch } from "@core/ui/switch";
import { Plus, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel } from "./EditorControls";

export function StatsRowEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "statsRow") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={item.icon || ""}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], icon: e.target.value };
              upd({ items: u });
            }}
            className="h-7 w-10 px-0 text-center text-xs"
            placeholder={t("studio.block.opt.iconPlaceholderChart")}
          />
          <Input
            value={item.value}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], value: e.target.value };
              upd({ items: u });
            }}
            className="h-7 w-20 text-xs"
            placeholder="10K+"
          />
          <Input
            value={item.label}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], label: e.target.value };
              upd({ items: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder={t("studio.block.statLabel")}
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
      {items.length < 4 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            upd({
              items: [
                ...items,
                { value: "0", label: "", icon: t("studio.block.opt.iconPlaceholderChart") },
              ],
            })
          }
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addStat")}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.layout">
          <Sel
            value={p.layout || "row"}
            onValueChange={(v) => upd({ layout: v })}
            items={[
              { v: "row", l: t("studio.block.opt.layoutRow") },
              { v: "grid", l: t("studio.block.opt.layoutGrid") },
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

export function IconRowEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "iconRow") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={item.icon}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], icon: e.target.value };
              upd({ items: u });
            }}
            className="h-7 w-10 px-0 text-center text-xs"
            placeholder={t("studio.block.opt.iconPlaceholderLink")}
          />
          <Input
            value={item.label || ""}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], label: e.target.value };
              upd({ items: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder={t("studio.block.statLabel")}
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
      {items.length < 6 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            upd({
              items: [...items, { icon: t("studio.block.opt.iconPlaceholderLink"), label: "" }],
            })
          }
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addIcon")}
        </Button>
      )}
      <div className="flex items-center gap-1">
        <Switch checked={p.showLabels !== false} onCheckedChange={(v) => upd({ showLabels: v })} />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.showLabels")}</span>
      </div>
    </div>
  );
}
