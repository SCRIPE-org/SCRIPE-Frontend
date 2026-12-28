"use client";
import { useState, useCallback } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { hrmsContainer } from "../../../../di";
import type { LeaveBalance } from "../../../../leaves/src/domain/entities/LeaveBalance";
import type { LeaveRequest } from "../../../../leaves/src/domain/entities/LeaveRequest";
import type { LeaveType } from "../../../../leaves/src/domain/entities/LeaveType";
import type { CreateLeaveRequestPayload } from "../../../../leaves/src/domain/interfaces/ILeaveService";

export function useEmployeeLeaves(id: string, isCurrent: () => boolean) {
  const { t } = useI18n();
  const leaveRepo = hrmsContainer.leaveRepository;
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalance | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [isLoadingLeaves, setIsLoadingLeaves] = useState<boolean>(false);
  const [isSubmitLeaveOpen, setIsSubmitLeaveOpen] = useState<boolean>(false);
  const [isSubmittingLeave, setIsSubmittingLeave] = useState<boolean>(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const loadLeaves = useCallback(async () => {
    if (!isCurrent()) return;
    if (!id) return;
    setIsLoadingLeaves(true);
    setLeaveError(null);
    try {
      const year = new Date().getFullYear();
      const [bal, reqs, types] = await Promise.all([
        leaveRepo.getStaffLeaveBalance(id, year).catch(() => null),
        leaveRepo
          .getLeaveRequests({ staffMemberId: id, pageSize: 50 })
          .catch(() => ({ items: [] })),
        leaveRepo.getLeaveTypes().catch(() => []),
      ]);
      setLeaveBalance(bal);
      setLeaveRequests(reqs?.items ?? []);
      setLeaveTypes(types ?? []);
    } catch (err: unknown) {
      setLeaveError(err instanceof Error ? err.message : t("staffMember.profileErrors.leaves"));
    } finally {
      setIsLoadingLeaves(false);
    }
  }, [id, leaveRepo, isCurrent, t]);

  const handleSubmitLeave = async (payload: CreateLeaveRequestPayload) => {
    setIsSubmittingLeave(true);
    setLeaveError(null);
    try {
      await leaveRepo.submitLeaveRequest(payload);
      setIsSubmitLeaveOpen(false);
      await loadLeaves();
    } catch (err: unknown) {
      setLeaveError(err instanceof Error ? err.message : t("staffMember.profileErrors.request"));
      throw err;
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const calculateWorkingDays = (params: {
    staffMemberId: string;
    startDate: string;
    endDate: string;
  }) => leaveRepo.calculateWorkingDays(params);

  return {
    leaveBalance,
    leaveRequests,
    leaveTypes,
    isLoadingLeaves,
    loadLeaves,
    isSubmitLeaveOpen,
    setIsSubmitLeaveOpen,
    isSubmittingLeave,
    leaveError,
    handleSubmitLeave,
    calculateWorkingDays,
  };
}
