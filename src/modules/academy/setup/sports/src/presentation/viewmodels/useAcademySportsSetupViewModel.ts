"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useAcademyServiceLocator } from "@modules/academy/di";
import { ACADEMY_PERMISSIONS, useAcademyScope } from "@modules/academy/shared";
import type {
  AcademySetupSport,
  SportDiscipline,
} from "../../domain/entities/AcademySetupSport";
import type { IAcademySportsRepository } from "../../domain/interfaces/IAcademySportsRepository";

export type SportsSetupTab = "overview" | "disciplines" | "programs";

export function useAcademySportsSetupViewModel(
  repositoryOverride?: IAcademySportsRepository
) {
  const { t, language } = useI18n();
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.setupSportsRepository;
  const scope = useAcademyScope();
  const queryClient = useQueryClient();
  const toast = useEnhancedToast();
  const disableConfirm = useConfirmedAction();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_VIEW);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_PROGRAMS_UPDATE);
  const canViewDisciplines = usePermission(SYSTEM_PERMISSIONS.SPORTS_CORE_SPORTS_VIEW);

  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<SportsSetupTab>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddSportOpen, setIsAddSportOpen] = useState(false);

  const sportsQueryKey = ["academy-setup-sports", ...scope] as const;

  const sportsQuery = useQuery<AcademySetupSport[], Error>({
    queryKey: sportsQueryKey,
    enabled: canView,
    retry: false,
    queryFn: ({ signal }) => repository.getSetupSports(signal),
  });

  const sports = sportsQuery.data ?? [];

  const resolvedSelectedId =
    selectedSportId && sports.some((s) => s.id === selectedSportId)
      ? selectedSportId
      : (sports.find((s) => s.code.toUpperCase() === "FOOTBALL")?.id ??
        sports[0]?.id ??
        null);

  const selectedSport =
    sports.find((s) => s.id === resolvedSelectedId) ?? null;

  const disciplinesQuery = useQuery<SportDiscipline[], Error>({
    queryKey: ["academy-setup-sport-disciplines", ...scope, resolvedSelectedId] as const,
    enabled: canView && canViewDisciplines && Boolean(resolvedSelectedId),
    retry: false,
    queryFn: ({ signal }) =>
      repository.getDisciplines(resolvedSelectedId as string, signal),
  });

  const toggleMutation = useMutation<
    void,
    Error,
    { sport: AcademySetupSport; nextEnabled: boolean }
  >({
    mutationFn: async ({ sport, nextEnabled }) => {
      const sportId = sport.id || sport.sportId;
      if (nextEnabled) {
        await repository.enableSport(sportId);
      } else {
        await repository.disableSport(sportId);
      }
    },
    onSuccess: async (_, { sport, nextEnabled }) => {
      const displayName =
        language === "ar"
          ? sport.nameAr || sport.nameEn
          : sport.nameEn || sport.nameAr;
      toast.success(
        t(
          nextEnabled
            ? "academy.sportsSetup.toast.enabled"
            : "academy.sportsSetup.toast.disabled",
          { name: displayName }
        )
      );
      await queryClient.invalidateQueries({ queryKey: sportsQueryKey });
    },
    onError: (err) => {
      toast.error(
        err.message || t("academy.sportsSetup.toast.actionFailed")
      );
    },
  });

  const requestToggleSport = (sport: AcademySetupSport) => {
    if (!canUpdate) return;

    if (sport.isEnabled) {
      const displayName =
        language === "ar"
          ? sport.nameAr || sport.nameEn
          : sport.nameEn || sport.nameAr;
      disableConfirm.requestConfirmation(
        () => toggleMutation.mutateAsync({ sport, nextEnabled: false }),
        {
          title: t("academy.sportsSetup.confirm.disableTitle"),
          description: t("academy.sportsSetup.confirm.disableDescription", {
            name: displayName,
          }),
          variant: "destructive",
          confirmButtonText: t("academy.sportsSetup.confirm.confirmDisable"),
        }
      );
      return;
    }

    void toggleMutation.mutateAsync({ sport, nextEnabled: true });
  };

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredSports = normalizedSearch
    ? sports.filter(
        (s) =>
          s.code.toLowerCase().includes(normalizedSearch) ||
          s.nameEn.toLowerCase().includes(normalizedSearch) ||
          s.nameAr.toLowerCase().includes(normalizedSearch) ||
          (s.descriptionEn && s.descriptionEn.toLowerCase().includes(normalizedSearch)) ||
          (s.descriptionAr && s.descriptionAr.toLowerCase().includes(normalizedSearch))
      )
    : sports;

  const enabledCount = sports.filter((s) => s.isEnabled).length;
  const activeProgramsTotal = sports.reduce(
    (acc, s) => acc + (s.activeProgramsCount || 0),
    0
  );

  const actionInProgressId = toggleMutation.isPending
    ? (toggleMutation.variables?.sport.id ?? null)
    : null;

  return {
    canView,
    canUpdate,
    canViewDisciplines,
    sports,
    filteredSports,
    selectedSport,
    disciplines: disciplinesQuery.data ?? [],
    loadingDisciplines: disciplinesQuery.isLoading,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    isAddSportOpen,
    setIsAddSportOpen,
    setSelectedSportId,
    loading: sportsQuery.isLoading,
    refreshing: sportsQuery.isFetching,
    error: sportsQuery.error?.message ?? null,
    enabledCount,
    activeProgramsTotal,
    actionInProgressId,
    refresh: () => void sportsQuery.refetch(),
    requestToggleSport,
    disableConfirm,
  };
}
