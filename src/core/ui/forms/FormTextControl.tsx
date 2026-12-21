import * as React from "react";
import { Input } from "@core/ui/input";
import { Textarea } from "@core/ui/textarea";
import { useI18n } from "@core/providers/i18n-provider";
import { PasswordInput } from "@core/ui/password-input";
import { PasswordWithPolicyField } from "@core/ui/password-policy-field";
import { Skeleton } from "@core/ui/skeleton";
import { cn } from "@core/common/utils";
import type { FormControlProps } from "./form-control-props";

const LazyPhoneInput = React.lazy(() =>
  import("@core/ui/phone-input").then((mod) => ({ default: mod.PhoneInput })),
);
const LazyRichTextEditor = React.lazy(() =>
  import("@core/ui/rich-text-editor").then((mod) => ({ default: mod.RichTextEditor })),
);
export function FormTextControl({
  field,
  value,
  onChange,
  invalid,
  describedBy,
  inert,
  required,
  inputHeight,
  readOnly,
  fieldDisabled,
  error,
}: FormControlProps & { error?: string }) {
  const { direction, t } = useI18n();
  if (field.type === "phone" || field.type === "tel")
    return (
      <React.Suspense fallback={<Skeleton shape="control" className={cn(inputHeight, "w-full")} />}>
        <LazyPhoneInput
          id={field.name}
          value={value ?? ""}
          onChange={(value) => onChange(value)}
          placeholder={field.placeholder}
          disabled={inert}
          required={required}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          defaultCountry={field.defaultCountry as any}
          error={error}
          className={cn(inputHeight, "text-start")}
        />
      </React.Suspense>
    );
  if (field.type === "textarea")
    return (
      <Textarea
        id={field.name}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={cn("min-h-20", "text-start", invalid && "border-nx-danger")}
        placeholder={field.placeholder}
        rows={field.rows || 4}
        disabled={fieldDisabled}
        readOnly={readOnly}
        minLength={field.minLength}
        maxLength={field.maxLength}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        dir={direction}
      />
    );
  if (field.type === "richtext") {
    const editorMinHeight = field.rows ? `${field.rows * 20}px` : "200px";
    return (
      <React.Suspense
        fallback={
          <Skeleton shape="control" className="w-full" style={{ minHeight: editorMinHeight }} />
        }
      >
        <LazyRichTextEditor
          id={field.name}
          ariaLabel={field.label ?? field.name}
          ariaDescribedBy={describedBy}
          ariaInvalid={invalid || undefined}
          error={invalid}
          value={value ?? ""}
          onChange={(value) => onChange(value)}
          placeholder={field.placeholder}
          // TipTap editor exposes readOnly (not disabled); honour both the
          // per-field flag and the form-level read-only mode
          readOnly={fieldDisabled || readOnly}
          // px string — the editor feeds this into a CSS custom property
          minHeight={editorMinHeight}
          className="text-start"
        />
      </React.Suspense>
    );
  }
  if (field.type === "password" && field.passwordPolicy !== undefined)
    return (
      <div className="relative w-full">
        <PasswordWithPolicyField
          id={field.name}
          value={value ?? ""}
          onValueChange={(val) => onChange(val)}
          policy={field.passwordPolicy}
          policyLoading={field.passwordPolicyLoading}
          policyError={field.passwordPolicyError}
          onRetryPolicy={field.onRetryPasswordPolicy}
          required={required}
          className={cn(inputHeight, "text-start", invalid && "border-nx-danger")}
          placeholder={field.placeholder}
          disabled={fieldDisabled}
          readOnly={readOnly}
          autoComplete={field.autoComplete ?? "new-password"}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          alwaysShowChecklist={
            Boolean(value) ||
            Boolean(field.passwordPolicyLoading) ||
            Boolean(field.passwordPolicyError)
          }
          showStrengthBar={true}
          surface="nexus"
          t={t}
        />
      </div>
    );
  if (field.type === "password")
    return (
      <div className="relative w-full">
        <PasswordInput
          id={field.name}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          className={cn(inputHeight, "text-start", invalid && "border-nx-danger")}
          placeholder={field.placeholder}
          disabled={fieldDisabled}
          readOnly={readOnly}
          autoComplete={field.autoComplete ?? "new-password"}
          data-1p-ignore="true"
          data-bwignore="true"
          data-lpignore="true"
          data-protonpass-ignore="true"
          data-dashlane-ignore="true"
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          showStrengthIndicator={true} // Enable for admin forms
        />
      </div>
    );
  return (
    <div className="relative w-full">
      <Input
        id={field.name}
        type={field.type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={cn(inputHeight, "text-start", invalid && "border-nx-danger")}
        placeholder={field.placeholder}
        min={field.min}
        max={field.max}
        step={field.step}
        pattern={field.pattern}
        minLength={field.minLength}
        maxLength={field.maxLength}
        disabled={fieldDisabled}
        readOnly={readOnly}
        autoComplete={field.autoComplete ?? "off"}
        data-1p-ignore="true"
        data-bwignore="true"
        data-lpignore="true"
        data-protonpass-ignore="true"
        data-dashlane-ignore="true"
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        dir={direction}
      />
    </div>
  );
}
