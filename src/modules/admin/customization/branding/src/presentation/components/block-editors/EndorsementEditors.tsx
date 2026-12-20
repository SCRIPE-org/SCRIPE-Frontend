import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Textarea } from "@core/ui/textarea";
import { Plus, X, Star, Heart, Hash } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel, Swatch, OptIcon } from "./EditorControls";

export function TestimonialEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "testimonial") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  const starItems = [0, 1, 2, 3, 4, 5].map((n) => ({
    v: String(n),
    l:
      n === 0 ? (
        t("studio.block.opt.dash")
      ) : (
        <span className="inline-flex items-center gap-1">
          {Array.from({ length: n }).map((_, idx) => (
            <Star key={idx} className="h-3 w-3 fill-current" aria-hidden="true" />
          ))}
          <span className="sr-only">{t("studio.block.opt.starsAria", { count: n })}</span>
        </span>
      ),
  }));
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.quote">
        <Textarea
          value={p.quote}
          onChange={(e) => upd({ quote: e.target.value })}
          rows={2}
          className="resize-y text-xs"
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.author">
          <Input
            value={p.author}
            onChange={(e) => upd({ author: e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.role">
          <Input
            value={p.role || ""}
            onChange={(e) => upd({ role: e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
      </div>
      <Field k="studio.block.avatarUrl">
        <Input
          value={p.avatar || ""}
          onChange={(e) => upd({ avatar: e.target.value })}
          className="h-7 text-xs"
          placeholder="https://..."
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.displayStyle || "card"}
            onValueChange={(v) => upd({ displayStyle: v })}
            items={[
              { v: "card", l: t("studio.block.opt.styleCard") },
              { v: "bubble", l: t("studio.block.opt.styleBubble") },
              { v: "minimal", l: t("studio.block.opt.styleMinimal") },
              { v: "large-quote", l: t("studio.block.opt.styleLarge") },
            ]}
          />
        </Field>
        <Field k="studio.block.ratingStars">
          <Sel
            value={String(p.rating ?? 0)}
            onValueChange={(v) => upd({ rating: +v })}
            items={starItems}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.companyName">
          <Input
            value={p.companyName || ""}
            onChange={(e) => upd({ companyName: e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.borderColor">
          <Swatch
            ariaLabel={t("studio.block.borderColor")}
            value={p.borderColor || "#e5e7eb"}
            onChange={(v) => upd({ borderColor: v })}
          />
        </Field>
      </div>
    </div>
  );
}

export function RatingEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "rating") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.ratingValue">
        <Input
          type="number"
          min={0}
          max={5}
          step={0.5}
          value={p.value}
          onChange={(e) => upd({ value: +e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
      <Field k="studio.block.ratingLabel">
        <Input
          value={p.label || ""}
          onChange={(e) => upd({ label: e.target.value.slice(0, 100) })}
          className="h-7 text-xs"
        />
      </Field>
      <div className="grid grid-cols-3 gap-1">
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.style || "stars"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              {
                v: "stars",
                l: <OptIcon icon={Star}>{t("studio.block.opt.styleStars")}</OptIcon>,
              },
              {
                v: "hearts",
                l: <OptIcon icon={Heart}>{t("studio.block.opt.styleHearts")}</OptIcon>,
              },
              {
                v: "number-badge",
                l: <OptIcon icon={Hash}>{t("studio.block.opt.styleNumber")}</OptIcon>,
              },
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
        <Field k="studio.block.ratingColor">
          <Swatch
            ariaLabel={t("studio.block.ratingColor")}
            value={p.color || "#eab308"}
            onChange={(v) => upd({ color: v })}
          />
        </Field>
      </div>
    </div>
  );
}

export function AvatarStackEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "avatarStack") return null;
  const p = block.props;
  const urls = p.avatarUrls;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {urls.map((url, i) => (
        <div key={i} className="flex items-center gap-1">
          <Input
            value={url}
            onChange={(e) => {
              const u = [...urls];
              u[i] = e.target.value;
              upd({ avatarUrls: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder={t("studio.block.avatarUrl")}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => upd({ avatarUrls: urls.filter((_, j) => j !== i) })}
            aria-label={t("studio.blocks.remove")}
            className="h-auto w-auto rounded-nx-sm p-0.5 text-destructive/70 transition-colors duration-nx-micro ease-nx-enter hover:text-destructive focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      ))}
      {urls.length < 5 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => upd({ avatarUrls: [...urls, ""] })}
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addAvatar")}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.totalCount">
          <Input
            value={p.totalCount || ""}
            onChange={(e) => upd({ totalCount: e.target.value })}
            className="h-7 text-xs"
            placeholder="1,200+"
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
      <Field k="studio.block.stackLabel">
        <Input
          value={p.label || ""}
          onChange={(e) => upd({ label: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
    </div>
  );
}
