import { ListFilter } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";

interface ApiKeyScopeFilterProps {
  onTriggerBlur?: React.FocusEventHandler<HTMLButtonElement>;
  onCloseAutoFocus?: () => void;
  triggerRef?: React.Ref<HTMLButtonElement>;
  codes: readonly string[];
  selected: string | null;
  onSelect: (scope: string | null) => void;
}

export function ApiKeyScopeFilter({
  onCloseAutoFocus,
  onTriggerBlur,
  codes,
  selected,
  onSelect,
  triggerRef,
}: ApiKeyScopeFilterProps) {
  const { t, direction } = useI18n();
  if (!codes.length) return null;

  return (
    <Select
      dir={direction}
      value={selected === null ? "all" : "scope:" + selected}
      onValueChange={(value) => onSelect(value === "all" ? null : value.slice("scope:".length))}
    >
      <SelectTrigger
        ref={triggerRef}
        onBlur={onTriggerBlur}
        aria-label={t("apikeys.list.scope")}
        className="h-10 w-full min-w-0 max-w-full bg-nx-surface font-medium md:h-8 md:w-56 md:text-xs [&>span]:min-w-0 [&>span]:flex-1"
      >
        <ListFilter
          className="size-4 shrink-0 text-nx-ink-3"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <SelectValue />
      </SelectTrigger>
      <SelectContent onCloseAutoFocus={onCloseAutoFocus} className="max-w-[min(24rem,90vw)]">
        <SelectItem value="all">{t("apikeys.list.allScopes")}</SelectItem>
        {codes.map((code) => (
          <SelectItem key={code} value={"scope:" + code}>
            <bdi className="block max-w-full truncate font-mono text-xs" dir="ltr" title={code}>
              {code}
            </bdi>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
