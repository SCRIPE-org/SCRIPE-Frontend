/**
 * @file useUserFieldsConfig.ts
 * @description Custom React hook providing form field configurations and initial values for the User module forms.
 * Complies with the 'use' prefix naming convention for viewmodels directory.
 */

import type { FieldOption } from "@core/ui/forms/generic-form";
import type { User } from "../../domain/entities/User";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";

/**
 * Hook to retrieve field configurations for user forms.
 * User creation is strictly email-invitation-only; no local password fields are exposed.
 */
export function useUserFieldsConfig(
  t: (key: string) => string,
  handleRoleSearch: (query: string) => Promise<FieldOption[]>,
  handleGroupSearch: (query: string) => Promise<FieldOption[]>,
) {
  const createFields = [
    {
      name: "roleIds",
      label: t("user.roles"),
      type: "multi-select" as const,
      placeholder: t("user.role.selectRolesPlaceholder"),
      searchPlaceholder: t("user.role.searchRoles"),
      required: false,
      onServerSearch: handleRoleSearch,
      searchType: "server" as const,
      noResultsText: t("roles.noRolesFound"),
      requiredPermission: SYSTEM_PERMISSIONS.USERS_ASSIGN_ROLES,
    },
    {
      name: "userGroupIds",
      label: t("user.groups"),
      type: "multi-select" as const,
      placeholder: t("userGroups.selectPlaceholder"),
      searchPlaceholder: t("userGroups.search"),
      required: false,
      onServerSearch: handleGroupSearch,
      searchType: "server" as const,
      noResultsText: t("userGroups.emptyStateTitle"),
      requiredPermission: SYSTEM_PERMISSIONS.USER_GROUPS_VIEW,
    },
    {
      name: "username",
      label: t("user.username"),
      type: "text" as const,
      placeholder: t("user.usernamePlaceholder"),
      required: true,
      autoComplete: "off",
    },
    {
      name: "firstName",
      label: t("user.firstName"),
      type: "text" as const,
      placeholder: t("user.firstNamePlaceholder"),
    },
    {
      name: "lastName",
      label: t("user.lastName"),
      type: "text" as const,
      placeholder: t("user.lastNamePlaceholder"),
    },
    {
      name: "phoneNumber",
      label: t("user.phoneNumber"),
      type: "phone" as const,
      placeholder: t("user.phoneNumberPlaceholder"),
    },
    {
      name: "email",
      label: t("user.email"),
      type: "email" as const,
      placeholder: t("user.emailPlaceholder"),
      required: true,
    },
    {
      name: "notes",
      label: t("user.notes"),
      type: "textarea" as const,
      placeholder: t("user.notesPlaceholder"),
    },
  ];

  const editFields = [
    {
      name: "firstName",
      label: t("user.firstName"),
      type: "text" as const,
      placeholder: t("user.firstNamePlaceholder"),
    },
    {
      name: "lastName",
      label: t("user.lastName"),
      type: "text" as const,
      placeholder: t("user.lastNamePlaceholder"),
    },
    {
      name: "phoneNumber",
      label: t("user.phoneNumber"),
      type: "phone" as const,
      placeholder: t("user.phoneNumberPlaceholder"),
    },
    {
      name: "email",
      label: t("user.email"),
      type: "email" as const,
      placeholder: t("user.emailPlaceholder"),
    },
    {
      name: "notes",
      label: t("user.notes"),
      type: "textarea" as const,
      placeholder: t("user.notesPlaceholder"),
    },
    {
      name: "isActive",
      label: t("user.isActive"),
      type: "switch" as const,
      requiredPermission: SYSTEM_PERMISSIONS.USERS_UPDATE,
    },
    { name: "id", type: "hidden" as const, required: true },
  ];

  const createInitialValues = {
    roleIds: [] as string[],
    userGroupIds: [] as string[],
    username: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    email: "",
    notes: "",
  };

  const editInitialValues = (user: User) => ({
    id: user.id,
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    phoneNumber: user.phoneNumber || "",
    email: user.email || "",
    notes: user.notes || "",
    isActive: user.isActive,
  });

  return {
    createFields,
    editFields,
    createInitialValues,
    editInitialValues,
  };
}
