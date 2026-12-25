import { useModuleQueryScope } from "@core/cache";
import { PARTY_KERNEL_PERMISSIONS } from "../../../../permission-constants";
import { usePermission } from "@core/hooks/use-permission";

export function usePartyProfileAccess(partyId: string) {
  const canEditParty = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_UPDATE);
  const canEditPerson = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_PERSON_UPDATE);
  const canEditOrganization = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_ORGANIZATION_UPDATE);
  const canDeleteParty = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_DELETE);
  const canManageContacts = usePermission(PARTY_KERNEL_PERMISSIONS.CONTACT_POINT_CREATE);
  const canManageRoles = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_ROLE_CREATE);
  const canManageRelationships = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_RELATIONSHIP_CREATE);
  const canViewHistory = usePermission(PARTY_KERNEL_PERMISSIONS.MERGE_CANDIDATE_VIEW);
  const { tenantScope, isScopeReady } = useModuleQueryScope();

  const canViewParty = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_VIEW);
  const canEditContact = usePermission(PARTY_KERNEL_PERMISSIONS.CONTACT_POINT_UPDATE);
  const canRemoveContact = usePermission(PARTY_KERNEL_PERMISSIONS.CONTACT_POINT_DELETE);
  const canRemoveRole = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_ROLE_DELETE);
  const canRemoveRelationship = usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_RELATIONSHIP_DELETE);
  const permissions = {
    canViewParty,
    canEditParty,
    canEditPerson,
    canEditOrganization,
    canDeleteParty,
    canManageContacts,
    canEditContact,
    canRemoveContact,
    canManageRoles,
    canRemoveRole,
    canManageRelationships,
    canRemoveRelationship,
    canViewHistory,
  };
  const reads = {
    includeMergeCandidates: canViewHistory,
    includePerson: usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_PERSON_VIEW),
    includeOrganization: usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_ORGANIZATION_VIEW),
    includeContacts: usePermission(PARTY_KERNEL_PERMISSIONS.CONTACT_POINT_VIEW),
    includeRoles: usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_ROLE_VIEW),
    includeRelationships: usePermission(PARTY_KERNEL_PERMISSIONS.PARTY_RELATIONSHIP_VIEW),
  };
  const key = JSON.stringify([partyId, tenantScope, isScopeReady, permissions, reads]);
  return {
    key,
    reads,
    permissions,
    tenantScope,
    enabled: canViewParty && isScopeReady && !!partyId,
  };
}
