import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Button } from "@core/ui/button";
import { Trash2 } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { PropertyEditorProps } from "./PropertyEditorProps";
export function FooterProperties({ props, onUpdateProps }: PropertyEditorProps) {
  const { t } = useI18n();
  const footerLinks = (Array.isArray(props.links) ? props.links : []) as Array<{
    label: string;
    url: string;
  }>;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-[10px] text-nx-ink-3">{t("studio.builder.props.links")}</Label>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            const newLinks = [
              ...footerLinks,
              { label: `Link ${footerLinks.length + 1}`, url: "#" },
            ];
            onUpdateProps({ links: newLinks });
          }}
          className="h-auto p-0 text-[10px] font-normal text-nx-accent transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-ink motion-reduce:transition-none"
        >
          + {t("studio.builder.props.addLink")}
        </Button>
      </div>
      {footerLinks.map((link, idx) => (
        <div
          key={idx}
          className="flex items-center gap-1 rounded-nx-sm border border-nx-line bg-nx-raised p-1.5"
        >
          <div className="flex-1 space-y-1">
            <Input
              value={link.label || ""}
              onChange={(e) => {
                const updated = [...footerLinks];
                updated[idx] = { ...updated[idx], label: e.target.value };
                onUpdateProps({ links: updated });
              }}
              placeholder={t("studio.builder.props.linkLabel")}
              className="h-6 text-[10px]"
            />
            <Input
              value={link.url || ""}
              onChange={(e) => {
                const updated = [...footerLinks];
                updated[idx] = { ...updated[idx], url: e.target.value };
                onUpdateProps({ links: updated });
              }}
              placeholder={t("studio.builder.props.linkUrl")}
              className="h-6 text-[10px]"
            />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              const updated = footerLinks.filter((_, i) => i !== idx);
              onUpdateProps({ links: updated });
            }}
            className="h-auto w-auto shrink-0 p-0.5 text-nx-ink-3 transition-colors duration-nx-micro ease-nx-enter hover:bg-transparent hover:text-nx-danger motion-reduce:transition-none"
            aria-label={t("studio.builder.props.removeItem")}
          >
            <Trash2 className="h-3 w-3" aria-hidden="true" />
          </Button>
        </div>
      ))}
      {footerLinks.length === 0 && (
        <p className="text-[10px] italic text-nx-ink-3">{t("studio.builder.props.noLinks")}</p>
      )}
    </div>
  );
}
