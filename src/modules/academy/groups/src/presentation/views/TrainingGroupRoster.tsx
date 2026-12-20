import { useMemo } from "react";
import Link from "@core/routing/link";
import { ArrowLeftRight, Phone, UserMinus, UserPlus } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveIntlLocale } from "@core/common/utils";
import {
  CellDate,
  CellIdentity,
  CellStatusDot,
  TanStackCrudTable,
  type CrudAction,
  type CrudColumn,
} from "@core/crud";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { preferredName } from "@modules/academy/shared";
import type { GroupRosterItem } from "../../domain/entities/TrainingGroup";
import type { TrainingGroupWorkspace } from "../viewmodels/useTrainingGroupDetailViewModel";
interface GroupRosterTableRow extends GroupRosterItem {
  id: string;
}

export function TrainingGroupRoster({
  vm,
  isFull,
  setTransferTargetItem,
  setRemoveTargetItem,
  onAssign,
}: {
  vm: TrainingGroupWorkspace;
  isFull: boolean;
  setTransferTargetItem: (row: GroupRosterItem) => void;
  setRemoveTargetItem: (row: GroupRosterItem) => void;
  onAssign: () => void;
}) {
  const { t, language } = useI18n();
  const { group, roster, canManage, canTransfer, loading, canAssign } = vm;
  const rosterRows: GroupRosterTableRow[] = useMemo(
    () => roster.map((r) => ({ ...r, id: r.membershipId })),
    [roster],
  );

  const rosterColumns: CrudColumn<GroupRosterTableRow>[] = useMemo(
    () => [
      {
        key: "athleteNameEn",
        label: t("academyGroups.athleteName"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, item) => (
          <CellIdentity
            primary={
              <bdi>{preferredName(item.athleteNameEn, item.athleteNameAr, language) || "—"}</bdi>
            }
          />
        ),
      },
      {
        key: "dateOfBirth",
        label: t("academyGroups.dobGender"),
        priority: "detail",
        hideOnMobile: true,
        render: (_, item) => (
          <span className="text-xs text-nx-ink-2">
            {item.dateOfBirth || "—"} {item.gender ? `· ${item.gender}` : ""}
          </span>
        ),
      },
      {
        key: "enrollmentStatus",
        label: t("academyGroups.enrollmentStatus"),
        priority: "core",
        render: (_, item) => (
          <CellStatusDot
            label={item.enrollmentStatus}
            tone={item.enrollmentStatus === "Active" ? "success" : "neutral"}
          />
        ),
      },
      {
        key: "startDate",
        label: t("academyGroups.joinedDate"),
        priority: "secondary",
        render: (_, item) => (
          <CellDate
            value={item.startDate}
            format="medium"
            locale={resolveIntlLocale(language)}
            muted
          />
        ),
      },
      {
        key: "emergencyPhone",
        label: t("academyGroups.emergencyContact"),
        priority: "secondary",
        render: (_, item) => (
          <div className="text-xs space-y-0.5">
            {(item.guardianNameEn || item.emergencyContactName) && (
              <p className="font-medium text-nx-ink">
                <bdi>{item.guardianNameEn || item.emergencyContactName}</bdi>
              </p>
            )}
            {(item.emergencyContactPhone || item.emergencyPhone) && (
              <p className="flex items-center gap-1 text-nx-ink-2">
                <Phone className="h-3 w-3" aria-hidden="true" />
                <span>{item.emergencyContactPhone || item.emergencyPhone}</span>
              </p>
            )}
          </div>
        ),
      },
    ],
    [language, t],
  );

  const rosterActions: CrudAction<GroupRosterTableRow>[] = useMemo(() => {
    const list: CrudAction<GroupRosterTableRow>[] = [];
    if (canManage && canTransfer) {
      list.push({
        label: t("academyGroups.transferAthlete"),
        icon: <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />,
        onClick: async (row) => setTransferTargetItem(row),
      });
    }
    if (canManage) {
      list.push({
        label: t("academyGroups.removeAthlete"),
        icon: <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />,
        variant: "destructive",
        onClick: async (row) => setRemoveTargetItem(row),
      });
    }
    return list;
  }, [canManage, canTransfer, t, setTransferTargetItem, setRemoveTargetItem]);

  if (!group) return null;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-nx-ink-2">{t("academyGroups.activeRoster")}</p>
        {canAssign && (
          <Button size="sm" disabled={isFull} onClick={onAssign} className="gap-2">
            <UserPlus className="size-4" aria-hidden="true" />
            <span>{t("academyGroups.assignAthlete")}</span>
          </Button>
        )}
      </div>

      {isFull && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>{t("academyGroups.capacityFullBanner", { max: group.maxCapacity })}</span>
            <Button asChild size="sm" variant="outline">
              <Link href="/academy/enrollments">{t("academyGroups.waitlist")}</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <TanStackCrudTable<GroupRosterTableRow>
        tableId="academy.group-roster"
        data={rosterRows}
        columns={rosterColumns}
        actions={rosterActions}
        loading={loading}
        emptyLabel={t("academyGroups.emptyRoster")}
        enableResponsiveColumns
        enableDensityToggle
        hidePagination
      />
    </div>
  );
}
