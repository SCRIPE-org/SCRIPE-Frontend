"use client";

import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@core/common/query-keys";
import { getContactsContainer } from "../../../../di";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import type { ContactProfile } from "../../domain/entities/ContactProfile";
import type { ContactPoint } from "@modules/contacts/shared";
import type {
  AddContactPointParams,
  AddContactRoleParams,
} from "../../domain/interfaces/IContactRepository";

/**
 * Tabs available in the contact profile workspace
 */
import { useContactProfileAccess } from "./useContactProfileAccess";
import { useProfileMutation } from "./useProfileMutation";
export type ContactProfileTab =
  | "overview"
  | "contacts"
  | "representatives"
  | "relationships"
  | "roles"
  | "history";

/**
 * Payload for updating a Contact's profile and subtype attributes.
 */
export interface UpdateContactProfilePayload {
  displayName: string;
  fullName?: string;
  givenName?: string;
  middleNames?: string;
  familyName?: string;
  dateOfBirth?: string | null;
  isMinor?: boolean;
  legalName?: string;
  taxId?: string | null;
  rowVersion?: string | null;
}

/**
 * Hook providing data, state, and actions for a single contact profile workspace.
 * @param contactId The canonical encrypted contact ID
 */

export function useContactProfileViewModel(contactId: string) {
  return useContactProfileWorkspace(contactId, useContactProfileAccess(contactId));
}
export function useContactProfileWorkspace(
  contactId: string,
  access: ReturnType<typeof useContactProfileAccess>,
) {
  const { enabled, key, permissions: grants, tenantScope } = access;
  const { canViewHistory } = grants;
  const active = useRef<string | null>(null);
  useLayoutEffect(() => {
    active.current = key;
    return () => {
      active.current = null;
    };
  }, [key]);
  const scope = { key, isCurrent: () => enabled && active.current === key };
  const { contactRepository } = getContactsContainer();
  const queryClient = useQueryClient();
  const { success, error: showError } = useEnhancedToast();
  const { t } = useI18n();

  // Tab State
  const [activeTab, setActiveTab] = useState<ContactProfileTab>("overview");

  // Dialog States
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [isEditContactOpen, setIsEditContactOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactPoint | null>(null);
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [isAddRelationshipOpen, setIsAddRelationshipOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  type Names = Record<string, { displayName: string; type: string }>;
  const [related, setRelated] = useState<{
    key: string;
    profile: ContactProfile;
    names: Names;
  } | null>(null);
  const profileQuery = useQuery({
    queryKey: qk.contacts.profile(tenantScope, contactId, access.reads),
    queryFn: async (): Promise<ContactProfile> => {
      return contactRepository.getProfile(contactId, access.reads);
    },
    enabled,
    staleTime: 15_000,
  });

  const loaded = enabled ? profileQuery.data : undefined;
  const contactType = loaded?.contact?.type;
  const permissions = {
    ...grants,
    canEditContact:
      !!loaded &&
      grants.canEditContact &&
      (contactType === "Person"
        ? grants.canEditPerson
        : contactType === "Organization"
          ? grants.canEditOrganization
          : true),
  };
  const relatedContactsMap = related?.key === key && related.profile === loaded ? related.names : {};
  // Resolve human-readable names for related contacts in relationships and merge candidates
  useEffect(() => {
    const profile = loaded;
    if (!profile || typeof contactRepository.getById !== "function") return;

    const otherIds = new Set<string>();
    for (const rel of profile.relationships ?? []) {
      const otherId = rel.sourceContactId === contactId ? rel.targetContactId : rel.sourceContactId;
      if (otherId && otherId !== contactId) {
        otherIds.add(otherId);
      }
    }
    for (const mc of canViewHistory ? (profile.mergeCandidates ?? []) : []) {
      const otherId = mc.primaryContactId === contactId ? mc.duplicateContactId : mc.primaryContactId;
      if (otherId && otherId !== contactId) {
        otherIds.add(otherId);
      }
    }

    if (otherIds.size === 0) return;

    let cancelled = false;
    Promise.allSettled(
      Array.from(otherIds).map(async (id) => {
        const contact = await contactRepository.getById(id);
        return { id, displayName: contact.displayName, type: contact.type };
      }),
    ).then((results) => {
      if (cancelled) return;
      const nextMap: Record<string, { displayName: string; type: string }> = {};
      for (const r of results) {
        if (r.status === "fulfilled" && r.value.displayName) {
          nextMap[r.value.id] = {
            displayName: r.value.displayName,
            type: r.value.type,
          };
        }
      }
      setRelated({ key, profile, names: nextMap });
    });

    return () => {
      cancelled = true;
    };
  }, [loaded, key, canViewHistory, contactId, contactRepository]);
  const updateNameMutation = useProfileMutation(scope, permissions.canEditContact, {
    mutationFn: (param: string | UpdateContactProfilePayload) => {
      const displayName = typeof param === "string" ? param : param.displayName;
      const fullName = typeof param === "object" ? param.fullName : undefined;
      const explicitRowVersion = typeof param === "object" ? param.rowVersion : undefined;
      const contact = profileQuery.data?.contact;
      const type = contact?.type;
      const rowVersion =
        explicitRowVersion !== undefined ? explicitRowVersion : profileQuery.data?.rowVersion;

      if (typeof param === "object") {
        const hasExtendedPersonFields =
          param.dateOfBirth !== undefined ||
          param.isMinor !== undefined ||
          param.givenName !== undefined ||
          param.middleNames !== undefined ||
          param.familyName !== undefined;

        if (
          type === "Person" &&
          hasExtendedPersonFields &&
          typeof contactRepository.updatePerson === "function"
        ) {
          return contactRepository.updatePerson(contactId, {
            fullName: fullName || profileQuery.data?.fullName || displayName,
            displayName,
            givenName: param.givenName,
            middleNames: param.middleNames,
            familyName: param.familyName,
            dateOfBirth: param.dateOfBirth,
            isMinor: param.isMinor,
            rowVersion: rowVersion ?? null,
          });
        }

        const hasExtendedOrgFields = param.legalName !== undefined || param.taxId !== undefined;

        if (
          type === "Organization" &&
          hasExtendedOrgFields &&
          typeof contactRepository.updateOrganization === "function"
        ) {
          return contactRepository.updateOrganization(contactId, {
            legalName: param.legalName || profileQuery.data?.legalName || displayName,
            displayName,
            taxId: param.taxId,
            rowVersion: rowVersion ?? null,
          });
        }
      }

      return contactRepository.updateContactName(contactId, displayName, {
        type,
        fullName,
        ...(rowVersion !== undefined && rowVersion !== null ? { rowVersion } : {}),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      setIsEditNameOpen(false);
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
        queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
        queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      }
      showError({
        title: isConflict
          ? t("contact.toast.concurrencyConflict") || "Concurrent modification detected"
          : t("common.error") || "Error",
        description: err.message || t("contact.toast.errorUpdating") || "Failed to update name",
      });
    },
  });

  const addContactMutation = useProfileMutation(scope, permissions.canManageContacts, {
    mutationFn: (data: Omit<AddContactPointParams, "contactId">) =>
      contactRepository.addContactPoint({ ...data, contactId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      setIsAddContactOpen(false);
      success({
        title: t("contact.toast.contactAdded") || "Contact method added",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorContact") || "Failed to add contact",
      });
    },
  });

  const updateContactMutation = useProfileMutation(scope, permissions.canEditContactPoint, {
    mutationFn: (data: { id: string; type: string; value: string; isPrimary?: boolean }) =>
      contactRepository.updateContactPoint(data.id, {
        contactId,
        type: data.type,
        value: data.value,
        isPrimary: data.isPrimary,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      setIsEditContactOpen(false);
      setEditingContact(null);
      success({
        title: t("contact.toast.contactUpdated") || "Contact method updated",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorContact") || "Failed to update contact",
      });
    },
  });

  const removeContactMutation = useProfileMutation(scope, permissions.canRemoveContact, {
    mutationFn: (contactId: string) => contactRepository.removeContactPoint(contactId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      success({
        title: t("contact.toast.contactRemoved") || "Contact method removed",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorContact") || "Failed to remove contact",
      });
    },
  });

  const addRoleMutation = useProfileMutation(scope, permissions.canManageRoles, {
    mutationFn: (data: Omit<AddContactRoleParams, "contactId">) =>
      contactRepository.addRole({ ...data, contactId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      setIsAddRoleOpen(false);
      success({
        title: t("contact.toast.roleAdded") || "Role assigned successfully",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorRole") || "Failed to assign role",
      });
    },
  });

  const removeRoleMutation = useProfileMutation(scope, permissions.canRemoveRole, {
    mutationFn: (roleId: string) => contactRepository.removeRole(roleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      success({
        title: t("contact.toast.roleRemoved") || "Role removed",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorRole") || "Failed to remove role",
      });
    },
  });

  const addRelationshipMutation = useProfileMutation(scope, permissions.canManageRelationships, {
    mutationFn: (data: {
      targetContactId: string;
      relationshipType: string;
      validFrom?: string;
      validTo?: string;
    }) =>
      contactRepository.addRelationship({
        sourceContactId: contactId,
        targetContactId: data.targetContactId,
        relationshipType: data.relationshipType,
        validFrom: data.validFrom,
        validTo: data.validTo,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      setIsAddRelationshipOpen(false);
      success({
        title: t("contact.toast.relAdded") || "Relationship established",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorRel") || "Failed to add relationship",
      });
    },
  });

  const removeRelationshipMutation = useProfileMutation(scope, permissions.canRemoveRelationship, {
    mutationFn: (relId: string) => contactRepository.removeRelationship(relId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.profile(tenantScope, contactId) });
      success({
        title: t("contact.toast.relRemoved") || "Relationship removed",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorRel") || "Failed to remove relationship",
      });
    },
  });

  const deleteContactMutation = useProfileMutation(scope, permissions.canDeleteContact, {
    mutationFn: () => contactRepository.delete(contactId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.contacts.directoryRoot });
      setIsDeleteConfirmOpen(false);
      success({
        title: t("contact.toast.deleted") || "Contact deleted",
      });
    },
    onError: (err: Error) => {
      showError({
        title: t("common.error") || "Error",
        description: err.message || t("contact.toast.errorDeleting") || "Failed to delete contact",
      });
    },
  });
  return {
    profile: loaded ?? null,
    relatedContactsMap,
    isLoading: profileQuery.isLoading,
    isFetching: profileQuery.isFetching,
    isError: profileQuery.isError,
    error: profileQuery.error as Error | null,
    refetch: profileQuery.refetch,

    // Tab
    activeTab,
    setActiveTab,

    // Dialog state
    isEditNameOpen,
    setIsEditNameOpen,
    isAddContactOpen,
    setIsAddContactOpen,
    isEditContactOpen,
    setIsEditContactOpen,
    editingContact,
    setEditingContact,
    isAddRoleOpen,
    setIsAddRoleOpen,
    isAddRelationshipOpen,
    setIsAddRelationshipOpen,
    isDeleteConfirmOpen,
    setIsDeleteConfirmOpen,

    handleUpdateName: (
      param: string | UpdateContactProfilePayload,
      maybeDisplayName?: string,
      options?: Omit<UpdateContactProfilePayload, "displayName">,
    ) => {
      if (typeof param === "string" && typeof maybeDisplayName === "string") {
        return updateNameMutation.mutateAsync({
          displayName: maybeDisplayName,
          ...options,
        });
      }
      return updateNameMutation.mutateAsync(param);
    },
    isUpdatingName: updateNameMutation.isPending,

    handleAddContact: (data: Omit<AddContactPointParams, "contactId">) =>
      addContactMutation.mutateAsync(data),
    isAddingContact: addContactMutation.isPending,

    handleUpdateContact: (data: { id: string; type: string; value: string; isPrimary?: boolean }) =>
      updateContactMutation.mutateAsync(data),
    isUpdatingContact: updateContactMutation.isPending,

    handleRemoveContact: (id: string) => removeContactMutation.mutateAsync(id),
    isRemovingContact: removeContactMutation.isPending,

    handleAddRole: (data: Omit<AddContactRoleParams, "contactId">) =>
      addRoleMutation.mutateAsync(data),
    isAddingRole: addRoleMutation.isPending,

    handleRemoveRole: (id: string) => removeRoleMutation.mutateAsync(id),
    isRemovingRole: removeRoleMutation.isPending,

    handleAddRelationship: (data: {
      targetContactId: string;
      relationshipType: string;
      validFrom?: string;
      validTo?: string;
    }) => addRelationshipMutation.mutateAsync(data),
    isAddingRelationship: addRelationshipMutation.isPending,

    handleRemoveRelationship: (id: string) => removeRelationshipMutation.mutateAsync(id),
    isRemovingRelationship: removeRelationshipMutation.isPending,

    handleDeleteContact: () => deleteContactMutation.mutateAsync(),
    isDeletingContact: deleteContactMutation.isPending,
    permissions,
  };
}
