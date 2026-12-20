import { createBlockUpdater, type BlockEditorProps } from "./block-update";
import { Input } from "@core/ui/input";
import { Textarea } from "@core/ui/textarea";
import { Switch } from "@core/ui/switch";
import { Plus, X, Info, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { Field, Sel, OptIcon } from "./EditorControls";
const ALERT_ICONS: Record<string, typeof Info> = {
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
  error: XCircle,
};

export function AlertEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "alert") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.alertTitle">
        <Input
          value={p.title || ""}
          onChange={(e) => upd({ title: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
      <Field k="studio.block.alertMessage">
        <Textarea
          value={p.message}
          onChange={(e) => upd({ message: e.target.value.slice(0, 300) })}
          rows={2}
          className="resize-y text-xs"
        />
      </Field>
      <Field k="studio.block.variant">
        <Sel
          value={p.variant}
          onValueChange={(v) => upd({ variant: v })}
          items={[
            {
              v: "info",
              l: <OptIcon icon={ALERT_ICONS.info}>{t("studio.block.opt.variantInfo")}</OptIcon>,
            },
            {
              v: "warning",
              l: (
                <OptIcon icon={ALERT_ICONS.warning}>{t("studio.block.opt.variantWarning")}</OptIcon>
              ),
            },
            {
              v: "success",
              l: (
                <OptIcon icon={ALERT_ICONS.success}>{t("studio.block.opt.variantSuccess")}</OptIcon>
              ),
            },
            {
              v: "error",
              l: <OptIcon icon={ALERT_ICONS.error}>{t("studio.block.opt.alertError")}</OptIcon>,
            },
          ]}
        />
      </Field>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Switch checked={p.showIcon !== false} onCheckedChange={(v) => upd({ showIcon: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.showIcon")}</span>
        </div>
        <div className="flex items-center gap-1">
          <Switch checked={!!p.compact} onCheckedChange={(v) => upd({ compact: v })} />
          <span className="text-[10px] text-nx-ink-3">{t("studio.block.compact")}</span>
        </div>
      </div>
    </div>
  );
}

export function CountdownEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "countdown") return null;
  const p = block.props;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      <Field k="studio.block.targetDate">
        <Input
          type="datetime-local"
          value={p.targetDate?.slice(0, 16) || ""}
          onChange={(e) => upd({ targetDate: new Date(e.target.value).toISOString() })}
          className="h-7 text-xs"
        />
      </Field>
      <Field k="studio.block.countdownLabel">
        <Input
          value={p.label || ""}
          onChange={(e) => upd({ label: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
      <Field k="studio.block.expiredText">
        <Input
          value={p.expiredText || ""}
          onChange={(e) => upd({ expiredText: e.target.value })}
          className="h-7 text-xs"
        />
      </Field>
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.style || "simple"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              { v: "simple", l: t("studio.block.opt.countdownSimple") },
              { v: "flip", l: t("studio.block.opt.countdownFlip") },
              { v: "minimal", l: t("studio.block.opt.styleMinimal") },
            ]}
          />
        </Field>
      </div>
      <div className="flex items-center gap-1">
        <Switch checked={p.showLabels !== false} onCheckedChange={(v) => upd({ showLabels: v })} />
        <span className="text-[10px] text-nx-ink-3">{t("studio.block.showLabels")}</span>
      </div>
    </div>
  );
}

export function ProgressStepsEditor({ block, onChange }: BlockEditorProps) {
  const { t } = useI18n();
  if (block.type !== "progressSteps") return null;
  const p = block.props;
  const items = p.items;
  const upd = createBlockUpdater(block, onChange);
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-1">
          <span className="w-4 text-[10px] text-nx-ink-3">{i + 1}</span>
          <Input
            value={item.label}
            onChange={(e) => {
              const u = [...items];
              u[i] = { ...u[i], label: e.target.value };
              upd({ items: u });
            }}
            className="h-7 flex-1 text-xs"
            placeholder={t("studio.block.seed.stepSignUp")}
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
      {items.length < 5 && (
        <Button
          type="button"
          variant="ghost"
          onClick={() => upd({ items: [...items, { label: "" }] })}
          className="flex h-auto items-center gap-1 p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-accent hover:underline focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          {t("studio.block.addStep")}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-1">
        <Field k="studio.block.activeStep">
          <Input
            type="number"
            min={0}
            max={items.length - 1}
            value={p.activeStep ?? 0}
            onChange={(e) => upd({ activeStep: +e.target.value })}
            className="h-7 text-xs"
          />
        </Field>
        <Field k="studio.block.displayStyle">
          <Sel
            value={p.style || "horizontal"}
            onValueChange={(v) => upd({ style: v })}
            items={[
              { v: "horizontal", l: t("studio.block.opt.progressHorizontal") },
              { v: "vertical", l: t("studio.block.opt.progressVertical") },
            ]}
          />
        </Field>
      </div>
    </div>
  );
}
