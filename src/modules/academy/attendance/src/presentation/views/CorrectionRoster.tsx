import { useMemo } from "react";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { CellIdentity, TanStackCrudTable, type CrudColumn } from "@core/crud";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { preferredName } from "@modules/academy/shared";
import { type AttendanceRow } from "../../domain/entities/Attendance";
import { AttendanceBadge } from "../components/AttendancePrimitives";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";

interface AttendanceTableRow extends AttendanceRow {
  id: string;
}

export function CorrectionRoster({
  rows,
  version,
  loading,
  selectedAthleteId,
  setSelectedAthleteId,
  handleDiscard,
  saveError,
  saveSuccess,
}: {
  rows: AttendanceRow[];
  version?: string;
  loading: boolean;
  selectedAthleteId: string;
  setSelectedAthleteId: (id: string) => void;
  handleDiscard: () => void;
  saveError: string | null;
  saveSuccess: string | null;
}) {
  const { copy, language } = useAttendanceCopy();
  const tableRows: AttendanceTableRow[] = useMemo(
    () => rows.map((row) => ({ ...row, id: row.athleteId })),
    [rows],
  );
  const rosterColumns: CrudColumn<AttendanceTableRow>[] = useMemo(
    () => [
      {
        key: "athlete",
        label: copy("athleteCol"),
        priority: "core",
        render: (_value, row) => {
          const athleteName =
            preferredName(row.displayNameEn, row.displayNameAr, language) ||
            copy("nameUnavailable");
          const isSelected = row.athleteId === selectedAthleteId;
          return (
            <CellIdentity
              primary={<bdi>{athleteName}</bdi>}
              trailing={
                isSelected ? <Badge variant="default">{copy("selectedBadge")}</Badge> : undefined
              }
            />
          );
        },
      },
      {
        key: "status",
        label: copy("currentStatusCol"),
        priority: "core",
        render: (_value, row) => (
          <AttendanceBadge status={row.attendance?.status ?? "Unmarked"} copy={copy} />
        ),
      },
      {
        key: "auditMark",
        label: copy("auditMarkCol"),
        priority: "secondary",
        render: (_value, row) => (
          <span className="text-nx-ink-2 text-xs truncate max-w-[200px] block">
            {row.attendance?.reason ||
              (row.attendance?.version ? `v${row.attendance.version.slice(0, 6)}` : "—")}
          </span>
        ),
      },
    ],
    [copy, language, selectedAthleteId],
  );

  return (
    <div className="lg:col-span-8 rounded-2xl border border-nx-line bg-nx-raised p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-nx-line">
        <div className="flex items-center gap-2">
          <strong className="text-sm md:text-base font-bold text-nx-ink">
            {copy("registerCorrectionMode")}
          </strong>
          {version && (
            <Badge variant="outline" className="font-mono">
              v{version.slice(0, 8)}
            </Badge>
          )}
        </div>
        <Button type="button" size="sm" variant="ghost" onClick={handleDiscard}>
          {copy("restoreRecord")}
        </Button>
      </div>

      <Alert>
        <ShieldAlert className="h-4 w-4 text-nx-accent" aria-hidden="true" />
        <AlertDescription>{copy("correctionNotice")}</AlertDescription>
      </Alert>

      {saveSuccess && (
        <Alert>
          <CheckCircle2 className="h-4 w-4 text-nx-accent" aria-hidden="true" />
          <AlertDescription>{saveSuccess}</AlertDescription>
        </Alert>
      )}
      {saveError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{saveError}</AlertDescription>
        </Alert>
      )}

      <TanStackCrudTable<AttendanceTableRow>
        tableId="academy.attendance-roster"
        data={tableRows}
        columns={rosterColumns}
        loading={loading}
        emptyLabel={copy("noRosterRecords")}
        selectedRowId={selectedAthleteId}
        onRowClick={(row) => setSelectedAthleteId(row.athleteId)}
        enableResponsiveColumns
        enableDensityToggle
        hidePagination
        renderRowActionButtons={(row) => {
          const isSelected = row.athleteId === selectedAthleteId;
          return (
            <Button
              type="button"
              size="sm"
              variant={isSelected ? "default" : "outline"}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedAthleteId(row.athleteId);
              }}
            >
              {isSelected ? copy("editingBtn") : copy("editBtn")}
            </Button>
          );
        }}
        renderMobileCard={(row) => {
          const isSelected = row.athleteId === selectedAthleteId;
          const athleteName =
            preferredName(row.displayNameEn, row.displayNameAr, language) ||
            copy("nameUnavailable");
          return (
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedAthleteId(row.athleteId)}
              className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                isSelected ? "border-nx-accent bg-nx-accent-wash" : "border-nx-line bg-nx-surface"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-xs text-nx-ink">
                  <bdi>{athleteName}</bdi>
                </span>
                <AttendanceBadge status={row.attendance?.status ?? "Unmarked"} copy={copy} />
              </div>
              {row.attendance?.reason && (
                <p className="text-xs text-nx-ink-2 mt-1 truncate" dir="auto">
                  {row.attendance.reason}
                </p>
              )}
            </Button>
          );
        }}
      />
    </div>
  );
}
