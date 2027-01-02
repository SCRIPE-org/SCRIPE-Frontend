"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";

interface IndustrySwitchProps {
  value: string | null;
  options: { slug: string; label: string }[];
  onChange: (slug: string) => void;
  hasAnswers?: boolean;
}

/**
 * Auth Campus industry selector (shown statically if answered in Discovery).
 */
export function IndustrySwitch({
  value,
  options,
  onChange,
  hasAnswers = false,
}: IndustrySwitchProps) {
  const { t } = useI18n();

  if (hasAnswers || options.length <= 1) {
    const activeOpt = options.find((opt) => opt.slug === value) ?? options[0];
    const displayName = activeOpt?.label ?? value;
    if (!displayName) return null;
    return (
      <p className="text-[14px] text-[var(--ink2)]">
        {t("signup.plans.industry.prefix")}{" "}
        <span className="font-semibold text-[var(--ink)]">{displayName}</span>
      </p>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 text-[14px] text-[var(--ink2)]">
      <span>{t("signup.plans.industry.prefix")}</span>
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger className="h-9 w-[176px] rounded-xl border border-[var(--line2)] bg-[var(--field)] text-[14px] font-semibold text-[var(--ink)]">
          <SelectValue placeholder={t("signup.plans.industry.ariaLabel")} />
        </SelectTrigger>
        <SelectContent className="border-[var(--line2)] bg-[var(--campus-ground)] text-[var(--ink)]">
          {options.map((opt) => (
            <SelectItem key={opt.slug} value={opt.slug} className="cursor-pointer text-[14px]">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
