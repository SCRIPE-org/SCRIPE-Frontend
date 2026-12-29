import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";

function Scope({ code }: { code: string }) {
  return (
    <Badge
      variant="secondary"
      dir="ltr"
      className="min-w-0 max-w-full whitespace-normal rounded-nx-sm font-mono text-xs [overflow-wrap:anywhere]"
    >
      {code}
    </Badge>
  );
}

export function ApiKeyScopesCell({ scopes }: { scopes: readonly string[] }) {
  const { t, language } = useI18n();
  if (!scopes.length) return <span className="text-sm text-nx-ink-2">—</span>;
  const visible = scopes.slice(0, scopes.length > 2 ? 1 : 2);
  const extra = scopes.length - visible.length;
  return (
    <div className="flex min-w-0 max-w-64 flex-wrap items-center gap-1">
      {visible.map((code) => (
        <Scope key={code} code={code} />
      ))}
      {extra > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-8 gap-1 px-2 py-1 text-xs text-nx-accent"
              aria-label={t("apikeys.allScopes")}
            >
              <bdi dir="ltr">+{new Intl.NumberFormat(language).format(extra)}</bdi>{" "}
              {t("apikeys.more")}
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
