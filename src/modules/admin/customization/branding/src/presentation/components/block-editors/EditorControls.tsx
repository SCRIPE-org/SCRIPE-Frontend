import { Input } from "@core/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { AlignLeft } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
export function Lbl({ k }: { k: string }) {
  const { t } = useI18n();
  return <label className="text-[10px] text-nx-ink-3">{t(k)}</label>;
}
export function Field({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <Lbl k={k} />
      {children}
    </div>
  );
}
export function Sel<const Value extends string>({
  value,
  onValueChange,
  items,
}: {
  value: string;
  onValueChange: (v: Value) => void;
  items: { v: Value; l: React.ReactNode }[];
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        const item = items.find((option) => option.v === next);
        if (item) onValueChange(item.v);
      }}
    >
      <SelectTrigger className="h-7 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((i) => (
          <SelectItem key={i.v} value={i.v}>
            {i.l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
// Compact colour swatch — same token recipe as ColorInput, no paired hex field
// (the Field wrapper's label above already names the control visually; this
// carries the accessible name since a bare colour swatch has no text content).
export function Swatch({
  ariaLabel,
  value,
  onChange,
}: {
  ariaLabel: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Input
      type="color"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-7 w-full cursor-pointer rounded-nx-control border border-nx-line bg-transparent p-0.5 transition-colors duration-nx-micro ease-nx-enter hover:border-nx-line-hi focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none [&::-webkit-color-swatch-wrapper]:p-0 [&::-webkit-color-swatch]:rounded-nx-sm [&::-webkit-color-swatch]:border-0"
    />
  );
}
// Icon + localized text combo for select items that used to be a bare direction glyph.
export function OptIcon({
  icon: Icon,
  children,
}: {
  icon: typeof AlignLeft;
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {children}
    </span>
  );
}
