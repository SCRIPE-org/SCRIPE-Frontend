import { CheckCircle2, Clock, Users, X } from "lucide-react";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import { type AttendanceRow } from "../../domain/entities/Attendance";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";

export function CorrectionStats({ rows }: { rows: AttendanceRow[] }) {
  const { copy } = useAttendanceCopy();
  const presentCount = rows.filter((row) => row.attendance?.status === "Present").length;
  const lateCount = rows.filter((row) => row.attendance?.status === "Late").length;
  const absentCount = rows.filter(
    (row) =>
      row.attendance?.status === "AbsentExcused" || row.attendance?.status === "AbsentUnexcused",
  ).length;
  const expectedCount = rows.length;
  const kpiStats: StatGridItem[] = [
    {
      label: copy("kpiPresent"),
      value: presentCount,
      icon: CheckCircle2,
      featured: true,
    },
    { label: copy("kpiLate"), value: lateCount, icon: Clock },
    { label: copy("kpiAbsent"), value: absentCount, icon: X },
    { label: copy("kpiExpected"), value: expectedCount, icon: Users },
  ];
  return <StatGrid items={kpiStats} columns={4} />;
}
