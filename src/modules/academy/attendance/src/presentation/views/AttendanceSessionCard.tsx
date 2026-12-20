import Link from "@core/routing/link";
import { ArrowUpRight, CheckSquare, Clock, MapPin, Users } from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { formatSessionTime, type TrainingSession } from "@modules/academy/shared";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import { sessionStatusVariants } from "./sessionStatusVariants";
export function AttendanceSessionCard({
  session,
  onAudit,
}: {
  session: TrainingSession;
  onAudit: () => void;
}) {
  const { copy, language } = useAttendanceCopy();
  const locName =
    session.locationName(language) ||
    session.data.partnerReservationReference ||
    copy(session.data.locationMode) ||
    copy("locationFallback");
  const grpName = session.groupName(language) || copy("trainingCohortFallback");
  const offName = session.offeringName(language) || copy("academyProgramFallback");
  const startFmt = formatSessionTime(session.data.startUtc, session.data.timeZoneId, language);
  const endFmt = formatSessionTime(session.data.endUtc, session.data.timeZoneId, language);

  return (
    <div className="p-5 rounded-2xl border border-nx-line bg-nx-raised hover:border-nx-line-hi transition-colors space-y-3.5 flex flex-col justify-between">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-10 w-10 rounded-xl border border-nx-accent bg-nx-accent-wash text-nx-accent flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-nx-ink truncate">
                <bdi>{grpName}</bdi>
              </h3>
              <p className="text-xs text-nx-ink-2 truncate">
                <bdi>{offName}</bdi>
              </p>
            </div>
          </div>

          <Badge variant={sessionStatusVariants[session.status]}>{copy(session.status)}</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-nx-line">
          <div className="flex items-center gap-1.5 text-nx-ink-2 min-w-0">
            <Clock className="h-3.5 w-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
            <span className="font-mono text-nx-ink truncate">
              {startFmt} – {endFmt}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-nx-ink-2 min-w-0">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <span className="truncate">
              <bdi>{locName}</bdi>
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-nx-line">
        <span className="text-xs text-nx-ink-3">{session.data.timeZoneId}</span>

        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={onAudit} className="gap-1">
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy("auditBtn")}</span>
          </Button>
          <Button asChild size="sm">
            <Link
              href={"/academy/attendance/" + encodeURIComponent(session.id)}
              className="gap-1.5"
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy("openRegister")}</span>
              <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
