import Image from "@core/routing/image";
import { Layers, Users, User, Activity, Check, Award, ArrowRight } from "lucide-react";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { preferredName } from "@modules/academy/shared";
import type { AcademyProgram } from "../../domain/entities/AcademyProgram";
import { useProgramLabels, programStatusVariant, getProgramImage } from "./programLabels";
import type { SportTaxonomyItem } from "../../domain/entities/AcademyProgram";
export function ProgramCard({
  program,
  sport,
  canPublish,
  publishing,
  onPublish,
  onOpen,
}: {
  program: AcademyProgram;
  sport?: SportTaxonomyItem;
  canPublish: boolean;
  publishing: boolean;
  onPublish: (program: AcademyProgram) => void;
  onOpen: (id: string) => void;
}) {
  const { t, lang, levelLabel, genderLabel, statusLabel } = useProgramLabels();
  const sportName = sport
    ? preferredName(sport.nameEn, sport.nameAr, lang)
    : t("academyPrograms.multiSportFallback");
  const bgImage = getProgramImage(sport?.code, sport?.nameEn, program.nameEn || program.code);

  return (
    <div className="group relative flex min-h-[200px] flex-col overflow-hidden rounded-2xl border border-nx-line bg-nx-surface transition-colors hover:border-primary/40 sm:flex-row">
      <div className="relative h-[160px] w-full shrink-0 overflow-hidden bg-nx-raised sm:h-auto sm:w-[190px]">
        {bgImage ? (
          <Image
            src={bgImage}
            alt={preferredName(program.nameEn, program.nameAr, lang)}
            fill
            className="object-cover object-center"
            unoptimized
          />
        ) : (
          <div className="relative flex size-full min-h-[160px] flex-col items-center justify-center overflow-hidden bg-nx-raised p-4">
            <Image
              src="/images/academy/scripe_neon_watermark.png"
              alt="SCRIPE"
              fill
              className="object-contain p-4 opacity-25"
              unoptimized
            />
            <div className="relative z-10 flex flex-col items-center space-y-1 text-center">
              <Activity className="size-7 text-nx-accent" aria-hidden="true" />
              <span className="text-xs font-medium text-nx-ink">{sportName}</span>
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-nx-surface via-transparent to-transparent sm:bg-gradient-to-r" />

        <div className="absolute start-3 top-3 z-10">
          <Badge
            variant="outline"
            className="border-primary/30 bg-nx-surface font-mono text-[10px] font-semibold text-nx-accent"
          >
            {program.code}
          </Badge>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-between space-y-3 p-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <Badge variant="outline" className="text-xs">
              {sportName}
            </Badge>
            <Badge variant={programStatusVariant(program.status)}>
              {statusLabel(program.status)}
            </Badge>
          </div>

          <h3 className="truncate text-base font-semibold leading-snug text-nx-ink transition-colors group-hover:text-nx-accent">
            {preferredName(program.nameEn, program.nameAr, lang)}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-nx-ink-2">
            {preferredName(program.descriptionEn, program.descriptionAr, lang) ||
              t("academyPrograms.defaultTrackDescription")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-nx-line pt-2 text-[11px] text-nx-ink-2">
          <span className="flex items-center gap-1">
            <User className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>
              {t("academyPrograms.agePrefix")}{" "}
              <strong className="font-semibold text-nx-ink tabular-nums">
                {program.minAge}–{program.maxAge}
              </strong>
            </span>
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <Award className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span className="font-semibold text-nx-ink">{levelLabel(program.level)}</span>
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <Users className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span className="font-semibold text-nx-ink">{genderLabel(program.genderCriteria)}</span>
          </span>
          <span aria-hidden="true">•</span>
          <span className="flex items-center gap-1">
            <Layers className="size-3.5 text-nx-ink-3" aria-hidden="true" />
            <span>
              {t("academyPrograms.groupsPrefix")}{" "}
              <strong className="font-semibold text-nx-accent tabular-nums">
                {program.groupsCount ?? 0}
              </strong>
            </span>
          </span>
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="font-mono text-[10px] text-nx-ink-2">
            v{program.version || 1} • {statusLabel(program.status)}
          </span>

          <div className="flex items-center gap-2">
            {program.status === "Draft" && canPublish && (
              <Button
                type="button"
                size="sm"
                onClick={() => onPublish(program)}
                disabled={publishing}
                className="h-7 gap-1 px-3 text-[11px]"
              >
                <Check className="size-3" aria-hidden="true" />
                <span>{t("academyPrograms.publish")}</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpen(program.id)}
              className="h-7 gap-1 px-3 text-xs"
              aria-label={`${t("academyPrograms.manage")} ${preferredName(
                program.nameEn,
                program.nameAr,
                lang,
              )}`}
            >
              <span>{t("academyPrograms.manage")}</span>
              <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
