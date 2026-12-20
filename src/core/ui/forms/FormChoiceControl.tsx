import { Label } from "@core/ui/label";
import { Switch } from "@core/ui/switch";
import { Slider } from "@core/ui/slider";
import { Checkbox } from "@core/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@core/ui/radio-group";
import { useSettings } from "@core/providers/settings-provider";
import { useI18n } from "@core/providers/i18n-provider";
import { cn } from "@core/common/utils";
import type { FormControlProps } from "./form-control-props";
export function FormChoiceControl({
  field,
  value,
  onChange,
  invalid,
  describedBy,
  inert,
  fieldDisabled,
  readOnly,
  required,
}: FormControlProps) {
  const settings = useSettings();
  const { t } = useI18n();
  if (field.type === "switch")
    return (
      // A switch labels itself on the row; the hint lands in the
      // shared row below, like every other field type.
      <div className="flex items-center justify-between gap-3">
        <Label
          htmlFor={field.name}
          className={cn(
            "text-start",
            invalid && "text-nx-danger",
            fieldDisabled && "text-nx-ink-3",
          )}
        >
          {field.label}
          {required && (
            <span className="ms-1 text-nx-danger" aria-hidden="true">
              *
            </span>
          )}
        </Label>
        <Switch
          id={field.name}
          checked={value || false}
          onCheckedChange={(checked) => onChange(checked)}
          disabled={fieldDisabled}
          readOnly={readOnly}
          aria-required={required || undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
        />
      </div>
    );
  if (field.type === "checkbox")
    return (
      <div className="flex items-center gap-2">
        <Checkbox
          id={field.name}
          checked={value || false}
          onCheckedChange={(checked) => onChange(checked)}
          disabled={inert}
          design={settings.checkboxStyle}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
        />
        <Label
          htmlFor={field.name}
          className={cn(
            "cursor-pointer text-start",
            inert && "cursor-not-allowed text-nx-ink-3",
            invalid && "text-nx-danger",
          )}
        >
          {field.label}
          {required && (
            <span className="ms-1 text-nx-danger" aria-hidden="true">
              *
            </span>
          )}
        </Label>
      </div>
    );
  if (field.type === "radio")
    return (
      <RadioGroup
        id={field.name}
        aria-label={field.label ?? field.name}
        value={value ?? ""}
        onValueChange={(value) => onChange(value)}
        disabled={inert}
        design={settings.radioStyle}
        aria-required={required || undefined}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      >
        {field.options?.map((option) => (
          <div key={option.value} className="flex items-center gap-2">
            <RadioGroupItem
              value={option.value}
              id={`${field.name}-${option.value}`}
              design={settings.radioStyle}
            />
            <Label htmlFor={`${field.name}-${option.value}`} className="cursor-pointer text-start">
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
    );
  return (
    <div className="space-y-2">
      <Slider
        aria-label={field.label ?? field.name}
        aria-valuetext={String(value ?? field.min ?? 0)}
        value={[value ?? field.min ?? 0]}
        onValueChange={(value) => onChange(value[0])}
        min={Number(field.min) || 0}
        max={Number(field.max) || 100}
        step={Number(field.step) || 1}
        disabled={inert}
        className="w-full"
        aria-describedby={describedBy}
      />
      {/* the read-out is data: tertiary ink, tabular figures so
                        the number stops jittering as it counts */}
      <div className="flex items-baseline justify-between text-xs text-nx-ink-3">
        <span>{t("common.value")}</span>
        <span className="font-medium tabular-nums text-nx-ink-2">{value ?? field.min ?? 0}</span>
      </div>
    </div>
  );
}
