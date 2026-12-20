import { useEffect, useState } from "react";
import { useRouter } from "@core/routing/navigation";
import { ArrowLeft, ShieldAlert, UserCheck, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import { LoadingRegion } from "@core/ui/loading-region";
import { DetailPageSkeleton } from "@core/ui/skeleton-composites";
import { AcademyWorkspaceGate, evaluateGroupCapacity } from "@modules/academy/shared";
import type { GroupRosterItem } from "../../domain/entities/TrainingGroup";
import { EditTrainingGroupModal } from "../components/EditTrainingGroupModal";
import {
  useGroupWorkspace,
  useTrainingGroupAccess,
} from "../viewmodels/useTrainingGroupDetailViewModel";
import { TrainingGroupRoster } from "./TrainingGroupRoster";
import { TrainingGroupCoaches } from "./TrainingGroupCoaches";
import { AssignGroupAthlete } from "./AssignGroupAthlete";
import { TransferGroupAthlete } from "./TransferGroupAthlete";
import { AssignGroupCoach } from "./AssignGroupCoach";
import { TrainingGroupHeader } from "./TrainingGroupHeader";
import { RemoveGroupAthlete } from "./RemoveGroupAthlete";
interface TrainingGroupDetailViewProps {
  groupId: string;
}

export function TrainingGroupDetailView({ groupId }: TrainingGroupDetailViewProps) {
  const access = useTrainingGroupAccess();
  return (
    <GroupDetail key={JSON.stringify([groupId, access.key])} groupId={groupId} access={access} />
  );
}
function GroupDetail({
  groupId,
  access,
}: TrainingGroupDetailViewProps & { access: ReturnType<typeof useTrainingGroupAccess> }) {
  const vm = useGroupWorkspace(access);
  const {
    canView,
    canManage,
    group,
    roster,
    coaches,
    loading,
    error,
    loadGroupDetails,
    updateGroup,

    removeCoach,
  } = vm;
  const router = useRouter();
  const { t, direction } = useI18n();
  useModuleLocales(() => import("../../../locales"), "academyGroups");
  const confirmAction = useConfirmedAction();

  const [activeTab, setActiveTab] = useState<"roster" | "coaches">("roster");
  const [showEditModal, setShowEditModal] = useState(false);

  const [showAssignAthleteModal, setShowAssignAthleteModal] = useState(false);
  const [transferTargetItem, setTransferTargetItem] = useState<GroupRosterItem | null>(null);
  const [removeTargetItem, setRemoveTargetItem] = useState<GroupRosterItem | null>(null);

  const [showAssignCoachModal, setShowAssignCoachModal] = useState(false);
  useEffect(() => {
    void loadGroupDetails(groupId);
  }, [loadGroupDetails, groupId]);

  const handleRemoveCoach = (coachId: string) => {
    confirmAction.requestConfirmation(
      async () => {
        await removeCoach(groupId, coachId);
      },
      {
        title: t("academyGroups.removeCoachConfirmTitle"),
        description: t("academyGroups.removeCoachConfirmDesc"),
        variant: "destructive",
        confirmButtonText: t("academyGroups.confirm"),
      },
    );
  };

  const handleBack = () => router.push("/academy/groups");

  if (!canView) {
    return (
      <AcademyWorkspaceGate>
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle>{t("academyGroups.unauthorizedTitle")}</AlertTitle>
            <AlertDescription>{t("academyGroups.unauthorizedDesc")}</AlertDescription>
          </Alert>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  if (loading && !group) {
    return (
      <AcademyWorkspaceGate>
        <LoadingRegion loading={true} className="p-4 sm:p-6">
          <DetailPageSkeleton />
        </LoadingRegion>
      </AcademyWorkspaceGate>
    );
  }

  if (!group) {
    return (
      <AcademyWorkspaceGate>
        <div className="mx-auto max-w-xl p-6 text-center space-y-4" dir={direction}>
          <p className="text-nx-ink-2">{t("academyGroups.groupNotFound")}</p>
          <Button onClick={handleBack} variant="outline" className="gap-2">
            <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t("academyGroups.backToGroups")}</span>
          </Button>
        </div>
      </AcademyWorkspaceGate>
    );
  }

  const capacity = evaluateGroupCapacity(group.activeMemberCount, group.maxCapacity);
  const isFull = capacity.isFull;
  return (
    <AcademyWorkspaceGate>
      <div className="mx-auto max-w-[1400px] space-y-6 p-6" dir={direction}>
        <TrainingGroupHeader
          group={group}
          canManage={canManage}
          handleBack={handleBack}
          onEdit={() => setShowEditModal(true)}
        />
        {error && (
          <Alert variant="destructive">
            <AlertTitle>{t("academyGroups.errorTitle")}</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex border-b border-nx-line gap-2">
          <Button
            type="button"
            variant={activeTab === "roster" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("roster")}
            className="gap-2"
          >
            <Users className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.roster")}</span>
            <Badge variant="outline">{roster.length}</Badge>
          </Button>
          <Button
            type="button"
            variant={activeTab === "coaches" ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveTab("coaches")}
            className="gap-2"
          >
            <UserCheck className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.coaches")}</span>
            <Badge variant="outline">{coaches.length}</Badge>
          </Button>
        </div>
        {activeTab === "roster" && (
          <TrainingGroupRoster
            vm={vm}
            isFull={isFull}
            setTransferTargetItem={setTransferTargetItem}
            setRemoveTargetItem={setRemoveTargetItem}
            onAssign={() => setShowAssignAthleteModal(true)}
          />
        )}
        {activeTab === "coaches" && (
          <TrainingGroupCoaches
            vm={vm}
            handleRemoveCoach={handleRemoveCoach}
            onAssign={() => setShowAssignCoachModal(true)}
          />
        )}
        {vm.canAssign && showAssignAthleteModal && (
          <AssignGroupAthlete
            vm={vm}
            groupId={groupId}
            close={() => setShowAssignAthleteModal(false)}
          />
        )}
        {vm.canTransfer && transferTargetItem && (
          <TransferGroupAthlete
            key={transferTargetItem.membershipId}
            vm={vm}
            groupId={groupId}
            transferTargetItem={transferTargetItem}
            close={() => setTransferTargetItem(null)}
          />
        )}
        {canManage && showAssignCoachModal && (
          <AssignGroupCoach
            vm={vm}
            groupId={groupId}
            close={() => setShowAssignCoachModal(false)}
          />
        )}
        {/* Remove Athlete Dialog */}
        {canManage && removeTargetItem && (
          <RemoveGroupAthlete
            vm={vm}
            groupId={groupId}
            removeTargetItem={removeTargetItem}
            close={() => setRemoveTargetItem(null)}
            confirmAction={confirmAction}
          />
        )}{" "}
        {showEditModal && group && (
          <EditTrainingGroupModal
            group={group}
            isOpen={showEditModal}
            onClose={() => setShowEditModal(false)}
            onSubmit={async (id, payload) => {
              await updateGroup(id, payload);
            }}
            onSuccess={() => void loadGroupDetails(groupId)}
          />
        )}
        <ConfirmationDialog
          open={confirmAction.isOpen}
          onOpenChange={(open) => {
            if (!open) confirmAction.cancel();
          }}
          title={confirmAction.options.title ?? ""}
          description={confirmAction.options.description ?? ""}
          confirmText={confirmAction.options.confirmButtonText ?? t("academyGroups.confirm")}
          variant={confirmAction.options.variant ?? "destructive"}
          isLoading={confirmAction.isPending}
          preventAutoClose
          onConfirm={confirmAction.execute}
          onCancel={confirmAction.cancel}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
