"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { hrmsContainer } from "../../../../di";
import type {
  CandidateConversionResult,
  CandidateInterview,
  CancelInterviewInput,
  ConvertCandidateInput,
  EvaluateInterviewInput,
  OptionItem,
  RescheduleInterviewInput,
  SaveCandidateInput,
  ScheduleInterviewInput,
  UpdateCandidateStatusInput,
  UploadCandidateDocumentInput,
} from "../../domain/entities/Candidate";

export type CandidateProfileTab = "overview" | "interviews" | "documents" | "history";

export function useCandidateProfileViewModel(candidateId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const tenantScope = tenantId ?? "platform";
  const recruitmentRepo = hrmsContainer.recruitmentRepository;
  const staffRepo = hrmsContainer.staffMemberRepository;

  const [activeTab, setActiveTab] = useState<CandidateProfileTab>("overview");
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDecisionOpen, setIsDecisionOpen] = useState(false);
  const [decisionInitialStatus, setDecisionInitialStatus] = useState<string>("Accepted");
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [reschedulingInterview, setReschedulingInterview] =
    useState<CandidateInterview | null>(null);
  const [evaluatingInterview, setEvaluatingInterview] =
    useState<CandidateInterview | null>(null);
  const [cancellingInterview, setCancellingInterview] =
    useState<CandidateInterview | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [conversionSuccess, setConversionSuccess] =
    useState<CandidateConversionResult | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const prevTenantRef = useRef<string | null>(tenantId);
  useEffect(() => {
    if (prevTenantRef.current === tenantId) return;
    prevTenantRef.current = tenantId;
    setReschedulingInterview(null);
    setEvaluatingInterview(null);
    setCancellingInterview(null);
    setConversionSuccess(null);
    setActionError(null);
  }, [tenantId]);

  const candidateQuery = useQuery({
    queryKey: ["candidate", tenantScope, candidateId],
    queryFn: () => recruitmentRepo.getById(candidateId),
    enabled: Boolean(candidateId),
  });

  const branchOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "branches"],
    queryFn: () => staffRepo.getBranchOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const jobDefinitionOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-definitions"],
    queryFn: () => staffRepo.getJobDefinitionOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const jobGradeOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "job-grades"],
    queryFn: () => staffRepo.getJobGradeOptions(),
    staleTime: 5 * 60 * 1000,
  });

  const managerOptionsQuery = useQuery<OptionItem[]>({
    queryKey: ["hrms", tenantScope, "options", "managers"],
    queryFn: () => staffRepo.getManagerOptions(),
    staleTime: 2 * 60 * 1000,
  });

  const invalidateCandidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["candidate", tenantScope, candidateId] }),
      queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] }),
    ]);
  };

  const updateCandidateMutation = useMutation({
    mutationFn: (input: SaveCandidateInput) => recruitmentRepo.update(candidateId, input),
    onSuccess: invalidateCandidate,
  });

  const deleteCandidateMutation = useMutation({
    mutationFn: () => recruitmentRepo.delete(candidateId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] });
      router.push("/hrms/recruitment");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (input: UpdateCandidateStatusInput) =>
      recruitmentRepo.updateStatus(candidateId, input),
    onSuccess: invalidateCandidate,
  });

  const scheduleInterviewMutation = useMutation({
    mutationFn: (input: ScheduleInterviewInput) =>
      recruitmentRepo.scheduleInterview(candidateId, input),
    onSuccess: invalidateCandidate,
  });

  const rescheduleInterviewMutation = useMutation({
    mutationFn: ({
      interviewId,
      input,
    }: {
      interviewId: string;
      input: RescheduleInterviewInput;
    }) => recruitmentRepo.rescheduleInterview(candidateId, interviewId, input),
    onSuccess: invalidateCandidate,
  });

  const cancelInterviewMutation = useMutation({
    mutationFn: ({
      interviewId,
      input,
    }: {
      interviewId: string;
      input: CancelInterviewInput;
    }) => recruitmentRepo.cancelInterview(candidateId, interviewId, input),
    onSuccess: async () => {
      setCancellingInterview(null);
      setCancelReason("");
      await invalidateCandidate();
    },
  });

  const evaluateInterviewMutation = useMutation({
    mutationFn: ({
      interviewId,
      input,
    }: {
      interviewId: string;
      input: EvaluateInterviewInput;
    }) => recruitmentRepo.evaluateInterview(candidateId, interviewId, input),
    onSuccess: invalidateCandidate,
  });

  const uploadDocMutation = useMutation({
    mutationFn: (input: UploadCandidateDocumentInput) =>
      recruitmentRepo.uploadDocument(candidateId, input),
    onSuccess: invalidateCandidate,
  });

  const deleteDocMutation = useMutation({
    mutationFn: (documentId: string) =>
      recruitmentRepo.deleteDocument(candidateId, documentId),
    onSuccess: async () => {
      setDeletingDocId(null);
      await invalidateCandidate();
    },
  });

  const convertMutation = useMutation({
    mutationFn: (input: ConvertCandidateInput) =>
      recruitmentRepo.convertToEmployee(candidateId, input),
    onSuccess: async (result) => {
      setConversionSuccess(result);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["candidate", tenantScope, candidateId] }),
        queryClient.invalidateQueries({ queryKey: ["candidates", tenantScope] }),
        queryClient.invalidateQueries({ queryKey: ["employees", tenantScope] }),
        queryClient.invalidateQueries({ queryKey: ["hrms-overview", tenantScope] }),
      ]);
    },
  });

  const handleDownloadDocument = async (documentId: string) => {
    setActionError(null);
    try {
      const doc = candidateQuery.data?.documents.find((d) => d.id === documentId);
      const blob = await recruitmentRepo.downloadDocumentBlob(candidateId, documentId);
      if (typeof window !== "undefined") {
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = doc?.fileName || "candidate-document";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(blobUrl);
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : "Failed to download document."
      );
    }
  };

  return {
    candidate: candidateQuery.data ?? null,
    isLoading: candidateQuery.isLoading,
    error: candidateQuery.error instanceof Error ? candidateQuery.error.message : null,
    actionError,
    setActionError,

    activeTab,
    setActiveTab,

    branchOptions: branchOptionsQuery.data ?? [],
    jobDefinitionOptions: jobDefinitionOptionsQuery.data ?? [],
    jobGradeOptions: jobGradeOptionsQuery.data ?? [],
    managerOptions: managerOptionsQuery.data ?? [],
    loadBranchDepartments: (branchId: string) =>
      staffRepo.getDepartmentOptions(branchId, true),

    backToDirectory: () => router.push("/hrms/recruitment"),
    navigateToEmployee: (staffMemberId: string) =>
      router.push(`/hrms/employees/${staffMemberId}`),

    // Edit Candidate
    isEditOpen,
    setIsEditOpen,
    saveCandidate: (input: SaveCandidateInput) =>
      updateCandidateMutation.mutateAsync(input),
    isSavingCandidate: updateCandidateMutation.isPending,

    // Delete Candidate
    isDeleteConfirmOpen,
    setIsDeleteConfirmOpen,
    deleteCandidate: () => deleteCandidateMutation.mutateAsync(),
    isDeletingCandidate: deleteCandidateMutation.isPending,

    // Status / Decision
    isDecisionOpen,
    setIsDecisionOpen,
    decisionInitialStatus,
    openDecisionDialog: (initialStatus: string) => {
      setDecisionInitialStatus(initialStatus);
      setIsDecisionOpen(true);
    },
    updateStatus: (input: UpdateCandidateStatusInput) =>
      statusMutation.mutateAsync(input),
    isUpdatingStatus: statusMutation.isPending,

    // Interviews
    isScheduleOpen,
    reschedulingInterview,
    openScheduleInterview: () => {
      setReschedulingInterview(null);
      setIsScheduleOpen(true);
    },
    openRescheduleInterview: (interview: CandidateInterview) => {
      setReschedulingInterview(interview);
      setIsScheduleOpen(true);
    },
    closeScheduleInterview: () => {
      setIsScheduleOpen(false);
      setReschedulingInterview(null);
    },
    scheduleInterview: (input: ScheduleInterviewInput) =>
      scheduleInterviewMutation.mutateAsync(input),
    rescheduleInterview: (interviewId: string, input: RescheduleInterviewInput) =>
      rescheduleInterviewMutation.mutateAsync({ interviewId, input }),
    isSavingInterview:
      scheduleInterviewMutation.isPending || rescheduleInterviewMutation.isPending,

    evaluatingInterview,
    setEvaluatingInterview,
    evaluateInterview: (interviewId: string, input: EvaluateInterviewInput) =>
      evaluateInterviewMutation.mutateAsync({ interviewId, input }),
    isEvaluatingInterview: evaluateInterviewMutation.isPending,

    cancellingInterview,
    setCancellingInterview,
    cancelReason,
    setCancelReason,
    confirmCancelInterview: async () => {
      if (!cancellingInterview) return;
      await cancelInterviewMutation.mutateAsync({
        interviewId: cancellingInterview.id,
        input: { reason: cancelReason.trim() || null },
      });
    },
    isCancellingInterview: cancelInterviewMutation.isPending,

    // Documents
    uploadDocument: (input: UploadCandidateDocumentInput) =>
      uploadDocMutation.mutateAsync(input),
    isUploadingDocument: uploadDocMutation.isPending,
    deletingDocId,
    setDeletingDocId,
    confirmDeleteDocument: async () => {
      if (!deletingDocId) return;
      await deleteDocMutation.mutateAsync(deletingDocId);
    },
    isDeletingDocument: deleteDocMutation.isPending,
    handleDownloadDocument,

    // Conversion
    isConvertOpen,
    openConvertDialog: () => {
      setConversionSuccess(null);
      setIsConvertOpen(true);
    },
    closeConvertDialog: () => {
      setIsConvertOpen(false);
      setConversionSuccess(null);
    },
    conversionSuccess,
    convertToEmployee: (input: ConvertCandidateInput) =>
      convertMutation.mutateAsync(input),
    isConverting: convertMutation.isPending,
  };
}
