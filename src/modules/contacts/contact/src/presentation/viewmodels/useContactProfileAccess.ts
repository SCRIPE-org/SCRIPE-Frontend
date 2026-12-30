import { useModuleQueryScope } from "@core/cache";
import { CONTACTS_PERMISSIONS } from "../../../../permission-constants";
import { usePermission } from "@core/hooks/use-permission";

export function useContactProfileAccess(contactId: string) {
  const canEditContact = usePermission(CONTACTS_PERMISSIONS.CONTACT_UPDATE);
  const canEditPerson = usePermission(CONTACTS_PERMISSIONS.PERSON_PROFILE_UPDATE);
  const canEditOrganization = usePermission(CONTACTS_PERMISSIONS.ORGANIZATION_PROFILE_UPDATE);
  const canDeleteContact = usePermission(CONTACTS_PERMISSIONS.CONTACT_DELETE);
  const canManageContacts = usePermission(CONTACTS_PERMISSIONS.CONTACT_POINT_CREATE);
  const canManageRoles = usePermission(CONTACTS_PERMISSIONS.CONTACT_ROLE_CREATE);
  const canManageRelationships = usePermission(CONTACTS_PERMISSIONS.CONTACT_RELATIONSHIP_CREATE);
  const canViewHistory = usePermission(CONTACTS_PERMISSIONS.MERGE_CANDIDATE_VIEW);
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const canViewContact = usePermission(CONTACTS_PERMISSIONS.CONTACT_VIEW);
  const canEditContactPoint = usePermission(CONTACTS_PERMISSIONS.CONTACT_POINT_UPDATE);
  const canRemoveContact = usePermission(CONTACTS_PERMISSIONS.CONTACT_POINT_DELETE);
  const canRemoveRole = usePermission(CONTACTS_PERMISSIONS.CONTACT_ROLE_DELETE);
  const canRemoveRelationship = usePermission(CONTACTS_PERMISSIONS.CONTACT_RELATIONSHIP_DELETE);
  const permissions = {
    canViewContact,
    canEditContact,
    canEditPerson,
    canEditOrganization,
    canDeleteContact,
    canManageContacts,
    canEditContactPoint,
    canRemoveContact,
    canManageRoles,
    canRemoveRole,
    canManageRelationships,
    canRemoveRelationship,
    canViewHistory,
  };
  const reads = {
    includeMergeCandidates: canViewHistory,
    includePerson: usePermission(CONTACTS_PERMISSIONS.PERSON_PROFILE_VIEW),
    includeOrganization: usePermission(CONTACTS_PERMISSIONS.ORGANIZATION_PROFILE_VIEW),
    includeContacts: usePermission(CONTACTS_PERMISSIONS.CONTACT_POINT_VIEW),
    includeRoles: usePermission(CONTACTS_PERMISSIONS.CONTACT_ROLE_VIEW),
    includeRelationships: usePermission(CONTACTS_PERMISSIONS.CONTACT_RELATIONSHIP_VIEW),
  };
  const key = JSON.stringify([contactId, tenantScope, isScopeReady, permissions, reads]);
  return {
    key,
    reads,
    permissions,
    tenantScope,
    enabled: canViewContact && isScopeReady && !!contactId,
  };
}
