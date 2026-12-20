"use client";
import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type {
  StaffCompensationSummary,
  RegisterCompensationRequestDto,
} from "../../domain/entities/CompensationRecord";
import type {
  CompensationComponentsSummary,
  CreateCompensationComponentRequestDto,
  UpdateCompensationComponentRequestDto,
  ReviseCompensationComponentRequestDto,
} from "../../domain/entities/CompensationComponent";

export function useEmployeeCompensation(id: string, isCurrent: () => boolean) {
  const { t } = useI18n();
  const compensationRepo = hrmsContainer.compensationRepository;
  const compensationComponentRepo = hrmsContainer.compensationComponentRepository;
  const [compensationSummary, setCompensationSummary] = useState<StaffCompensationSummary | null>(
    null,
  );
  const [isLoadingCompensation, setIsLoadingCompensation] = useState(false);
  const [compensationError, setCompensationError] = useState<string | null>(null);

  const [compensationComponentsSummary, setCompensationComponentsSummary] =
    useState<CompensationComponentsSummary | null>(null);
  const [isLoadingComponents, setIsLoadingComponents] = useState(false);
  const [componentsError, setComponentsError] = useState<string | null>(null);

  const loadCompensation = useCallback(async () => {
    if (!isCurrent()) return;
    if (!id) return;
    setIsLoadingCompensation(true);
    setCompensationError(null);
    try {
      const summary = await compensationRepo.getStaffCompensation(id);
      setCompensationSummary(summary);
    } catch (err: unknown) {
      setCompensationError(err instanceof Error ? err.message : t("staffMember.profileErrors.pay"));
    } finally {
      setIsLoadingCompensation(false);
    }
  }, [id, compensationRepo, isCurrent, t]);

  const registerCompensationRate = async (data: RegisterCompensationRequestDto) => {
    await compensationRepo.registerRate(data);
    await loadCompensation();
  };

  const loadCompensationComponents = useCallback(async () => {
    if (!isCurrent()) return;
    if (!id) return;
    setIsLoadingComponents(true);
    setComponentsError(null);
    try {
      const summary = await compensationComponentRepo.getStaffComponentsSummary(id);
      setCompensationComponentsSummary(summary);
    } catch (err: unknown) {
      setComponentsError(
        err instanceof Error ? err.message : t("staffMember.profileErrors.components"),
      );
    } finally {
      setIsLoadingComponents(false);
    }
  }, [id, compensationComponentRepo, isCurrent, t]);

  const createCompensationComponent = async (data: CreateCompensationComponentRequestDto) => {
    await compensationComponentRepo.create(data);
    await loadCompensationComponents();
  };

  const updateCompensationComponent = async (
    componentId: string,
    data: UpdateCompensationComponentRequestDto,
  ) => {
    await compensationComponentRepo.update(componentId, data);
    await loadCompensationComponents();
  };

  const reviseCompensationComponent = async (
    componentId: string,
    data: ReviseCompensationComponentRequestDto,
  ) => {
    await compensationComponentRepo.revise(componentId, data);
    await loadCompensationComponents();
  };

  const cancelCompensationComponent = async (componentId: string, reason: string) => {
    await compensationComponentRepo.cancel(componentId, { cancellationReason: reason });
    await loadCompensationComponents();
  };

  return {
    compensationSummary,
    isLoadingCompensation,
    compensationError,
    loadCompensation,
    registerCompensationRate,

    // Compensation Components (Phase 05 Sprint 02)
    compensationComponentsSummary,
    isLoadingComponents,
    componentsError,
    loadCompensationComponents,
    createCompensationComponent,
    updateCompensationComponent,
    reviseCompensationComponent,
    cancelCompensationComponent,
  };
}
