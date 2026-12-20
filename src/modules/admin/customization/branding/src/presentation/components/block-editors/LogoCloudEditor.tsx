import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Switch } from "@core/ui/switch";
import { Plus, X } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel } from "./EditorControls";

export function LogoCloudEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "logoCloud") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={item.src}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], src: e.target.value };
              upd({ items: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder={t("studio.block.imageUrl")}
          />
          <Input
            value={item.alt}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], alt: e.target.value };
              upd({ items: u });
            }}
            className="h-7 w-20 text-xs"
            placeholder={t("studio.block.imageAlt")}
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
          onClick={() => upd({ items: [...items, { src: "", alt: "" }] })}
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addLogo")}
        </Button>
      )}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Switch checked={!!p.grayscale} onCheckedChange={(v) => upd({ grayscale: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.grayscale")}</span>
        </div>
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
