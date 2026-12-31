import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";

function Scope({
  code,
  preview = false,
  inline = false,
}: {
  code: string;
  preview?: boolean;
  inline?: boolean;
}) {
  return (
    <Badge
      variant="secondary"
      dir="ltr"
      className={
        inline
          ? "min-w-0 max-w-full shrink whitespace-nowrap rounded-md border-transparent bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-1.5 py-0.5 font-mono text-[11px] font-normal leading-tight text-nx-ink-2"
          : "min-w-0 max-w-full whitespace-normal rounded-md border-transparent bg-[color:color-mix(in_srgb,var(--nx-raised)_85%,var(--nx-surface))] px-2 py-0.5 font-mono text-xs font-normal text-nx-ink-2 [overflow-wrap:anywhere]"
      }
    >
      {preview ? (
        <span className="block min-w-0 truncate" title={code}>
          {code}
        </span>
      ) : (
        code
      )}
    </Badge>
  );
}

export function ApiKeyScopesCell({ scopes }: { scopes: readonly string[] | undefined }) {
  const { t, language } = useI18n();
  if (!scopes?.length)
    return (
      <span className="text-sm text-nx-ink-2">
        {t(scopes === undefined ? "apikeys.status.unknown" : "apikeys.scopesPanel.empty")}
      </span>
    );
  const maxVisible =
    scopes.length <= 2
      ? scopes.length
      : scopes.length === 3 && scopes.join("").length <= 20
        ? 3
        : scopes.slice(0, 2).join("").length <= 22
          ? 2
          : 1;
  const visible = scopes.slice(0, maxVisible);
  const extra = scopes.length - visible.length;
  const formattedExtra = new Intl.NumberFormat(resolveIntlLocale(language)).format(extra);
  return (
    <div className="flex min-w-0 max-w-none flex-nowrap items-center gap-1 overflow-hidden">
      {visible.map((code) => (
        <Scope key={code} code={code} preview inline />
      ))}
      {extra > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 min-h-0 shrink-0 gap-0.5 rounded-md border border-[color:color-mix(in_srgb,var(--nx-line)_65%,transparent)] bg-nx-surface px-1.5 py-0 text-[11px] font-medium text-nx-ink-2 tabular-nums hover:bg-nx-hover hover:text-nx-ink"
            >
              <bdi dir="ltr">+{formattedExtra}</bdi>
              <span className="sr-only">
                {" "}
                {t("apikeys.more", { value: formattedExtra })} {t("apikeys.allScopes")}
              </span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-80 max-w-[calc(100vw-2rem)] p-3"
            align="start"
            aria-label={t("apikeys.allScopes")}
          >
            <p className="mb-2 text-sm font-semibold text-nx-ink">{t("apikeys.allScopes")}</p>
            <div className="flex max-h-48 flex-wrap gap-1 overflow-y-auto pe-1">
              {scopes.map((code) => (
                <Scope key={code} code={code} />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
