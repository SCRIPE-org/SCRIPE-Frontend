import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { useContactsDirectoryViewModel } from "./useContactsDirectoryViewModel";
import { Contact } from "../../domain/entities/Contact";
import * as nextNav from "@core/routing/navigation";

const mockContactRepo = {
  getAll: vi.fn(),
  createPerson: vi.fn(),
  createOrganization: vi.fn(),
  updateContactName: vi.fn(),
  delete: vi.fn(),
};

vi.mock("../../../../di", () => ({
  getContactsContainer: () => ({
    contactRepository: mockContactRepo,
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

const { mockInvalidateQueries, mockShowError, mockDirectoryRefetch } = vi.hoisted(() => ({
  mockInvalidateQueries: vi.fn(),
  mockShowError: vi.fn(),
  mockDirectoryRefetch: vi.fn(),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: mockShowError,
    warning: vi.fn(),
  }),
}));

vi.mock("@tanstack/react-query", () => {
  return {
    useQueryClient: () => ({
      invalidateQueries: mockInvalidateQueries,
    }),
    useQuery: ({ queryKey }: { queryKey: readonly unknown[] }) => {
      if (queryKey[1] === "stats-summary") {
        return {
          data: { total: 2, people: 1, organizations: 1 },
          isLoading: false,
          isFetching: false,
          isError: false,
          error: null,
          refetch: vi.fn(),
        };
      }
      if (queryKey[1] === "profile") {
        return {
          data: queryKey[3]
            ? {
                fullName: "Dr. Fatima Zahra Legal",
                rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
              }
            : undefined,
          isLoading: false,
          isFetching: false,
          isError: false,
          error: null,
          refetch: vi.fn(),
        };
      }
      return {
        data: {
          items: [
            new Contact({
              id: "p1",
              type: "Person",
              displayName: "Dr. Fatima Zahra",
              createdAt: "2026-01-01T00:00:00Z",
            }),
            new Contact({
              id: "p2",
              type: "Organization",
              displayName: "Riyadh Sports Hub",
              createdAt: "2026-01-02T00:00:00Z",
            }),
          ],
          totalCount: 2,
          totalPages: 1,
        },
        isLoading: false,
        isFetching: false,
        isError: false,
        error: null,
        refetch: mockDirectoryRefetch,
      };
    },
    useMutation: (config?: {
      mutationFn?: (args: unknown) => Promise<unknown>;
      onSuccess?: (res: unknown) => void;
      onError?: (err: Error) => void;
    }) => ({
      mutateAsync: vi.fn(async (args: unknown) => {
        try {
          let result: unknown;
          if (config?.mutationFn) {
            result = await config.mutationFn(args);
          }
          if (config?.onSuccess) {
            config.onSuccess(result ?? "mock-id");
          }
          return result ?? "mock-id";
        } catch (err) {
          config?.onError?.(err as Error);
          throw err;
        }
      }),
      isPending: false,
    }),
  };
});

describe("useContactsDirectoryViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("initializes with default filters and items", () => {
    const { result } = renderHook(() => useContactsDirectoryViewModel());

    expect(result.current.selectedType).toBe("all");
    expect(result.current.viewMode).toBe("table");
    expect(result.current.page).toBe(1);
    expect(result.current.contacts).toHaveLength(2);
    expect(result.current.stats.total).toBe(2);
  });

  it("updates filter chips and view modes", () => {
    const { result } = renderHook(() => useContactsDirectoryViewModel());

    act(() => {
      result.current.setSelectedType("Person");
    });
    expect(result.current.selectedType).toBe("Person");

    act(() => {
      result.current.setViewMode("grid");
    });
    expect(result.current.viewMode).toBe("grid");
  });

  it("synchronizes contactType filter from search parameters (?contactType=Person / Organization)", () => {
    const searchParamsSpy = vi.spyOn(nextNav, "useSearchParams");
    searchParamsSpy.mockReturnValue(
      new URLSearchParams("contactType=Organization") as unknown as ReturnType<
        typeof nextNav.useSearchParams
      >,
    );

    const { result, rerender } = renderHook(() => useContactsDirectoryViewModel());
    expect(result.current.selectedType).toBe("Organization");

    // Dynamic param update
    searchParamsSpy.mockReturnValue(
      new URLSearchParams("contactType=Person") as unknown as ReturnType<
        typeof nextNav.useSearchParams
      >,
    );
    rerender();
    expect(result.current.selectedType).toBe("Person");

    searchParamsSpy.mockRestore();
  });

  it("controls create, edit, and delete dialog visibility", () => {
    const { result } = renderHook(() => useContactsDirectoryViewModel());

    act(() => {
      result.current.setIsCreatePersonOpen(true);
    });
    expect(result.current.isCreatePersonOpen).toBe(true);

    act(() => {
      result.current.setIsCreateOrgOpen(true);
    });
    expect(result.current.isCreateOrgOpen).toBe(true);

    const testContact = new Contact({
      id: "p1",
      type: "Person",
      displayName: "Dr. Fatima Zahra",
      createdAt: "2026-01-01T00:00:00Z",
    });

    act(() => {
      result.current.setEditingContact(testContact);
    });
    expect(result.current.editingContact).toBe(testContact);
    expect(result.current.editingContactFullName).toBe("Dr. Fatima Zahra Legal");

    act(() => {
      result.current.setDeletingContact(testContact);
    });
    expect(result.current.deletingContact).toBe(testContact);
  });

  it("dispatches person and organization creation mutations", async () => {
    mockContactRepo.createPerson.mockResolvedValue("person-new-id");
    mockContactRepo.createOrganization.mockResolvedValue("org-new-id");

    const { result } = renderHook(() => useContactsDirectoryViewModel());

    let personId: string = "";
    await act(async () => {
      personId = await result.current.handleCreatePerson({
        fullName: "New Athlete",
      });
    });
    expect(mockContactRepo.createPerson).toHaveBeenCalledWith(
      expect.objectContaining({
        fullName: "New Athlete",
      }),
    );
    expect(personId).toBe("person-new-id");

    let orgId: string = "";
    await act(async () => {
      orgId = await result.current.handleCreateOrganization({
        legalName: "Falcon Academy LLC",
      });
    });
    expect(mockContactRepo.createOrganization).toHaveBeenCalledWith(
      expect.objectContaining({
        legalName: "Falcon Academy LLC",
      }),
    );
    expect(orgId).toBe("org-new-id");
  });

  it("threads profile rowVersion and fullName when editing a Person from the directory and invalidates queries on 409 conflict", async () => {
    const testContact = new Contact({
      id: "p1",
      type: "Person",
      displayName: "Dr. Fatima Zahra",
      createdAt: "2026-01-01T00:00:00Z",
    });

    const conflictErr = new Error(
      "The person record has been modified by another user or process. Please refresh and try again.",
    ) as Error & { status?: number; details?: { statusCode?: number; errorCode?: string } };
    conflictErr.status = 409;
    conflictErr.details = { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" };
    mockContactRepo.updateContactName.mockRejectedValueOnce(conflictErr);

    const { result } = renderHook(() => useContactsDirectoryViewModel());

    act(() => {
      result.current.setEditingContact(testContact);
    });

    await expect(
      act(async () => {
        await result.current.handleUpdateName("p1", "Dr. Fatima Updated", {
          type: "Person",
          fullName: "Dr. Fatima Zahra Updated",
        });
      }),
    ).rejects.toThrow("The person record has been modified by another user or process");

    expect(mockContactRepo.updateContactName).toHaveBeenCalledWith("p1", "Dr. Fatima Updated", {
      type: "Person",
      fullName: "Dr. Fatima Zahra Updated",
      rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["contacts-module", "directory"],
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["contacts-module", "profile"],
    });
    expect(mockShowError).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "contact.toast.concurrencyConflict",
      }),
    );
  });

  it("maps TanStackCrudTable sort headers to server sortBy tokens and resets page to 1", () => {
    const { result } = renderHook(() => useContactsDirectoryViewModel());

    act(() => {
      result.current.setPage(3);
    });
    expect(result.current.page).toBe(3);

    act(() => {
      result.current.handleTableSortChange("displayName", "desc");
    });
    expect(result.current.sortBy).toBe("name_desc");
    expect(result.current.tableSortColumn).toBe("displayName");
    expect(result.current.tableSortDirection).toBe("desc");
    expect(result.current.page).toBe(1);

    act(() => {
      result.current.handleTableSortChange("createdAt", "asc");
    });
    expect(result.current.sortBy).toBe("oldest");
    expect(result.current.tableSortColumn).toBe("createdAt");
    expect(result.current.tableSortDirection).toBe("asc");
  });

  it("suppresses refetch while security scope is unresolved and resumes once ready", async () => {
    mockDirectoryRefetch.mockClear();
    const prevState = useAppStore.getState();
    try {
      useAppStore.setState({
        isAuthenticated: true,
        isAuthTransitioning: true,
        _hasHydrated: false,
      });

      const { result, rerender } = renderHook(() => useContactsDirectoryViewModel());
      expect(result.current.isScopeReady).toBe(false);

      await act(async () => {
        await result.current.refetch();
      });
      expect(mockDirectoryRefetch).not.toHaveBeenCalled();

      useAppStore.setState({
        isAuthenticated: false,
        isAuthTransitioning: false,
        _hasHydrated: true,
      });
      rerender();
      expect(result.current.isScopeReady).toBe(true);

      await act(async () => {
        await result.current.refetch();
      });
      expect(mockDirectoryRefetch).toHaveBeenCalledTimes(1);
    } finally {
      useAppStore.setState(prevState);
    }
  });
});
