import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useContactProfileViewModel } from "./useContactProfileViewModel";
import { Contact } from "../../domain/entities/Contact";
import { ContactProfile } from "../../domain/entities/ContactProfile";

const { mockInvalidateQueries, mockShowError } = vi.hoisted(() => ({
  mockInvalidateQueries: vi.fn(),
  mockShowError: vi.fn(),
}));

const mockContactRepo = {
  getProfile: vi.fn(),
  updateContactName: vi.fn(),
  updatePerson: vi.fn(),
  addContactPoint: vi.fn(),
  updateContactPoint: vi.fn(),
  removeContactPoint: vi.fn(),
  addRole: vi.fn(),
  removeRole: vi.fn(),
  addRelationship: vi.fn(),
  removeRelationship: vi.fn(),
  delete: vi.fn(),
};

vi.mock("../../../../di", () => ({
  getContactsContainer: () => ({
    contactRepository: mockContactRepo,
  }),
}));

vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => ({
    tenantScope: "test-tenant",
    tenantSegment: "test-tenant",
    isScopeReady: true,
    epoch: 1,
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

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: mockShowError,
  }),
}));

const testContact = new Contact({
  id: "test-p1",
  type: "Person",
  displayName: "Nasser Al-Dawsari",
  createdAt: "2026-02-01T00:00:00Z",
});

let activeTestProfile = new ContactProfile({
  contact: testContact,
  person: null,
  organization: null,
  contactPoints: [],
  roles: [],
  relationships: [],
  mergeCandidates: [],
});

vi.mock("@tanstack/react-query", () => {
  return {
    useQueryClient: () => ({
      invalidateQueries: mockInvalidateQueries,
    }),
    useQuery: () => ({
      data: activeTestProfile,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    }),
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
            config.onSuccess(result ?? "mock-res");
          }
          return result ?? "mock-res";
        } catch (err) {
          config?.onError?.(err as Error);
          throw err;
        }
      }),
      isPending: false,
    }),
  };
});

