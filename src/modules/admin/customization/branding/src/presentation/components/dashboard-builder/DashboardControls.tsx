import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Switch } from "@core/ui/switch";
import { Check } from "lucide-react";

export function ColorSwatch({
  value,
  color,
  selected,
  onSelect,
}: {
  value: string;
  color: string;
  selected: boolean;
  onSelect: (v: string) => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => onSelect(value)}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-full border-2 p-0 transition-[border-color] duration-nx-micro ease-nx-enter hover:bg-transparent focus-visible:shadow-nx-focus focus-visible:outline-none motion-reduce:transition-none",
        selected
          ? "border-nx-accent shadow-nx-sm"
          : "border-transparent hover:border-[color:color-mix(in_srgb,var(--nx-ink-3)_30%,transparent)]",
      )}
      title={value}
      aria-label={value}
      aria-pressed={selected}
    >
      <div className="h-5 w-5 rounded-full shadow-nx-sm" style={{ background: color }}>
        {selected && (
          <Check className="h-5 w-5 p-0.5 text-[var(--scripe-white)]" aria-hidden="true" />
        )}
      </div>
    </Button>
  );
}

export function OptionGrid<T extends string>({
  options,
  selected,
  onSelect,
  cols = 3,
  labelFn,
}: {
  options: readonly T[];
  selected: T;
  onSelect: (v: T) => void;
  cols?: number;
  labelFn?: (v: T) => string;
}) {
  return (
    <div
      className={cn(
        "grid gap-1",
        cols === 2
          ? "grid-cols-2"
          : cols === 4
            ? "grid-cols-4"
            : cols === 5
              ? "grid-cols-5"
              : "grid-cols-3",
      )}
    >
      {options.map((opt) => (
        <Button
          key={opt}
          type="button"
          variant="ghost"
          onClick={() => onSelect(opt)}
          className={cn(
            "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-2 py-1.5 text-[10px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
            selected === opt
              ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
              : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] hover:bg-nx-hover",
          )}
        >
          {labelFn ? labelFn(opt) : opt}
        </Button>
      ))}
    </div>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[11px] text-nx-ink">{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export function HexInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="h-6 w-6 shrink-0 rounded-nx-sm border border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] shadow-nx-sm"
        style={{ background: value }}
      />
      <Input
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-7 font-mono text-[10px]"
        maxLength={7}
        placeholder="#000000"
      />
      <span className="shrink-0 text-[9px] text-nx-ink-3">{label}</span>
    </div>
  );
}
