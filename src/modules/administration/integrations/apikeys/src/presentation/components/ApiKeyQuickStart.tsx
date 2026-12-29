"use client";

import { KeyRound } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardHeader, CardTitle, CardDescription } from "@core/ui/card";

/** Point callers to the host's actual credential header without echoing a credential. */
export function ApiKeyQuickStart() {
  const { t } = useI18n();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <KeyRound aria-hidden className="size-4" />
          {t("apikeys.quickstart.title")}
        </CardTitle>
        <CardDescription>
          {t("apikeys.quickstart.desc")}{" "}
          <code dir="ltr" className="text-nx-ink">
            X-API-Key
          </code>
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
