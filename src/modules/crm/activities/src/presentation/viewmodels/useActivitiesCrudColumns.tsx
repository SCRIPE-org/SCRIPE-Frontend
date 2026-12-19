"use client";

import { useMemo } from "react";
import { useRouter } from "@core/routing/navigation";
import { FileText, Phone, Users, CheckCircle2, Mail, Building2, Calendar } from "lucide-react";
import { CellAvatar, CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import type { DataGridColumn } from "@core/crud/table/types";
import type { CrmActivity, SalesActivityKind } from "../../domain/entities/CrmActivityEntity";
import type { ExecutionDeskAccountSummary } from "../utils/activitiesExecutionDeskHelpers";
import { isActivityWorkItemDone } from "../utils/activitiesFilteringHelpers";

function getActivityKindIcon(kind: SalesActivityKind) {
  switch (kind) {
    case "CallLog":
      return Phone;
    case "MeetingLog":
      return Users;
    case "FollowUpLinked":
      return CheckCircle2;
    case "CommunicationSent":
      return Mail;
    case "Note":
    default:
      return FileText;
  }
}

/** Builds column definitions for the CRM Activities Execution Desk `GenericCrudView`. */
export function useActivitiesCrudColumns(
  language: string,
  t: (key: string) => string,
  accountsMap: Map<string, ExecutionDeskAccountSummary>,
): DataGridColumn<CrmActivity>[] {
  const router = useRouter();
  const isAr = language === "ar";

  return useMemo<DataGridColumn<CrmActivity>[]>(
    () => [
      {
        key: "summary",
        label: t("crmActivities.table.activity"),
        locked: true,
        sortable: true,
        priority: "core",
        minWidth: 240,
        render: (_val, activity: CrmActivity) => {
          const Icon = getActivityKindIcon(activity.activityKind);
          const kindLabel = t(`crmActivities.kinds.${activity.activityKind}`);
          const secondary = activity.bodyText ? `${kindLabel} · ${activity.bodyText}` : kindLabel;

          return (
            <CellIdentity
              leading={
                <div className="size-7 rounded-nx-md bg-nx-raised border border-nx-line flex items-center justify-center shrink-0">
                  <Icon className="size-3.5 text-nx-accent" aria-hidden="true" />
                </div>
              }
              primary={activity.summary}
              secondary={secondary}
            />
          );
        },
      },
      {
        key: "accountId",
        label: t("crmActivities.table.account"),
        priority: "core",
        groupable: true,
        minWidth: 160,
        render: (_val, activity: CrmActivity) => {
          if (!activity.accountId) {
            return <span className="text-nx-ink-3 text-xs">—</span>;
          }
          const account = accountsMap.get(activity.accountId);
          const accountName = account
            ? isAr && account.nameAr
              ? account.nameAr
              : account.nameEn
            : t("crmActivities.table.accountRef");

          return (
            <CellIdentity
              leading={
                <Building2 className="size-3.5 text-nx-accent shrink-0" aria-hidden="true" />
              }
              primary={accountName}
              onClick={() => router.push(`/crm/accounts/${activity.accountId}`)}
            />
          );
        },
      },
      {
        key: "actorDisplaySnapshot",
        label: t("crmActivities.table.actor"),
        sortable: true,
        priority: "secondary",
        groupable: true,
        minWidth: 140,
        render: (_val, activity: CrmActivity) => (
          <CellAvatar name={activity.actorDisplaySnapshot} size="sm" />
        ),
      },
      {
        key: "workItemStatus",
        label: t("crmActivities.table.followUp"),
        priority: "core",
        groupable: true,
        minWidth: 130,
        render: (_val, activity: CrmActivity) => {
          if (!activity.workItemStatus) {
            return (
              <CellStatusDot
                variant="inline"
                tone="neutral"
                label={t("crmActivities.table.noFollowUp")}
              />
            );
          }
          const isDone = isActivityWorkItemDone(activity.workItemStatus);
          return (
            <CellStatusDot
              variant="pill"
              tone={isDone ? "success" : "info"}
              label={activity.workItemStatus}
            />
          );
        },
      },
      {
        key: "activityKind",
        label: t("crmActivities.form.activityType"),
        sortable: true,
        priority: "detail",
        defaultHidden: true,
        groupable: true,
        minWidth: 120,
        render: (_val, activity: CrmActivity) => (
          <CellStatusDot
            variant="pill"
            tone="neutral"
            label={t(`crmActivities.kinds.${activity.activityKind}`)}
          />
        ),
      },
      {
        key: "occurredAtUtc",
        label: t("crmActivities.table.occurredAt"),
        sortable: true,
        priority: "detail",
        minWidth: 120,
        render: (_val, activity: CrmActivity) => (
          <CellDate
            value={activity.occurredAtUtc}
            format="medium"
            muted
            leadingIcon={<Calendar className="size-3.5" />}
          />
        ),
      },
    ],
    [t, accountsMap, router, isAr],
  );
}
