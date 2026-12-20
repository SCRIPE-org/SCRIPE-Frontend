import Link from "@core/routing/link";
import { useRouter } from "@core/routing/navigation";
import { Plus, ExternalLink, ArrowRight, CalendarDays } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { preferredName } from "@modules/academy/shared";
import type { AcademyProgram } from "../../domain/entities/AcademyProgram";
import type { ProgramOfferingSummary } from "@modules/academy/shared";
export function ProgramOfferings({
  selectedProgram,
  offerings,
  loading,
  canCreate,
}: {
  selectedProgram: AcademyProgram;
  offerings: ProgramOfferingSummary[];
  loading: boolean;
  canCreate: boolean;
}) {
  const router = useRouter();
  const { t, language } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const selectedProgramOfferings = offerings.filter((o) => o.programId === selectedProgram.id);
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <h4 className="text-xs font-semibold text-nx-ink-2">
          {t("academyPrograms.drawer.offeringsTitle")} ({selectedProgramOfferings.length})
        </h4>
        <Link
          href={`/academy/offerings?programId=${encodeURIComponent(selectedProgram.id)}`}
          className="flex items-center gap-1 text-[11px] font-semibold text-nx-accent hover:underline"
        >
          <span>{t("academyPrograms.drawer.viewAllOfferings")}</span>
          <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <LoadingRegion
          loading={true}
          label={t("academyPrograms.drawer.loadingOfferings")}
          className="rounded-xl border border-nx-line bg-nx-raised p-4"
        >
          <div className="space-y-2">
            <TableSkeleton rows={3} columns={2} />
            <p className="text-center text-xs text-nx-ink-2">
              {t("academyPrograms.drawer.loadingOfferings")}
            </p>
          </div>
        </LoadingRegion>
      ) : selectedProgramOfferings.length === 0 ? (
        <div className="space-y-2 rounded-xl border border-dashed border-nx-line bg-nx-surface p-6 text-center">
          <CalendarDays className="mx-auto size-8 text-nx-ink-3" aria-hidden="true" />
          <h5 className="text-xs font-semibold text-nx-ink">
            {t("academyPrograms.drawer.noOfferingsTitle")}
          </h5>
          <p className="mx-auto max-w-sm text-[11px] text-nx-ink-2">
            {t("academyPrograms.drawer.noOfferingsDesc")}
          </p>
          {canCreate && (
            <div className="pt-2">
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  router.push(
                    `/academy/offerings?programId=${encodeURIComponent(
                      selectedProgram.id,
                    )}&create=true`,
                  )
                }
                className="h-7 gap-1 px-3 text-[11px]"
              >
                <Plus className="size-3" aria-hidden="true" />
                {t("academyPrograms.drawer.createOfferingForProgram")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {selectedProgramOfferings.map((offering) => (
            <div
              key={offering.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-nx-line bg-nx-surface p-3.5 transition-colors hover:border-primary/40"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <h5 className="truncate text-xs font-bold text-nx-ink">
                    {preferredName(offering.nameEn, offering.nameAr, lang)}
                  </h5>
                  <Badge variant="outline">{offering.status}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-nx-ink-2">
                  {offering.startDate && offering.endDate && (
                    <>
                      <span className="font-mono">
                        {offering.startDate} → {offering.endDate}
                      </span>
                      <span aria-hidden="true">•</span>
                    </>
                  )}
                  <span>
                    {t("academyPrograms.drawer.enrolledCapacity")}{" "}
                    <strong className="text-nx-ink">
                      {offering.enrolledCount} / {offering.maxCapacity}
                    </strong>
                  </span>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  router.push(
                    `/academy/offerings?programId=${encodeURIComponent(selectedProgram.id)}`,
                  )
                }
                className="h-7 shrink-0 gap-1 px-2.5 text-[10px]"
              >
                <ExternalLink className="size-3" aria-hidden="true" />
                {t("academyPrograms.drawer.openOffering")}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
