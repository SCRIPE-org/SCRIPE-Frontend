import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { JobDefinition } from "../../domain/entities/JobDefinition";
import { useJobPositionsViewModel } from "./useJobPositionsViewModel";

const mockRepo = vi.hoisted(() => ({
  getAll: vi.fn(),
  getById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("../../../../di", () => ({
  hrmsContainer: {
    jobDefinitionRepository: mockRepo,
  },
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => "tenant-1",
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

describe("useJobPositionsViewModel (DEF-QA-019)", () => {
  const existing = new JobDefinition({
    id: "enc-pos-1",
    code: "ENG-SR",
    title: "Senior Engineer",
    description: "Leads delivery",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    modifiedAt: null,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockRepo.getAll.mockResolvedValue({
      items: [existing],
      totalCount: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });
    mockRepo.update.mockResolvedValue(undefined);
  });

  it("includes trimmed immutable code in PUT update payload so backend validation succeeds", async () => {
    const { result } = renderHook(() => useJobPositionsViewModel());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.openEditModal(existing);
    });
    act(() => {
      result.current.setFormData((prev) => ({
        ...prev,
        title: "Staff Engineer",
        description: "Updated scope",
      }));
    });

    await act(async () => {
      await result.current.handleSave();
    });

    expect(mockRepo.update).toHaveBeenCalledWith("enc-pos-1", {
      code: "ENG-SR",
      title: "Staff Engineer",
      description: "Updated scope",
      isActive: true,
    });
  });
});
