"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import { ACADEMY_PERMISSIONS, useAcademyScope } from "@modules/academy/shared";
import type { IAcademyAthletesRepository } from "../../domain/interfaces/IAcademyAthletesRepository";
import type {
  AcademyAthlete,
  AthleteCard,
  AthleteQr,
  GuardianSummary,
  RegisterChildAthletePayload,
  RegisterAdultAthletePayload,
  LinkSiblingAthletePayload,
  AddSportParticipationPayload,
  AthleteSportTaxonomyItem,
} from "../../domain/entities/AcademyAthlete";

/**
 * ViewModel managing Academy athletes directory, safeguarding intake, QR pass rotation,
 * PBAC gating, tenant scoping, and Sileo notifications.
 */
export function useAcademyAthletesViewModel(repositoryOverride?: IAcademyAthletesRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.athletesRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();

  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_VIEW);
  const canCreate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_CREATE);
  const canUpdate = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ATHLETES_UPDATE);
  const canViewSafeguarding = usePermission(ACADEMY_PERMISSIONS.ACADEMY_SAFEGUARDING_VIEW);

  const [athletes, setAthletes] = useState<AcademyAthlete[]>([]);
  const [sports, setSports] = useState<AthleteSportTaxonomyItem[]>([]);
  const [guardians, setGuardians] = useState<GuardianSummary[]>([]);
  const [selectedAthlete, setSelectedAthlete] = useState<AcademyAthlete | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSportId, setSelectedSportId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string | undefined>(undefined);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | undefined>(undefined);

  const handleSortChange = useCallback((column: string, direction: "asc" | "desc") => {
    setSortBy(column);
    setSortDirection(direction);
  }, []);

  const fetchSports = useCallback(async () => {
    if (!canView || !tenantId) {
      setSports([]);
      return;
    }
    try {
      const items = await repository.getSports();
      setSports(items);
    } catch (err) {
      setSports([]);
      const msg = err instanceof Error ? err.message : t("academyAthletes.sportsLoadError");
      setError(msg);
      toastRef.current.error(t("academyAthletes.sportsLoadError"), { description: msg });
    }
  }, [canView, tenantId, repository, t]);

  const fetchAthletes = useCallback(
    async (
      branchId?: string,
      sportId?: string,
      search?: string,
      targetSortBy = sortBy,
      targetSortDirection = sortDirection,
    ) => {
      if (!canView || !tenantId) {
        setAthletes([]);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = targetSortBy
          ? await repository.getAthletes(
              branchId,
              sportId || undefined,
              search || undefined,
              targetSortBy,
              targetSortDirection,
            )
          : await repository.getAthletes(branchId, sportId || undefined, search || undefined);
        setAthletes(data);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.loadError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, t, sortBy, sortDirection],
  );

  const searchGuardians = useCallback(
    async (query?: string, branchId?: string) => {
      if (!canView || !tenantId) return;
      try {
        const data = await repository.searchGuardians(query, branchId);
        setGuardians(data);
      } catch (err) {
        setGuardians([]);
        const msg = err instanceof Error ? err.message : t("academyAthletes.guardiansLoadError");
        toastRef.current.error(t("academyAthletes.guardiansLoadError"), { description: msg });
      }
    },
    [canView, tenantId, repository, t],
  );

  const selectAthlete = useCallback(
    async (id: string) => {
      if (!canView || !tenantId) return;
      setLoading(true);
      try {
        const athlete = await repository.getAthleteById(id);
        setSelectedAthlete(athlete);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.loadDetailError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.loadDetailError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [canView, tenantId, repository, t],
  );

  const clearSelectedAthlete = useCallback(() => {
    setSelectedAthlete(null);
  }, []);

  const registerChild = useCallback(
    async (payload: RegisterChildAthletePayload) => {
      setLoading(true);
      setError(null);
      try {
        const newAthlete = await repository.registerChild(payload);
        setAthletes((prev) => [newAthlete, ...prev]);
        toastRef.current.success(t("academyAthletes.registerChildSuccess"));
        return newAthlete;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.registerChildError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.registerChildError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t],
  );

  const registerAdult = useCallback(
    async (payload: RegisterAdultAthletePayload) => {
      setLoading(true);
      setError(null);
      try {
        const newAthlete = await repository.registerAdult(payload);
        setAthletes((prev) => [newAthlete, ...prev]);
        toastRef.current.success(t("academyAthletes.registerAdultSuccess"));
        return newAthlete;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.registerAdultError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.registerAdultError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t],
  );

  const linkSibling = useCallback(
    async (payload: LinkSiblingAthletePayload) => {
      setLoading(true);
      setError(null);
      try {
        const newAthlete = await repository.linkSibling(payload);
        setAthletes((prev) => [newAthlete, ...prev]);
        toastRef.current.success(t("academyAthletes.linkSiblingSuccess"));
        return newAthlete;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.linkSiblingError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.linkSiblingError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, t],
  );

  const addSportParticipation = useCallback(
    async (athleteId: string, payload: AddSportParticipationPayload) => {
      setLoading(true);
      setError(null);
      try {
        const part = await repository.addSportParticipation(athleteId, payload);
        setAthletes((prev) =>
          prev.map((a) =>
            a.id === athleteId ? { ...a, participations: [...a.participations, part] } : a,
          ),
        );
        if (selectedAthlete && selectedAthlete.id === athleteId) {
          setSelectedAthlete((prev) =>
            prev ? { ...prev, participations: [...prev.participations, part] } : null,
          );
        }
        toastRef.current.success(t("academyAthletes.addParticipationSuccess"));
        return part;
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academyAthletes.addParticipationError");
        setError(msg);
        toastRef.current.error(t("academyAthletes.addParticipationError"), { description: msg });
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [repository, selectedAthlete, t],
  );

  const getAthleteQr = useCallback(
    async (athleteId: string): Promise<AthleteQr> => {
      return await repository.getAthleteQr(athleteId);
    },
    [repository],
  );

  const rotateAthleteQr = useCallback(
    async (athleteId: string): Promise<AthleteQr> => {
      const rotated = await repository.rotateAthleteQr(athleteId);
      toastRef.current.success(t("academyAthletes.rotateQrSuccess"));
      return rotated;
    },
    [repository, t],
  );

  const getAthleteCard = useCallback(
    async (cardToken: string): Promise<AthleteCard> => {
      return await repository.getAthleteCard(cardToken);
    },
    [repository],
  );

  useEffect(() => {
    setSelectedAthlete(null);
    setAthletes([]);
    setGuardians([]);
    setSports([]);
    setError(null);
  }, [tenantId]);

  useEffect(() => {
    void fetchSports();
  }, [fetchSports]);

  useEffect(() => {
    void fetchAthletes(undefined, selectedSportId, searchQuery, sortBy, sortDirection);
  }, [fetchAthletes, selectedSportId, searchQuery, sortBy, sortDirection]);

  return {
    canView,
    canCreate,
    canUpdate,
    canViewSafeguarding,
    tenantId,
    language,
    athletes,
    sports,
    guardians,
    selectedAthlete,
    loading,
    error,
    selectedSportId,
    searchQuery,
    sortBy,
    sortDirection,
    handleSortChange,
    setSelectedSportId,
    setSearchQuery,
    fetchAthletes,
    searchGuardians,
    selectAthlete,
    clearSelectedAthlete,
    registerChild,
    registerAdult,
    linkSibling,
    addSportParticipation,
    getAthleteQr,
    rotateAthleteQr,
    getAthleteCard,
    setError,
  };
}
