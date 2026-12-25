import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { PAGE_PERMISSIONS, SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { HRMS_PERMISSIONS } from "../../permission-constants";
import { hrmsContainer } from "../../di";
import {
  Candidate,
  CandidateDocument,
  CandidateInterview,
  computePipelineSummary,
} from "./domain/entities/Candidate";
import { RecruitmentMapper } from "./data/mappers/RecruitmentMapper";
import { RecruitmentService } from "./data/services/RecruitmentService";
import { RecruitmentRepository } from "./data/repositories/RecruitmentRepository";
import { useRecruitmentDirectoryViewModel } from "./presentation/viewmodels/useRecruitmentDirectoryViewModel";
import { isFutureHireDate } from "./presentation/components/ConvertCandidateDialog";
import { en as recruitmentEn } from "../locales/recruitment.en";
import { ar as recruitmentAr } from "../locales/recruitment.ar";

vi.mock("@core/routing/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() }),
}));

function leafKeys(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, nested]) =>
    leafKeys(nested, prefix ? `${prefix}.${key}` : key),
  );
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe("HRMS Recruitment & Interviews", () => {
  describe("Candidate Domain Entity & Workflow Guards", () => {
    it("computes initials, fallback code, localized department, and displayPosition", () => {
      const candidate = new Candidate({
        id: "cand-123456",
        candidateCode: null,
        fullName: "كريم مصطفى السيد",
        email: "karim@example.com",
        phone: "+201001234567",
        status: "Accepted",
        source: "ClubPortal",
        applicationDate: "2026-11-20T00:00:00Z",
        intendedBranchId: "branch-1",
        intendedBranchName: "Maadi Club",
        intendedDepartmentId: "dept-1",
        intendedDepartmentName: "Academy",
        intendedDepartmentNameEn: "Football Academy",
        intendedDepartmentNameAr: "أكاديمية كرة القدم",
        jobDefinitionId: "job-1",
        jobDefinitionTitle: "Academy Coach",
        appliedJobTitle: "Senior U17 Coach",
        jobGradeId: "grade-1",
        jobGradeLabel: "Grade 4",
        notes: "Strong tactical background",
        decisionReason: null,
        decisionNotes: null,
        interviewCount: 2,
        convertedStaffMemberId: null,
        convertedEmployeeCode: null,
        convertedAt: null,
        interviews: [],
        documents: [],
        activities: [],
        createdAt: "2026-11-20T09:00:00Z",
        updatedAt: null,
      });

      expect(candidate.candidateCode).toBe("CAN-CAND-1");
      expect(candidate.initials).toBe("كا");
      expect(candidate.displayPosition).toBe("Senior U17 Coach");
      expect(candidate.getLocalizedDepartmentName("en", "Unassigned")).toBe("Football Academy");
      expect(candidate.getLocalizedDepartmentName("ar", "غير معين")).toBe("أكاديمية كرة القدم");
      expect(candidate.canConvert).toBe(true);
      expect(candidate.canDelete).toBe(true);
      expect(candidate.canAdvanceToScreening).toBe(false);
    });

    it("enforces conversion and delete guards across lifecycle statuses", () => {
      const base = new Candidate({
        id: "cand-2",
        candidateCode: "CAN-0002",
        fullName: "Nour El-Din",
        email: null,
        phone: null,
        status: "New",
        source: "Direct",
        applicationDate: "2026-11-22T00:00:00Z",
        intendedBranchId: null,
        intendedBranchName: null,
        intendedDepartmentId: null,
        intendedDepartmentName: null,
        intendedDepartmentNameEn: null,
        intendedDepartmentNameAr: null,
        jobDefinitionId: null,
        jobDefinitionTitle: null,
        appliedJobTitle: null,
        jobGradeId: null,
        jobGradeLabel: null,
        notes: null,
        decisionReason: null,
        decisionNotes: null,
        interviewCount: 0,
        convertedStaffMemberId: null,
        convertedEmployeeCode: null,
        convertedAt: null,
        interviews: [],
        documents: [],
        activities: [],
        createdAt: "2026-11-22T09:00:00Z",
        updatedAt: null,
      });

      expect(base.canAdvanceToScreening).toBe(true);
      expect(base.canConvert).toBe(false);
      expect(base.canScheduleInterview).toBe(true);
      expect(base.canDelete).toBe(true);

      const rejected = base.copyWith({ status: "Rejected" });
      expect(rejected.canConvert).toBe(false);
      expect(rejected.canScheduleInterview).toBe(false);

      const accepted = base.copyWith({ status: "Accepted" });
      expect(accepted.canConvert).toBe(true);

      const converted = accepted.copyWith({
        convertedStaffMemberId: "staff-99",
        convertedEmployeeCode: "EMP-000099",
      });
      expect(converted.isConverted).toBe(true);
      expect(converted.canConvert).toBe(false);
      expect(converted.canDelete).toBe(false);
      expect(converted.canMakeDecision).toBe(false);
      expect(converted.canScheduleInterview).toBe(false);
    });

    it("computes interview duration, modification guard, document sizes, and pipeline summary", () => {
      const scheduled = new CandidateInterview({
        id: "int-1",
        candidateId: "cand-1",
        roundNumber: 1,
        interviewType: "Technical",
        scheduledStartAt: "2026-11-25T10:00:00Z",
        scheduledEndAt: "2026-11-25T10:45:00Z",
        durationMinutes: null,
        interviewerStaffMemberId: "staff-1",
        interviewerName: "Coach Hassan",
        locationOrLink: "Pitch 2",
        status: "Scheduled",
        notes: null,
        rescheduleReason: null,
        cancellationReason: null,
        score: null,
        recommendation: null,
        evaluationSummary: null,
        evaluationNotes: null,
        evaluatedAt: null,
        evaluatedBy: null,
        createdAt: null,
      });
      expect(scheduled.durationMinutes).toBe(45);
      expect(scheduled.canModify).toBe(true);

      const completed = new CandidateInterview({
        ...scheduled.data,
        status: "Completed",
        score: 88,
      });
      expect(completed.canModify).toBe(false);
      expect(completed.isEvaluated).toBe(true);

      const doc = new CandidateDocument({
        id: "doc-1",
        candidateId: "cand-1",
        documentType: "CV",
        title: "Coach CV",
        fileName: "cv.pdf",
        fileSize: 2 * 1024 * 1024,
        mimeType: "application/pdf",
        notes: null,
        uploadedAt: "2026-11-22T10:00:00Z",
      });
      expect(doc.formattedFileSize).toBe("2.00 MB");

      const cNew = new Candidate({
        id: "1",
        candidateCode: null,
        fullName: "A",
        email: null,
        phone: null,
        status: "New",
        source: null,
        applicationDate: null,
        intendedBranchId: null,
        intendedBranchName: null,
        intendedDepartmentId: null,
        intendedDepartmentName: null,
        intendedDepartmentNameEn: null,
        intendedDepartmentNameAr: null,
        jobDefinitionId: null,
        jobDefinitionTitle: null,
        appliedJobTitle: null,
        jobGradeId: null,
        jobGradeLabel: null,
        notes: null,
        decisionReason: null,
        decisionNotes: null,
        interviewCount: 0,
        convertedStaffMemberId: null,
        convertedEmployeeCode: null,
        convertedAt: null,
        interviews: [],
        documents: [],
        activities: [],
        createdAt: "",
        updatedAt: null,
      });

      const summary = computePipelineSummary(
        [
          cNew,
          cNew.copyWith({ id: "2", status: "InterviewScheduled" }),
          cNew.copyWith({ id: "3", status: "Accepted" }),
          cNew.copyWith({
            id: "4",
            status: "Accepted",
            convertedStaffMemberId: "emp-4",
          }),
        ],
        4,
      );
      expect(summary).toEqual({
        total: 4,
        active: 1,
        interviewing: 1,
        accepted: 1,
        converted: 1,
      });
    });

    it("detects future hire dates for PendingStart notice", () => {
      const future = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
      const past = "2020-01-15";
      expect(isFutureHireDate(future)).toBe(true);
      expect(isFutureHireDate(past)).toBe(false);
    });
  });

  describe("RecruitmentMapper, Service & Repository", () => {
    it("maps CandidateDto with interviews, documents, and activities", () => {
      const entity = RecruitmentMapper.toEntity({
        id: "cand-10",
        candidateCode: "CAN-0010",
        fullName: "Salma Tarek",
        email: "salma@example.com",
        phone: "+201112223334",
        status: "Interviewed",
        source: "LinkedIn",
        applicationDate: "2026-11-10T00:00:00Z",
        intendedBranchId: "b-1",
        intendedBranchName: "Zayed Branch",
        intendedDepartmentId: "d-1",
        intendedDepartmentNameEn: "Operations",
        intendedDepartmentNameAr: "العمليات",
        jobTitle: "Operations Coordinator",
        interviews: [
          {
            id: "i-1",
            roundNumber: 1,
            interviewType: "Technical",
            scheduledStartUtc: "2026-11-12T10:00:00Z",
            scheduledEndUtc: "2026-11-12T10:45:00Z",
            status: "Completed",
            score: 91,
            recommendation: "StrongHire",
          },
        ],
        documents: [
          {
            id: "doc-1",
            documentType: "CV",
            title: "Salma CV",
            fileName: "salma-cv.pdf",
            fileSize: 512000,
          },
        ],
        history: [
          {
            id: "act-1",
            activityType: "InterviewEvaluated",
            summary: "Round 1 evaluated with 91/100",
            performedByName: "HR Admin",
            occurredAtUtc: "2026-11-12T11:30:00Z",
          },
        ],
      });

      expect(entity.fullName).toBe("Salma Tarek");
      expect(entity.displayPosition).toBe("Operations Coordinator");
      expect(entity.interviews).toHaveLength(1);
      expect(entity.interviews[0].score).toBe(91);
      expect(entity.documents).toHaveLength(1);
      expect(entity.documents[0].formattedFileSize).toBe("500.0 KB");
      expect(entity.activities).toHaveLength(1);
      expect(entity.getLocalizedDepartmentName("ar")).toBe("العمليات");
    });

    it("uploads FormData and resolves download session URL without doubling /api", async () => {
      const api = {
        post: vi
          .fn()
          .mockResolvedValueOnce({
            id: "doc-1",
            documentType: "CV",
            title: "My CV",
            fileName: "resume.pdf",
          })
          .mockResolvedValueOnce({
            sessionId: "sess-1",
            downloadUrl: "/api/v1/downloads/session/sess-1",
            expiresAt: "2026-11-26T12:00:00Z",
          }),
      } as unknown as IApiService;

      const service = new RecruitmentService(api);
      const repo = new RecruitmentRepository(service);
      const file = new File(["pdf-bytes"], "resume.pdf", {
        type: "application/pdf",
      });

      const doc = await repo.uploadDocument("cand-1", {
        file,
        documentType: "CV",
        title: "My CV",
        notes: "Updated CV",
      });

      expect(doc.title).toBe("My CV");
      const [uploadUrl, uploadBody] = (api.post as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(uploadUrl).toBe("/v1/Candidates/cand-1/documents/upload");
      expect(uploadBody).toBeInstanceOf(FormData);
      expect((uploadBody as FormData).get("documentType")).toBe("CV");
      expect((uploadBody as FormData).get("title")).toBe("My CV");

      const savedHrmsApiUrl = process.env.VITE_HRMS_API_URL;
      const savedApiUrl = process.env.VITE_API_URL;
      try {
        process.env.VITE_HRMS_API_URL = "";
        process.env.VITE_API_URL = "";
        const downloadUrl = await repo.getDocumentDownloadUrl("cand-1", "doc-1");
        expect(downloadUrl).toBe("/api/v1/downloads/session/sess-1");

        (api.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
          sessionId: "sess-2",
          downloadUrl: "/api/v1/downloads/session/sess-2",
          expiresAt: "2026-11-26T12:00:00Z",
        });
        process.env.VITE_API_URL = "http://localhost:5095/api";
        const absoluteDownloadUrl = await repo.getDocumentDownloadUrl("cand-1", "doc-1");
        expect(absoluteDownloadUrl).toBe("http://localhost:5095/api/v1/downloads/session/sess-2");
      } finally {
        if (savedHrmsApiUrl === undefined) delete process.env.VITE_HRMS_API_URL;
        else process.env.VITE_HRMS_API_URL = savedHrmsApiUrl;
        if (savedApiUrl === undefined) delete process.env.VITE_API_URL;
        else process.env.VITE_API_URL = savedApiUrl;
      }
    });
  });

  describe("useRecruitmentDirectoryViewModel", () => {
    beforeEach(() => {
      vi.restoreAllMocks();
    });

    it("loads candidates, cascades branch reset on department filter, and resets filters", async () => {
      const getAllSpy = vi.spyOn(hrmsContainer.recruitmentRepository, "getAll").mockResolvedValue({
        items: [
          new Candidate({
            id: "cand-1",
            candidateCode: "CAN-0001",
            fullName: "Youssef Adel",
            email: "youssef@example.com",
            phone: null,
            status: "Accepted",
            source: "Direct",
            applicationDate: "2026-11-20T00:00:00Z",
            intendedBranchId: "b-1",
            intendedBranchName: "Main Club",
            intendedDepartmentId: "d-1",
            intendedDepartmentName: "Academy",
            intendedDepartmentNameEn: "Academy",
            intendedDepartmentNameAr: "الأكاديمية",
            jobDefinitionId: null,
            jobDefinitionTitle: "Coach",
            appliedJobTitle: null,
            jobGradeId: null,
            jobGradeLabel: null,
            notes: null,
            decisionReason: null,
            decisionNotes: null,
            interviewCount: 1,
            convertedStaffMemberId: null,
            convertedEmployeeCode: null,
            convertedAt: null,
            interviews: [],
            documents: [],
            activities: [],
            createdAt: "2026-11-20T08:00:00Z",
            updatedAt: null,
          }),
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });

      vi.spyOn(hrmsContainer.staffMemberRepository, "getBranchOptions").mockResolvedValue([
        { id: "b-1", name: "Main Club" },
      ]);
      vi.spyOn(hrmsContainer.staffMemberRepository, "getDepartmentOptions").mockResolvedValue([
        {
          id: "d-1",
          name: "Academy",
          nameEn: "Academy",
          nameAr: "الأكاديمية",
        },
      ]);
      vi.spyOn(hrmsContainer.staffMemberRepository, "getJobDefinitionOptions").mockResolvedValue(
        [],
      );
      vi.spyOn(hrmsContainer.staffMemberRepository, "getJobGradeOptions").mockResolvedValue([]);

      const { result } = renderHook(() => useRecruitmentDirectoryViewModel(), {
        wrapper: createWrapper(),
      });

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.candidates).toHaveLength(1);
      expect(result.current.pipelineSummary.accepted).toBe(1);

      act(() => {
        result.current.setIntendedDepartmentId("d-1");
        result.current.setStatus("Accepted");
      });
      expect(result.current.intendedDepartmentId).toBe("d-1");

      act(() => {
        result.current.setIntendedBranchId("b-1");
      });
      expect(result.current.intendedBranchId).toBe("b-1");
      expect(result.current.intendedDepartmentId).toBe("");

      act(() => {
        result.current.handleResetFilters();
      });
      expect(result.current.intendedBranchId).toBe("");
      expect(result.current.status).toBe("");
      expect(getAllSpy).toHaveBeenCalled();
    });
  });

  describe("Permissions & EN/AR Locale Parity", () => {
    it("registers all recruitment permissions and route mappings", () => {
      expect(HRMS_PERMISSIONS.CANDIDATE_VIEW).toBe("candidates.view");
      expect(HRMS_PERMISSIONS.CANDIDATE_CREATE).toBe("candidates.create");
      expect(HRMS_PERMISSIONS.CANDIDATE_UPDATE).toBe("candidates.update");
      expect(HRMS_PERMISSIONS.CANDIDATE_DELETE).toBe("candidates.delete");
      expect(HRMS_PERMISSIONS.CANDIDATE_CONVERT).toBe("candidates.convert");
      expect(HRMS_PERMISSIONS.INTERVIEW_VIEW).toBe("interviews.view");
      expect(HRMS_PERMISSIONS.INTERVIEW_MANAGE).toBe("interviews.manage");

      expect(SYSTEM_PERMISSIONS.CANDIDATE_VIEW).toBe("candidates.view");
      expect(PAGE_PERMISSIONS["/hrms/recruitment"]).toEqual(["candidates.view"]);
      expect(PAGE_PERMISSIONS["/hrms/recruitment/[id]"]).toEqual(["candidates.view"]);
    });

    it("maintains exact EN/AR locale key parity with native UTF-8 Arabic", () => {
      expect(leafKeys(recruitmentAr).sort()).toEqual(leafKeys(recruitmentEn).sort());
      expect(recruitmentAr.recruitment.title).toBe("التوظيف والمقابلات");
      expect(JSON.stringify(recruitmentAr)).not.toMatch(/\\u[0-9a-fA-F]{4}/);
    });
  });
});
