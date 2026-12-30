import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { EmptyState } from "@core/ui/empty-state";
import { ArrowRight, Users, Plus, Trash2 } from "lucide-react";
import type { ContactProfilePanel } from "./ContactProfilePanel";
export function ProfileRelationships({ profile, vm }: ContactProfilePanel) {
  const { t } = useI18n();
  const router = useRouter();
  const contactId = profile.id;
  return (
    <TabsContent value="relationships" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-nx-ink">
          {t("contact.profile.tabRelationships")}
        </h3>
        {vm.permissions.canManageRelationships && (
          <Button
            size="sm"
            onClick={() => vm.setIsAddRelationshipOpen(true)}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("contact.profile.addRelationship")}</span>
          </Button>
        )}
      </div>

      {profile.relationships.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t("contact.profile.noRelationships")}
          description="Establish connections such as parent/guardian, club member, employee, or partner."
          action={
            vm.permissions.canManageRelationships ? (
              <Button variant="outline" onClick={() => vm.setIsAddRelationshipOpen(true)}>
                {t("contact.profile.addRelationship")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {profile.relationships.map((rel) => {
            const isOutbound = rel.sourceContactId === contactId;
            const otherContactId = isOutbound ? rel.targetContactId : rel.sourceContactId;
            const relatedInfo = otherContactId ? vm.relatedContactsMap[otherContactId] : undefined;
            const canNavigate = Boolean(otherContactId && otherContactId !== contactId);

            return (
              <Card
                key={rel.id}
                className="border-nx-line flex items-center justify-between gap-4 bg-nx-surface p-4"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{rel.relationshipType}</Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px]"
                      data-testid="relationship-direction-badge"
                    >
                      {isOutbound
                        ? t("contact.profile.outboundRelation")
                        : t("contact.profile.inboundRelation")}
                    </Badge>
                  </div>
                  <div className="truncate text-sm font-medium text-nx-ink">
                    {relatedInfo?.displayName || otherContactId}
                  </div>
                  <div className="truncate font-mono text-xs text-nx-ink-3">
                    {t("contact.profile.relatedContact")}: {otherContactId}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {canNavigate && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-xs"
                      data-testid="relationship-navigate-btn"
                      onClick={() => router.push(`/contacts/directory/${otherContactId}`)}
                    >
                      <span>{t("contact.profile.openRelatedProfile")}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                    </Button>
                  )}
                  {vm.permissions.canRemoveRelationship && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-nx-ink-3 hover:text-destructive"
                      aria-label={`${t("contact.deleteTitle")}: ${rel.relationshipType}`}
                      onClick={() =>
                        vm.handleRemoveRelationship(rel.id).catch(() => {
                          /* Error already shown by the profile model. */
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </TabsContent>
  );
}
