import React from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { Calendar, Lock, Trash2, Edit3, Copy, Check } from "lucide-react";
import type { RepresentativeProps } from "./ContactProfilePanel";
import { profileDate } from "./contactProfileDisplay";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
export function ProfileIdentity({ profile, vm, representativesList }: RepresentativeProps) {
  const { t, language } = useI18n();
  const formatDate = (value?: string) => profileDate(value, language);
  const [copiedId, setCopiedId] = React.useState(false);

  const toast = useEnhancedToast();
  const timeout = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = React.useRef(0);
  React.useEffect(
    () => () => {
      request.current++;
      clearTimeout(timeout.current);
    },
    [],
  );
  async function handleCopyId() {
    if (!profile.id) return;
    const attempt = ++request.current;
    try {
      await navigator.clipboard.writeText(profile.id);
      if (attempt !== request.current) return;
      clearTimeout(timeout.current);
      setCopiedId(true);
      timeout.current = setTimeout(() => setCopiedId(false), 2000);
    } catch {
      if (attempt === request.current) {
        setCopiedId(false);
        toast.error(t("contact.profile.copyFailed"));
      }
    }
  }
  const checks = (() => {
    if (profile.isPerson) {
      const checks = [
        { label: t("contact.profile.fullName"), passed: !!profile.fullName },
        { label: t("contact.profile.summaryPhone"), passed: !!profile.primaryPhone },
        { label: t("contact.profile.summaryEmail"), passed: !!profile.primaryEmail },
        { label: t("contact.profile.activeRoles"), passed: (profile.roles?.length ?? 0) > 0 },
      ];
      return checks;
    } else {
      const checks = [
        { label: t("contact.profile.legalName"), passed: !!profile.legalName },
        { label: t("contact.profile.summaryCommercialName"), passed: !!profile.displayName },
        {
          label: t("contact.profile.corporateContact"),
          passed: !!(profile.primaryPhone || profile.primaryEmail),
        },
        {
          label: t("contact.profile.authorizedRepresentative"),
          passed: representativesList.length > 0,
        },
      ];
      return checks;
    }
  })();
  return (
    <Card className="border-nx-line overflow-hidden bg-nx-surface">
      <div className="p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <div className="bg-nx-accent-wash flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-bold text-nx-accent">
              {profile.initials}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-bold tracking-tight text-nx-ink">
                  {profile.displayName}
                </h1>
                <Badge variant={profile.isPerson ? "info" : "success"}>
                  {profile.isPerson ? t("contact.types.Person") : t("contact.types.Organization")}
                </Badge>
              </div>

              {profile.isOrganization && profile.legalName && (
                <p className="text-sm font-medium text-nx-ink-2">{profile.legalName}</p>
              )}

              {/* Canonical Reference & Type Immutability Banner */}
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-nx-ink-3">
                <div className="bg-nx-raised border-nx-line flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px]">
                  <span className="opacity-60">{t("contact.profile.shortReference")}</span>
                  <span className="max-w-[140px] truncate" title={profile.id}>
                    {profile.id.length > 18 ? `${profile.id.slice(0, 12)}…` : profile.id}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => void handleCopyId()}
                    className="ms-0.5 h-4 w-4 p-0 text-nx-ink-3 transition-colors hover:text-nx-ink"
                    title={t("contact.profile.copyCanonicalId")}
                    aria-label={t("contact.profile.copyCanonicalId")}
                  >
                    {copiedId ? (
                      <Check className="h-3 w-3 text-success" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </Button>
                </div>

                <div className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {t("contact.profile.createdOn")}: {formatDate(profile.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-nx-ink-2">
                  <Lock className="h-3.5 w-3.5 text-nx-ink-3" />
                  <span>{t("contact.profile.immutableType")}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Completeness & Quick Actions */}
          <div className="flex shrink-0 flex-col gap-3 sm:items-end">
            {/* Truthful Data Summary */}
            <div className="bg-nx-raised border-nx-line flex w-full flex-col gap-1.5 rounded-xl border p-2.5 sm:w-[220px]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-nx-ink-2">
                  {t("contact.profile.completenessScore")}
                </span>
                <span className="font-mono text-xs text-nx-ink-3">
                  {checks.filter((c) => c.passed).length}/{checks.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] text-nx-ink-3">
                {checks.map((chk) => (
                  <span
                    key={chk.label}
                    className={
                      chk.passed
                        ? "inline-flex items-center gap-0.5 font-medium text-success"
                        : "inline-flex items-center gap-0.5 text-nx-ink-3"
                    }
                  >
                    {chk.passed ? "✓" : "○"} {chk.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              {vm.permissions.canEditContact && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => vm.setIsEditNameOpen(true)}
                  className="gap-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{t("contact.profile.editName")}</span>
                </Button>
              )}

              {vm.permissions.canDeleteContact && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => vm.setIsDeleteConfirmOpen(true)}
                  className="gap-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t("contact.profile.deleteContact")}</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
