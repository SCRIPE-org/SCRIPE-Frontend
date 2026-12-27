import { useRouter } from "@core/routing/navigation";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Card } from "@core/ui/card";
import { TabsContent } from "@core/ui/tabs";
import { EmptyState } from "@core/ui/empty-state";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@core/ui/tooltip";
import { ArrowRight, AlertCircle, Plus, Trash2, Building } from "lucide-react";
import type { RepresentativeProps } from "./ContactProfilePanel";
import { profileDate } from "./contactProfileDisplay";
import { otherContactId } from "./contactProfileDisplay";
export function ProfileRepresentatives({ profile, vm, representativesList }: RepresentativeProps) {
  const { t, language } = useI18n();
  const formatDate = (value?: string) => profileDate(value, language);
  const router = useRouter();
  return (
    <TabsContent value="representatives" className="space-y-4">
      {/* Informative Contract Pending Banner */}
      <div className="rounded-xl border border-warning/30 bg-warning/10 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-nx-warning-strong" />
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-nx-ink">
                {t("contact.profile.representativesContractPending")}
              </h4>
              <Badge variant="warning" className="text-[10px]">
                {t("contact.profile.planned")}
              </Badge>
            </div>
            <p className="text-xs font-medium leading-relaxed text-nx-ink-2">
              {t("contact.profile.representativesContractPendingBanner")}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-base font-semibold text-nx-ink">
            {t("contact.profile.representativesTitle")}
          </h3>
          <p className="text-xs text-nx-ink-3">{t("contact.profile.representativesDesc")}</p>
        </div>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="sm"
                aria-disabled="true"
                onClick={(event) => event.preventDefault()}
                className="cursor-not-allowed gap-1.5 self-start text-xs opacity-50 aria-disabled:pointer-events-auto aria-disabled:active:shadow-none sm:self-auto"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("contact.profile.addRepresentative")}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p className="text-xs">{t("contact.profile.addRepresentativeDisabledTooltip")}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      {representativesList.length === 0 ? (
        <EmptyState
          icon={Building}
          title={t("contact.profile.noRepresentatives")}
          description={t("contact.profile.noRepresentativesDesc")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {representativesList.map((rep) => {
            const relatedId = otherContactId(profile.id, rep.sourceContactId, rep.targetContactId);
            return (
              <Card
                key={rep.id}
                className="border-nx-line hover:border-nx-line-hi flex flex-col justify-between bg-nx-surface p-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="success">{rep.relationshipType}</Badge>
                    {vm.permissions.canRemoveRelationship && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-nx-ink-3 hover:text-destructive"
                        aria-label={`${t("contact.deleteTitle")}: ${rep.relationshipType}`}
                        onClick={() =>
                          vm.handleRemoveRelationship(rep.id).catch(() => {
                            /* Error already shown by the profile model. */
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  <div>
                    <div className="text-xs text-nx-ink-3">
                      {t("contact.profile.canonicalContactId")}
                    </div>
                    <div className="truncate font-mono text-xs text-nx-ink" title={relatedId}>
                      {relatedId}
                    </div>
                  </div>
                  <div className="text-[11px] text-nx-ink-3">
                    {t("contact.profile.createdOn")}: {formatDate(rep.createdAt)}
                  </div>
                </div>

                <div className="border-nx-line mt-3 border-t pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!relatedId || relatedId === profile.id}
                    onClick={() => router.push(`/contacts/directory/${relatedId}`)}
                    className="h-8 w-full justify-between text-xs text-nx-accent hover:text-nx-accent"
                  >
                    <span>{t("contact.profile.showPerson")}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            );
          })}{" "}
        </div>
      )}
    </TabsContent>
  );
}
