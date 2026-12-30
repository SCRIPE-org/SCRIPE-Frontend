"use client";

import { useCallback, useState, useTransition } from "react";
import { useSearchParams } from "@core/routing/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ContextScopeStaleError, useModuleQueryScope } from "@core/cache";
import { qk } from "@core/common/query-keys";
import { getContactsContainer } from "../../../../di";
import { CONTACTS_PERMISSIONS } from "../../../../permission-constants";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { Contact } from "../../domain/entities/Contact";
import type {
  CreatePersonParams,
  CreateOrganizationParams,
} from "../../domain/interfaces/IContactRepository";

/**
 * Filter options for contact directory list
 */
export type ContactsDirectoryTypeFilter = "all" | "Person" | "Organization";

/**
 * View mode for the contact directory
 */
export type ContactsDirectoryViewMode = "table" | "grid";

/**
 * Sort options for the contact directory
 */
export type ContactsDirectorySort = "name_asc" | "name_desc" | "newest" | "oldest";

/**
 * Hook providing state, data, and mutations for the Contact Directory view.
 */
export function useContactsDirectoryViewModel() {
  const { contactRepository } = getContactsContainer();
  const queryClient = useQueryClient();
  const { success, error: showError, warning } = useEnhancedToast();
  const { t } = useI18n();
  const [, startTransition] = useTransition();

  const searchParams = useSearchParams();
  const contactTypeParam = searchParams?.get("contactType");

  const initialType: ContactsDirectoryTypeFilter =
    contactTypeParam === "Person" || contactTypeParam === "Organization" ? contactTypeParam : "all";

  // Permissions (authoritative checks enforced on server, UX guards in client)
  // Backend requires BOTH contacts.create AND person-profiles.create / organization-profiles.create
  const canContactsCreate = usePermission(CONTACTS_PERMISSIONS.CONTACT_CREATE);
  const canPersonCreate = usePermission(CONTACTS_PERMISSIONS.PERSON_PROFILE_CREATE);
  const canOrgCreate = usePermission(CONTACTS_PERMISSIONS.ORGANIZATION_PROFILE_CREATE);

  const canCreatePerson = canContactsCreate && canPersonCreate;
  const canCreateOrg = canContactsCreate && canOrgCreate;
  const canEdit = usePermission(CONTACTS_PERMISSIONS.CONTACT_UPDATE);
  const canDelete = usePermission(CONTACTS_PERMISSIONS.CONTACT_DELETE);

  // Filter and Layout States
  const [selectedType, setSelectedType] = useState<ContactsDirectoryTypeFilter>(initialType);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<ContactsDirectoryViewMode>("table");
  const [sortBy, setSortBy] = useState<ContactsDirectorySort>("name_asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Synchronize filter when navigating with ?contactType= query parameter
  const [prevContactTypeParam, setPrevContactTypeParam] = useState(contactTypeParam);
  if (contactTypeParam !== prevContactTypeParam) {
    setPrevContactTypeParam(contactTypeParam);
    if (
      contactTypeParam === "Person" ||
      contactTypeParam === "Organization" ||
      contactTypeParam === "all"
    ) {
      setSelectedType(contactTypeParam);
      setPage(1);
    }
  }

  // Dialog & Sheet States
  const [isCreatePersonOpen, setIsCreatePersonOpen] = useState(false);
  const [isCreateOrgOpen, setIsCreateOrgOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [deletingContact, setDeletingContact] = useState<Contact | null>(null);
  const [previewContact, setPreviewContact] = useState<Contact | null>(null);
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const editingContactId = editingContact?.id ?? "";
  const editingProfileQuery = useQuery({
    queryKey: qk.contacts.profile(tenantScope, editingContactId),
    queryFn: async () => contactRepository.getProfile(editingContactId),
    enabled: isScopeReady && Boolean(editingContactId),
    staleTime: 15_000,
  });

  const previewContactId = previewContact?.id ?? "";
  const previewProfileQuery = useQuery({
    queryKey: qk.contacts.profile(tenantScope, previewContactId),
    queryFn: async () => contactRepository.getProfile(previewContactId),
    enabled: isScopeReady && Boolean(previewContactId),
    staleTime: 15_000,
  });

  // Data Query (server-side sorting via sortBy)
  const query = useQuery({
    queryKey: [
      ...qk.contacts.directory(tenantScope, selectedType, searchTerm, page, pageSize),
      sortBy,
    ],
    queryFn: async () => {
      if (!isScopeReady) {
        throw new ContextScopeStaleError(
          "Contact directory query blocked while security scope is unresolved",
        );
      }
      return contactRepository.getAll({
        page,
        pageSize,
        search: searchTerm.trim() || undefined,
        type: selectedType === "all" ? undefined : selectedType,
        sortBy,
      });
    },
    enabled: isScopeReady,
    staleTime: 30_000,
  });

  const safeRefetch = useCallback(() => {
    if (!isScopeReady) {
      return Promise.resolve(undefined);
    }
    return query.refetch();
  }, [isScopeReady, query]);

  const contacts = query.data?.items ?? [];

  const tableSortColumn = sortBy === "newest" || sortBy === "oldest" ? "createdAt" : "displayName";
  const tableSortDirection: "asc" | "desc" =
    sortBy === "name_desc" || sortBy === "newest" ? "desc" : "asc";

  // Global counts query for stats chips
  const statsQuery = useQuery({
    queryKey: qk.contacts.statsSummary(tenantScope),
    enabled: isScopeReady,
    queryFn: async () => {
      const [totalRes, peopleRes, orgsRes] = await Promise.allSettled([
        contactRepository.getAll({ page: 1, pageSize: 1 }),
        contactRepository.lookupPeople({ page: 1, pageSize: 1 }),
        contactRepository.lookupOrganizations({ page: 1, pageSize: 1 }),
      ]);

      const total = totalRes.status === "fulfilled" ? totalRes.value.totalCount : null;
      const people = peopleRes.status === "fulfilled" ? peopleRes.value.totalCount : null;
      const organizations = orgsRes.status === "fulfilled" ? orgsRes.value.totalCount : null;

      return {
        total,
        people,
        organizations,
      };
    },
    staleTime: 60_000,
  });

  // Mutations
  const createPersonMutation = useMutation({
    mutationFn: (params: CreatePersonParams) => {
      let contactFailed = false;
      const effectiveParams: CreatePersonParams = {
        ...params,
        onContactPointFailure: (err, contactId) => {
          contactFailed = true;
          params.onContactPointFailure?.(err, contactId);
        },
      };
      return contactRepository.createPerson(effectiveParams).then((contactId) => ({
        contactId,
        contactFailed,
      }));
    },
    onSuccess: ({ contactId, contactFailed }) => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      queryClient.invalidateQueries({ queryKey: qk.contacts.statsSummaryRoot });
      if (contactFailed) {
        warning({
          title: t("contact.toast.partialContactSave") || "Contact created with warnings",
          description:
            t("contact.toast.partialContactSaveDesc") ||
            "The contact was created, but phone or email could not be linked. You can add them from the contact profile.",
        });
      } else {
        setIsCreatePersonOpen(false);
        success({
          title: t("contact.toast.personCreated") || "Person created successfully",
          description: t("contact.toast.personCreatedDesc") || "Navigating to profile workspace",
        });
      }
      return contactId;
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorCreating") || "Failed to create person",
      });
    },
  });

  const createOrgMutation = useMutation({
    mutationFn: (params: CreateOrganizationParams) => {
      let contactFailed = false;
      const effectiveParams: CreateOrganizationParams = {
        ...params,
        onContactPointFailure: (err, contactId) => {
          contactFailed = true;
          params.onContactPointFailure?.(err, contactId);
        },
      };
      return contactRepository.createOrganization(effectiveParams).then((contactId) => ({
        contactId,
        contactFailed,
      }));
    },
    onSuccess: ({ contactId, contactFailed }) => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      queryClient.invalidateQueries({ queryKey: qk.contacts.statsSummaryRoot });
      if (contactFailed) {
        warning({
          title: t("contact.toast.partialContactSave") || "Contact created with warnings",
          description:
            t("contact.toast.partialContactSaveDesc") ||
            "The contact was created, but phone or email could not be linked. You can add them from the contact profile.",
        });
      } else {
        setIsCreateOrgOpen(false);
        success({
          title: t("contact.toast.orgCreated") || "Organization created successfully",
          description: t("contact.toast.orgCreatedDesc") || "Navigating to profile workspace",
        });
      }
      return contactId;
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description:
          err.message || t("contact.toast.errorCreating") || "Failed to create organization",
      });
    },
  });

  const updateNameMutation = useMutation({
    mutationFn: ({
      id,
      displayName,
      options,
    }: {
      id: string;
      displayName: string;
      options?: {
        type?: string;
        fullName?: string;
        givenName?: string;
        middleNames?: string;
        familyName?: string;
        dateOfBirth?: string | null;
        isMinor?: boolean;
        legalName?: string;
        taxId?: string | null;
        rowVersion?: string | null;
      };
    }) => {
      const type = options?.type ?? editingContact?.type;
      const fullName = options?.fullName ?? editingProfileQuery.data?.fullName ?? undefined;
      const rowVersion =
        options?.rowVersion !== undefined
          ? options.rowVersion
          : editingProfileQuery.data?.rowVersion;

      const hasExtendedPersonFields =
        options?.dateOfBirth !== undefined ||
        options?.isMinor !== undefined ||
        options?.givenName !== undefined ||
        options?.middleNames !== undefined ||
        options?.familyName !== undefined;

      if (
        type === "Person" &&
        hasExtendedPersonFields &&
        typeof contactRepository.updatePerson === "function"
      ) {
        return contactRepository.updatePerson(id, {
          fullName: fullName || displayName,
          displayName,
          givenName: options?.givenName,
          middleNames: options?.middleNames,
          familyName: options?.familyName,
          dateOfBirth: options?.dateOfBirth,
          isMinor: options?.isMinor,
          rowVersion: rowVersion ?? null,
        });
      }

      const hasExtendedOrgFields = options?.legalName !== undefined || options?.taxId !== undefined;

      if (
        type === "Organization" &&
        hasExtendedOrgFields &&
        typeof contactRepository.updateOrganization === "function"
      ) {
        return contactRepository.updateOrganization(id, {
          legalName: options?.legalName || displayName,
          displayName,
          taxId: options?.taxId,
          rowVersion: rowVersion ?? null,
        });
      }

      return contactRepository.updateContactName(id, displayName, {
        ...(type !== undefined ? { type } : {}),
        ...(fullName !== undefined ? { fullName } : {}),
        ...(rowVersion !== undefined && rowVersion !== null ? { rowVersion } : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      queryClient.invalidateQueries({ queryKey: qk.contacts.profileRoot });
      setEditingContact(null);
      success({
        title: t("contact.toast.updated") || "Contact updated successfully",
      });
    },
    onError: (err: Error) => {
      const typedErr = err as Error & {
        status?: number;
        details?: { statusCode?: number; errorCode?: string };
      };
      const isConflict =
        typedErr.status === 409 ||
        typedErr.details?.statusCode === 409 ||
        typedErr.details?.errorCode === "ENTITY_CONCURRENCY_CONFLICT" ||
        /changed after it was read|modified by another|concurrency|conflict/i.test(
          err.message || "",
        );
      if (isConflict) {
        queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
        queryClient.invalidateQueries({ queryKey: qk.contacts.profileRoot });
      }
      showError({
        title: isConflict
          ? t("contact.toast.concurrencyConflict") || "Concurrent modification detected"
          : t("common.error") || "Error",
        description: err.message || t("contact.toast.errorUpdating") || "Failed to update contact",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => contactRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      queryClient.invalidateQueries({ queryKey: qk.contacts.statsSummaryRoot });
      setDeletingContact(null);
      success({
        title: t("contact.toast.deleted") || "Contact removed successfully",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorDeleting") || "Failed to delete contact",
      });
    },
  });

  const handleSearchChange = (term: string) => {
    startTransition(() => {
      setSearchTerm(term);
      setPage(1);
    });
  };

  const handleTypeSelect = (type: ContactsDirectoryTypeFilter) => {
    startTransition(() => {
      setSelectedType(type);
      setPage(1);
    });
  };

  const handleSortChange = (nextSort: ContactsDirectorySort) => {
    startTransition(() => {
      setSortBy(nextSort);
      setPage(1);
    });
  };

  const handleTableSortChange = (column: string, direction: "asc" | "desc") => {
    const nextSort: ContactsDirectorySort =
      column === "createdAt"
        ? direction === "asc"
          ? "oldest"
          : "newest"
        : direction === "desc"
          ? "name_desc"
          : "name_asc";
    handleSortChange(nextSort);
  };

  return {
    // Data & Slicing
    contacts,
    rawCount: query.data?.totalCount ?? 0,
    totalCount: query.data?.totalCount ?? 0,
    totalPages: query.data?.totalPages ?? 1,
    page,
    pageSize,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isScopeReady,
    isError: query.isError,
    error: query.error as Error | null,
    refetch: safeRefetch,

    // Stats
    stats: {
      total:
        statsQuery.data !== undefined
          ? statsQuery.data.total
          : !query.isError && selectedType === "all" && !searchTerm.trim()
            ? (query.data?.totalCount ?? null)
            : null,
      people: statsQuery.data?.people ?? null,
      organizations: statsQuery.data?.organizations ?? null,
    },

    // Filter & Presentation controls
    selectedType,
    setSelectedType: handleTypeSelect,
    searchTerm,
    setSearchTerm: handleSearchChange,
    viewMode,
    setViewMode,
    sortBy,
    setSortBy: handleSortChange,
    tableSortColumn,
    tableSortDirection,
    handleTableSortChange,
    setPage,
    setPageSize,

    // Dialog state
    isCreatePersonOpen,
    setIsCreatePersonOpen,
    isCreateOrgOpen,
    setIsCreateOrgOpen,
    editingContact,
    setEditingContact,
    editingContactProfile: editingProfileQuery.data ?? null,
    editingContactFullName: editingProfileQuery.data?.fullName ?? null,
    deletingContact,
    setDeletingContact,
    previewContact,
    setPreviewContact,
    previewContactProfile: previewProfileQuery.data ?? null,

    // Actions & Handlers
    handleCreatePerson: async (params: CreatePersonParams): Promise<string> => {
      const res = await createPersonMutation.mutateAsync(params);
      return res.contactId;
    },
    isCreatingPerson: createPersonMutation.isPending,

    handleCreateOrganization: async (params: CreateOrganizationParams): Promise<string> => {
      const res = await createOrgMutation.mutateAsync(params);
      return res.contactId;
    },
    isCreatingOrg: createOrgMutation.isPending,

    handleUpdateName: (
      id: string,
      displayName: string,
      options?: {
        type?: string;
        fullName?: string;
        givenName?: string;
        middleNames?: string;
        familyName?: string;
        dateOfBirth?: string | null;
        isMinor?: boolean;
        legalName?: string;
        taxId?: string | null;
        rowVersion?: string | null;
      },
    ) => updateNameMutation.mutateAsync({ id, displayName, options }),
    isUpdatingName: updateNameMutation.isPending,

    handleDelete: (id: string) => deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,

    // Permissions
    permissions: {
      canCreatePerson,
      canCreateOrg,
      canEdit,
      canDelete,
    },
  };
}
