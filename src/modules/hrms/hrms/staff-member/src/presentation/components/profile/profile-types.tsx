"use client";

import React from "react";
import { Badge } from "@core/ui/badge";
import type { StatusTone } from "@core/ui/status-badge";
import type { useEmployeeProfileViewModel } from "../../viewmodels/useEmployeeProfileViewModel";

export type EmployeeProfileVm = ReturnType<typeof useEmployeeProfileViewModel>;

export type ProfileTranslateFn = (
  key: string,
  params?: Record<string, string | number>
) => string;

export function renderEmployeeStatusBadge(status: string, t: ProfileTranslateFn) {
  switch (status?.toLowerCase()) {
    case "active":
      return (
        <Badge className="border-success/20 bg-success/10 text-success">
          {t("staffMember.status.active")}
        </Badge>
      );
    case "pendingstart":
      return (
        <Badge className="border-info/20 bg-info/10 text-info">
          {t("staffMember.status.pendingStart")}
        </Badge>
      );
    case "ended":
    case "terminated":
      return (
        <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
          {t("staffMember.status.ended")}
        </Badge>
      );
    case "onleave":
      return (
        <Badge className="border-warning/20 bg-warning/10 text-warning">
          {t("staffMember.status.onLeave")}
        </Badge>
      );
    default:
      return (
        <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
          {t("staffMember.status.inactive")}
        </Badge>
      );
  }
}

export function resolveLifecycleChangeTypeBadge(
  changeType: string,
  t: ProfileTranslateFn
): { label: string; tone: StatusTone } {
  switch (changeType) {
    case "Hire":
      return {
        label: t("staffMember.profile.changeTypeHire"),
        tone: "success",
      };
    case "TransferBranch":
    case "TransferDepartment":
      return {
        label: t("staffMember.profile.changeTypeTransfer"),
        tone: "info",
      };
    case "Promotion":
      return {
        label: t("staffMember.profile.changeTypePromotion"),
        tone: "success",
      };
    case "ManagerChange":
      return {
        label: t("staffMember.profile.changeTypeManagerChange"),
        tone: "neutral",
      };
    case "ProbationEvaluation":
      return {
        label: t("staffMember.profile.changeTypeProbation"),
        tone: "warning",
      };
    case "Termination":
      return {
        label: t("staffMember.profile.changeTypeTermination"),
        tone: "danger",
      };
    default:
      return {
        label: changeType,
        tone: "neutral",
      };
  }
}

function getLocalizedDepartmentFromMeta(
  meta: Record<string, string | null> | null | undefined,
  prefix: "previous" | "new",
  language: string
) {
  if (!meta) return undefined;
  const ar = meta[`${prefix}DepartmentNameAr`];
  const en = meta[`${prefix}DepartmentNameEn`];
  if (language === "ar") return ar || en || undefined;
  return en || ar || undefined;
}

export function localizeLifecycleReason(
  reason: string | null | undefined,
  t: ProfileTranslateFn
) {
  if (!reason) return "";
  if (reason === "New hire onboarding") {
    return t("staffMember.profile.newHireOnboarding");
  }
  const candidateMatch = reason.match(/^Converted from recruitment candidate\s+(.+)$/i);
  if (candidateMatch) {
    return t("staffMember.profile.convertedFromCandidate").replace("{number}", candidateMatch[1].trim());
  }
  return reason;
}

export function localizeLifecycleNotes(
  notes: string | null | undefined,
  t: ProfileTranslateFn
) {
  if (!notes) return "";
  const convMatch = notes.match(
    /^Converted from recruitment candidate\s+([^\s]+)\s+into employee\s+([^\s]+)\s*\((.+)\)\.?$/i
  );
  if (convMatch) {
    const titleText =
      convMatch[3].trim() === "Unassigned"
        ? t("staffMember.profile.unassigned")
        : convMatch[3].trim();
    return t("staffMember.profile.convertedToEmployeeNotes")
      .replace("{number}", convMatch[1].trim())
      .replace("{code}", convMatch[2].trim())
      .replace("{title}", titleText);
  }
  return notes;
}

