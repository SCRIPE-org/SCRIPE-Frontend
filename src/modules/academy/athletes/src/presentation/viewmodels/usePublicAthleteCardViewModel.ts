"use client";

import { useState, useEffect, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useAcademyServiceLocator } from "@modules/academy/di";
import type { IAcademyAthletesRepository } from "../../domain/interfaces/IAcademyAthletesRepository";
import type { AthleteCard } from "../../domain/entities/AcademyAthlete";

/**
 * ViewModel for the public non-PII Digital Athlete Card verification page (`/academy/card/[token]`).
 * Routes strictly through 5-layer MVVM (`Repository -> Service -> IApiService.getPublic`).
 */
export function usePublicAthleteCardViewModel(
  token: string | undefined,
  repositoryOverride?: IAcademyAthletesRepository,
) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.athletesRepository;
  const { t, language, direction } = useI18n();

  const [cardData, setCardData] = useState<AthleteCard | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCard = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) {
        setCardData(null);
        setLoading(false);
        setError(t("academyAthletes.cardVerificationFailed"));
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const data = await repository.getAthleteCard(token, signal);
        setCardData(data);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setCardData(null);
        const status =
          (err as { status?: number; response?: { status?: number } })?.response?.status ??
          (err as { status?: number })?.status;
        if (status === 404) {
          setError(t("academyAthletes.cardInvalidOrExpired"));
        } else {
          setError(
            err instanceof Error ? err.message : t("academyAthletes.cardVerificationFailed"),
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [token, repository, t],
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetchCard(controller.signal);
    return () => controller.abort();
  }, [fetchCard]);

  return {
    cardData,
    loading,
    error,
    language,
    direction,
    retry: () => void fetchCard(),
  };
}
