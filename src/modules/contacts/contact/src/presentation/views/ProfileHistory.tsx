import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { EmptyState } from "@core/ui/empty-state";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import type { ContactProfilePanel } from "./ContactProfilePanel";
import { profileDate } from "./contactProfileDisplay";
export function ProfileHistory({ profile, vm }: ContactProfilePanel) {
  const { t, language } = useI18n();
  const formatDate = (value?: string) => profileDate(value, language);
  const router = useRouter();
  const contactId = profile.id;
  return (
    <TabsContent value="history" className="space-y-6">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-nx-ink">{t("contact.profile.tabAuditTitle")}</h3>
        <p className="text-xs text-nx-ink-3">{t("contact.profile.auditDisclaimer")}</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Entity Audit Metadata Card */}
        <Card className="border-nx-line bg-nx-surface">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-nx-accent" />
              <span>{t("contact.profile.tabAudit")}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("contact.profile.canonicalContactId")}</span>
              <span
                className="max-w-[200px] truncate font-mono text-xs text-nx-ink"
                title={profile.id}
              >
                {profile.id}
              </span>
            </div>
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("contact.profile.contactType")}</span>
              <Badge variant={profile.isPerson ? "default" : "secondary"}>{profile.type}</Badge>
            </div>
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("contact.profile.createdAtLabel")}</span>
              <span className="font-medium text-nx-ink">{formatDate(profile.createdAt)}</span>
            </div>
            <div className="border-nx-line flex justify-between border-b py-2">
              <span className="text-nx-ink-3">{t("contact.profile.lastModifiedLabel")}</span>
              <span className="font-medium text-nx-ink">{formatDate(profile.modifiedAt)}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-nx-ink-3">{t("contact.profile.recordStatus")}</span>
              <Badge variant="outline">{t("contact.profile.statusActive")}</Badge>
            </div>
          </CardContent>
        </Card>
        {vm.permissions.canViewHistory && (
          <Card className="border-nx-line bg-nx-surface">
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-nx-warning-strong" />
                  <span>{t("contact.profile.mergeCandidatesTitle")}</span>
                </span>
                <span className="bg-nx-raised rounded-full px-2 py-0.5 text-xs text-nx-ink-3">
                  {profile.mergeCandidates.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {profile.mergeCandidates.length === 0 ? (
                <EmptyState
                  icon={ShieldCheck}
                  title={t("contact.profile.noDuplicates")}
                  description="Zero merge candidates or duplicate identity conflicts detected for this contact."
                />
              ) : (
                <div className="space-y-3">
                  {profile.mergeCandidates.map((m) => {
                    const otherDuplicateId =
                      m.primaryContactId === contactId ? m.duplicateContactId : m.primaryContactId;
                    const dupInfo = otherDuplicateId
                      ? vm.relatedContactsMap[otherDuplicateId]
                      : undefined;
                    const canNavigateDup = Boolean(
                      otherDuplicateId && otherDuplicateId !== contactId,
                    );

                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="warning">{m.status}</Badge>
                            <span className="font-semibold text-nx-ink">
                              {t("contact.profile.matchScore")}:{" "}
                              {Math.round((m.matchScore ?? 0) * 100)}%
                            </span>
                          </div>
                          <div className="text-nx-ink-2">
                            {t("contact.profile.reason")}:{" "}
                            <span className="font-medium">{m.reason}</span>
                          </div>
                          {dupInfo?.displayName && (
                            <div className="max-w-[220px] truncate font-medium text-nx-ink">
                              {dupInfo.displayName}
                            </div>
                          )}
                          <div className="max-w-[220px] truncate font-mono text-nx-ink-3">
                            {t("contact.profile.duplicateContact")}: {otherDuplicateId}
                          </div>
                        </div>

                        {canNavigateDup && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1 self-start text-xs sm:self-auto"
                            onClick={() => router.push(`/contacts/directory/${otherDuplicateId}`)}
                          >
                            <span>{t("contact.profile.reviewMerge")}</span>
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}{" "}
      </div>
    </TabsContent>
  );
}