export function localizeLifecycleSummary(
  item: EmployeeProfileVm["history"][number],
  side: "prev" | "new",
  language: string,
  t: ProfileTranslateFn
) {
  const raw = side === "prev" ? item.previousSummary : item.newSummary;
  if (!raw) return "";
  const meta = item.metadata;
  const prefix = side === "prev" ? "previous" : "new";
  const unassigned = t("staffMember.profile.unassigned");

  if (raw === "Hired as Unassigned") {
    return t("staffMember.profile.hiredAsUnassigned");
  }

  if (meta && item.changeType === "Hire" && side === "new") {
    const jobTitle = meta.jobTitle || meta.newJobTitle;
    const branch = meta.newBranchName;
    const dept = getLocalizedDepartmentFromMeta(meta, "new", language);
    if (jobTitle && !branch && !dept && raw.startsWith("Hired as ")) {
      return t("staffMember.profile.hiredAsSummary").replace(
        "{title}",
        jobTitle === "Unassigned" ? unassigned : jobTitle
      );
    }
    if (branch || dept) {
      const hiredPrefix = t("staffMember.profile.hiredAsSummary").replace(
        "{title}",
        jobTitle && jobTitle !== "Unassigned" ? jobTitle : unassigned
      );
      const branchDept = t("staffMember.profile.branchDeptSummary")
        .replace("{branch}", branch || unassigned)
        .replace("{dept}", dept || unassigned);
      return `${hiredPrefix} | ${branchDept}`;
    }
  }

  const hiredWithBranchMatch = raw.match(
    /^Hired as (.+?)\s*\|\s*Branch:\s*(.+?),\s*Dept:\s*(.+)$/i
  );
  if (hiredWithBranchMatch) {
    const roleVal =
      hiredWithBranchMatch[1].trim() === "Unassigned"
        ? unassigned
        : hiredWithBranchMatch[1].trim();
    const branchVal =
      meta?.newBranchName ||
      (hiredWithBranchMatch[2].trim() === "Unassigned"
        ? unassigned
        : hiredWithBranchMatch[2].trim());
    const deptVal =
      getLocalizedDepartmentFromMeta(meta, "new", language) ||
      (hiredWithBranchMatch[3].trim() === "Unassigned"
        ? unassigned
        : hiredWithBranchMatch[3].trim());
    return `${t("staffMember.profile.hiredAsSummary").replace(
      "{title}",
      roleVal
    )} | ${t("staffMember.profile.branchDeptSummary")
      .replace("{branch}", branchVal)
      .replace("{dept}", deptVal)}`;
  }

  const hiredAsOnlyMatch = raw.match(/^Hired as (.+)$/i);
  if (hiredAsOnlyMatch) {
    const val =
      hiredAsOnlyMatch[1].trim() === "Unassigned" ? unassigned : hiredAsOnlyMatch[1].trim();
    return t("staffMember.profile.hiredAsSummary").replace("{title}", val);
  }

  const branchDeptMatch = raw.match(/^Branch:\s*(.+?),\s*Dept:\s*(.+)$/i);
  if (branchDeptMatch) {
    const branchVal =
      meta?.[`${prefix}BranchName`] ||
      (branchDeptMatch[1].trim() === "Unassigned"
        ? unassigned
        : branchDeptMatch[1].trim());
    const deptVal =
      getLocalizedDepartmentFromMeta(meta, prefix, language) ||
      (branchDeptMatch[2].trim() === "Unassigned"
        ? unassigned
        : branchDeptMatch[2].trim());
    return t("staffMember.profile.branchDeptSummary")
      .replace("{branch}", branchVal)
      .replace("{dept}", deptVal);
  }

  const titleGradeMatch = raw.match(/^Title:\s*(.+?),\s*Grade:\s*(.+)$/i);
  if (titleGradeMatch) {
    const titleVal =
      meta?.[`${prefix}JobTitle`] ||
      (titleGradeMatch[1].trim() === "Unassigned" ? unassigned : titleGradeMatch[1].trim());
    const gradeVal =
      meta?.[`${prefix}JobGrade`] ||
      (titleGradeMatch[2].trim() === "Unassigned"
        ? unassigned
        : titleGradeMatch[2].trim());
    return t("staffMember.profile.titleGradeSummary")
      .replace("{title}", titleVal)
      .replace("{grade}", gradeVal);
  }

  const mgrMatch = raw.match(/^Manager:\s*(.+)$/i);
  if (mgrMatch) {
    const mgrVal =
      meta?.[`${prefix}ManagerName`] ||
      (mgrMatch[1].trim() === "Unassigned" ? unassigned : mgrMatch[1].trim());
    return t("staffMember.profile.managerSummary").replace("{name}", mgrVal);
  }

  const outcomeMatch = raw.match(/^Outcome:\s*(.+?),\s*End:\s*(.+)$/i);
  if (outcomeMatch) {
    const rawOut = outcomeMatch[1].trim();
    const outLocalized =
      rawOut === "Passed"
        ? t("staffMember.profile.probationPassed")
        : rawOut === "Extended"
          ? t("staffMember.profile.probationExtended")
          : rawOut === "Failed"
            ? t("staffMember.profile.probationFailed")
            : rawOut === "Pending"
              ? t("staffMember.profile.probationPending")
              : rawOut === "None"
                ? unassigned
                : rawOut;
    const endVal = outcomeMatch[2].trim() === "None" ? unassigned : outcomeMatch[2].trim();
    return t("staffMember.profile.outcomeEndSummary")
      .replace("{outcome}", outLocalized)
      .replace("{endDate}", endVal);
  }

  const terminatedMatch = raw.match(/^Terminated:\s*(.+?),\s*End:\s*(.+)$/i);
  if (terminatedMatch) {
    return t("staffMember.profile.terminatedEndSummary")
      .replace("{reason}", terminatedMatch[1].trim())
      .replace("{endDate}", terminatedMatch[2].trim());
  }

  return raw;
}