describe("useContactProfileViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    activeTestProfile = new ContactProfile({
      contact: testContact,
      person: null,
      organization: null,
      contactPoints: [],
      roles: [],
      relationships: [],
      mergeCandidates: [],
    });
  });

  it("loads profile and initializes with overview tab", () => {
    const { result } = renderHook(() => useContactProfileViewModel("test-p1"));

    expect(result.current.profile).toBe(activeTestProfile);
    expect(result.current.activeTab).toBe("overview");
  });

  it("switches tabs across the 5 workspace tabs", () => {
    const { result } = renderHook(() => useContactProfileViewModel("test-p1"));

    act(() => {
      result.current.setActiveTab("contacts");
    });
    expect(result.current.activeTab).toBe("contacts");

    act(() => {
      result.current.setActiveTab("relationships");
    });
    expect(result.current.activeTab).toBe("relationships");

    act(() => {
      result.current.setActiveTab("roles");
    });
    expect(result.current.activeTab).toBe("roles");

    act(() => {
      result.current.setActiveTab("history");
    });
    expect(result.current.activeTab).toBe("history");
  });

  it("dispatches child entity mutations", async () => {
    mockContactRepo.updateContactName.mockResolvedValue(undefined);
    mockContactRepo.addContactPoint.mockResolvedValue("contact-id");
    mockContactRepo.updateContactPoint.mockResolvedValue(undefined);
    mockContactRepo.removeContactPoint.mockResolvedValue(undefined);
    mockContactRepo.addRole.mockResolvedValue("role-id");
    mockContactRepo.removeRole.mockResolvedValue(undefined);
    mockContactRepo.addRelationship.mockResolvedValue("rel-id");
    mockContactRepo.removeRelationship.mockResolvedValue(undefined);
    mockContactRepo.delete.mockResolvedValue(undefined);

    const { result } = renderHook(() => useContactProfileViewModel("test-p1"));

    await act(async () => {
      await result.current.handleUpdateName("Nasser Al-Dawsari Updated");
    });
    expect(mockContactRepo.updateContactName).toHaveBeenCalledWith(
      "test-p1",
      "Nasser Al-Dawsari Updated",
      { type: "Person", fullName: undefined },
    );

    await act(async () => {
      await result.current.handleAddContact({
        type: "phone",
        value: "+966500000000",
        isPrimary: true,
      });
    });
    expect(mockContactRepo.addContactPoint).toHaveBeenCalledWith({
      contactId: "test-p1",
      type: "phone",
      value: "+966500000000",
      isPrimary: true,
    });

    await act(async () => {
      await result.current.handleUpdateContact({
        id: "contact-id",
        type: "phone",
        value: "+966500000001",
        isPrimary: false,
      });
    });
    expect(mockContactRepo.updateContactPoint).toHaveBeenCalledWith("contact-id", {
      contactId: "test-p1",
      type: "phone",
      value: "+966500000001",
      isPrimary: false,
    });

    await act(async () => {
      await result.current.handleRemoveContact("contact-id");
    });
    expect(mockContactRepo.removeContactPoint).toHaveBeenCalledWith("contact-id");

    await act(async () => {
      await result.current.handleAddRole({
        roleType: "Midfielder",
      });
    });
    expect(mockContactRepo.addRole).toHaveBeenCalledWith({
      contactId: "test-p1",
      roleType: "Midfielder",
    });

    await act(async () => {
      await result.current.handleRemoveRole("role-id");
    });
    expect(mockContactRepo.removeRole).toHaveBeenCalledWith("role-id");

    await act(async () => {
      await result.current.handleAddRelationship({
        targetContactId: "target-org",
        relationshipType: "MemberOf",
      });
    });
    expect(mockContactRepo.addRelationship).toHaveBeenCalledWith({
      sourceContactId: "test-p1",
      targetContactId: "target-org",
      relationshipType: "MemberOf",
      validFrom: undefined,
      validTo: undefined,
    });

    await act(async () => {
      await result.current.handleRemoveRelationship("rel-id");
    });
    expect(mockContactRepo.removeRelationship).toHaveBeenCalledWith("rel-id");

    await act(async () => {
      await result.current.handleDeleteContact();
    });
    expect(mockContactRepo.delete).toHaveBeenCalledWith("test-p1");
  });

  it("threads canonicalProfile.rowVersion on update and invalidates profile query on 409 conflict", async () => {
    activeTestProfile = new ContactProfile({
      contact: testContact,
      person: null,
      organization: null,
      contactPoints: [],
      roles: [],
      relationships: [],
      mergeCandidates: [],
      canonicalProfile: {
        fullName: "Nasser Al-Dawsari",
        legalName: null,
        rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
      },
    });

    const conflictErr = new Error(
      "The person record has been modified by another user or process. Please refresh and try again.",
    ) as Error & { status?: number; details?: { statusCode?: number; errorCode?: string } };
    conflictErr.status = 409;
    conflictErr.details = { statusCode: 409, errorCode: "ENTITY_CONCURRENCY_CONFLICT" };

    mockContactRepo.updateContactName.mockRejectedValueOnce(conflictErr);

    const { result } = renderHook(() => useContactProfileViewModel("test-p1"));

    await expect(
      act(async () => {
        await result.current.handleUpdateName({
          displayName: "Nasser Conflict",
          fullName: "Nasser Conflict Full",
        });
      }),
    ).rejects.toThrow("The person record has been modified by another user or process");

    expect(mockContactRepo.updateContactName).toHaveBeenCalledWith("test-p1", "Nasser Conflict", {
      type: "Person",
      fullName: "Nasser Conflict Full",
      rowVersion: "AAAAAAAAAAAAAAAAAAAAAA==",
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["contacts-module", "profile", "test-tenant", "test-p1"],
    });
    expect(mockInvalidateQueries).toHaveBeenCalledWith({
      queryKey: ["contacts-module", "directory"],
    });
    expect(mockShowError).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "contact.toast.concurrencyConflict",
      }),
    );
  });
});
