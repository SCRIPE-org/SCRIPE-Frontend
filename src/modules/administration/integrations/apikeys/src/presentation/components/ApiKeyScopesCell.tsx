import { resolveIntlLocale } from "@core/common/utils";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";

function Scope({ code, preview = false }: { code: string; preview?: boolean }) {
  return (
    <Badge
      variant="secondary"
      dir="ltr"
      className="min-w-0 max-w-full whitespace-normal rounded-nx-sm border border-nx-line bg-nx-raised px-2 py-0.5 font-mono text-xs font-normal text-nx-ink-2 [overflow-wrap:anywhere]"
    >
      {preview ? (
        <span className="min-w-0 truncate" title={code}>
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
  const visible = scopes.slice(0, scopes.length > 2 ? 1 : 2);
  const extra = scopes.length - visible.length;
  return (
    <div
      className={
        extra
          ? "flex min-w-0 max-w-56 items-center gap-1"
          : "flex min-w-0 max-w-56 flex-wrap items-center gap-1"
      }
    >
      {visible.map((code) => (
        <Scope key={code} code={code} preview={extra > 0} />
      ))}
      {extra > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-8 shrink-0 gap-1 rounded-nx-sm px-2 py-1 text-xs font-medium text-nx-ink-2 hover:text-nx-ink"
            >
              {t("apikeys.more", {
                value: new Intl.NumberFormat(resolveIntlLocale(language)).format(extra),
              })}
              <span className="sr-only"> {t("apikeys.allScopes")}</span>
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
