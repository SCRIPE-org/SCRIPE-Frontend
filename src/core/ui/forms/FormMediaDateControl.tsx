import * as React from "react";
import { Input } from "@core/ui/input";
import { useI18n } from "@core/providers/i18n-provider";
import { DatePicker } from "@core/ui/date-picker";
import { Skeleton } from "@core/ui/skeleton";
import { cn } from "@core/common/utils";
import type { FormControlProps } from "./form-control-props";

const LazyImageUploader = React.lazy(() =>
  import("@core/ui/image-uploader").then((mod) => ({ default: mod.ImageUploader })),
);
export function FormMediaDateControl({
  field,
  value,
  onChange,
  invalid,
  describedBy,
  inert,
  required,
  inputHeight,
}: FormControlProps) {
  const { direction } = useI18n();
  if (field.type !== "image" && field.type !== "file")
    return (
      <DatePicker
        id={field.name}
        type={field.type === "datetime" ? "datetime-local" : (field.type as any)}
        value={value ?? ""}
        onChange={(value) => onChange(value)}
        required={required}
        aria-label={field.label ?? field.name}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(
          inputHeight,
          invalid &&
            "[&_[role=combobox]]:border-nx-danger [&_[role=combobox]]:focus-visible:shadow-[inset_0_0_0_1px_var(--nx-danger),0_0_0_3px_color-mix(in_srgb,var(--nx-danger)_18%,transparent)]",
        )}
        placeholder={field.placeholder}
        disabled={inert}
      />
    );
  if (field.type === "image")
    return (
      <React.Suspense
        fallback={
          <Skeleton
            shape="block"
            className={cn("w-full rounded-nx-control", !field.aspectRatio && "min-h-60")}
            style={field.aspectRatio ? { aspectRatio: field.aspectRatio } : undefined}
          />
        }
      >
        <LazyImageUploader
          id={field.name}
          value={value ?? ""}
          onChange={(base64) => onChange(base64)}
          onRemove={() => onChange("")}
          placeholder={field.placeholder}
          required={required}
          disabled={inert}
          aria-label={field.label ?? field.name}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(inputHeight, invalid && "ring-1 ring-nx-danger rounded-nx-control")}
          accept={field.accept || "image/*"}
          maxSize={field.maxSize}
          showPreview={field.showPreview !== false}
          aspectRatio={field.aspectRatio}
        />
      </React.Suspense>
    );
  return (
    <Input
      id={field.name}
      type="file"
      onChange={(e) => {
        const files = e.target.files;
        if (field.multiple) {
          onChange(files ? Array.from(files) : []);
        } else {
          onChange(files?.[0] || null);
        }
      }}
      required={required}
      className={cn(inputHeight, "text-start", invalid && "border-nx-danger")}
      accept={field.accept}
      multiple={field.multiple}
      disabled={inert}
      aria-required={required || undefined}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      dir={direction}
    />
  );
}
