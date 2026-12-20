import { Award, Calendar, UserCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
export function TrainingGroupCoaches({
  vm,
  onAssign,
  handleRemoveCoach,
}: {
  vm: TrainingGroupWorkspace;
  onAssign: () => void;
  handleRemoveCoach: (id: string) => void;
}) {
  const { t } = useI18n();
  const { canManage, coaches } = vm;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-nx-ink-2">{t("academyGroups.coachEligibilityHint")}</p>
        {canManage && (
          <Button size="sm" onClick={onAssign} className="gap-2">
            <UserCheck className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.assignCoach")}</span>
          </Button>
        )}
      </div>

      {coaches.length === 0 ? (
        <Card className="border-nx-line bg-nx-raised p-10 text-center">
          <CardContent className="space-y-3">
            <Award className="mx-auto size-10 text-nx-ink-3" aria-hidden="true" />
            <p className="text-sm text-nx-ink-2">{t("academyGroups.noCoachesAssigned")}</p>
            {canManage && (
              <Button size="sm" onClick={onAssign} className="gap-2">
                <UserCheck className="size-4" aria-hidden="true" />
                <span>{t("academyGroups.assignHeadCoach")}</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {coaches.map((coach) => (
            <Card
              key={coach.id}
              className="border-nx-line bg-nx-raised p-4 flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-nx-ink">
                    <bdi>{coach.staffFullName}</bdi>
                  </span>
                  <Badge variant={coach.role === "HeadCoach" ? "info" : "outline"}>
                    {coach.role === "HeadCoach"
                      ? t("academyGroups.headCoach")
                      : coach.role === "AssistantCoach"
                        ? t("academyGroups.assistantCoach")
                        : coach.role}
                  </Badge>
                </div>
                {coach.staffEmail && <p className="text-xs text-nx-ink-2">{coach.staffEmail}</p>}
                <p className="text-xs text-nx-ink-2 flex items-center gap-1 pt-1">
                  <Calendar className="size-3" aria-hidden="true" />
                  <span>
                    {t("academyGroups.assignedDate")}: {coach.assignedDate}
                  </span>
                </p>
              </div>
              {canManage && (
                <Button size="sm" variant="ghost" onClick={() => handleRemoveCoach(coach.id)}>
                  {t("academyGroups.unassign")}
                </Button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
