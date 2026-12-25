"use client";

import React, { memo } from "react";
import Link from "@core/routing/link";
import { useI18n } from "@core/providers/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Progress } from "@core/ui/progress";
import { Lock, Smartphone, KeyRound, Sparkles, ExternalLink } from "lucide-react";
import type { AuthMethodPosture } from "../../domain/entities/SecurityEntities";

interface AuthMethodsPostureProps {
  methods: AuthMethodPosture[];
  cardClasses?: string;
}

const METHOD_ICONS: Record<string, typeof Lock> = {
  pwd: Lock,
  mfa: Smartphone,
  sso: KeyRound,
  passkey: Sparkles,
};

/**
 * AuthMethodsPosture
 */
export const AuthMethodsPosture = memo(function AuthMethodsPosture({
  methods,
  cardClasses,
}: AuthMethodsPostureProps) {
  const { t } = useI18n();

  return (
    <Card
      className={`flex h-full flex-col border-nx-line bg-nx-surface text-nx-ink ${cardClasses || ""}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-md border border-primary/20 bg-primary/10 p-1.5 text-primary">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold text-nx-ink">
                {t("security.authMethods.title") || "Authentication Methods"}
              </CardTitle>
              <CardDescription className="text-xs text-nx-ink-3">
                {t("security.authMethods.description") ||
                  "Credential policies and authentication factor adoption"}
              </CardDescription>
            </div>
          </div>

          <Button variant="ghost" size="sm" asChild className="h-7 gap-1 text-xs text-primary">
            <Link href="/users">
              <span>{t("security.manage") || "Manage"}</span>
              <ExternalLink className="h-3 w-3 rtl:scale-x-[-1]" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {methods.map((method) => {
            const Icon = METHOD_ICONS[method.id] || Lock;

            return (
              <div
                key={method.id}
                className="flex flex-col justify-between space-y-3 rounded-lg border border-nx-line bg-nx-raised p-3.5 transition-colors hover:border-nx-line-hi hover:bg-nx-raised"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-md bg-nx-raised p-2 text-nx-ink">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-nx-ink">{method.name}</p>
                      <p className="mt-0.5 text-lg font-bold tracking-tight text-nx-ink">
                        {method.coverage}
                      </p>
                    </div>
                  </div>

                  <Badge
                    variant={
                      method.status === "enforced"
                        ? "success"
                        : method.status === "active"
                          ? "default"
                          : "outline"
                    }
                    className="shrink-0 text-[10px] font-bold uppercase"
                  >
                    {t(`security.authMethods.statuses.${method.status}`) || method.status}
                  </Badge>
                </div>

                {/* Optional progress bar for percentage based adoption */}
                {typeof method.adoptionPercentage === "number" && (
                  <div className="space-y-1">
                    <Progress
                      value={method.adoptionPercentage}
                      aria-label={method.name}
                      className="h-1.5"
                    />
                  </div>
                )}

                <p className="text-[11px] leading-relaxed text-nx-ink-2">{method.details}</p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
});
