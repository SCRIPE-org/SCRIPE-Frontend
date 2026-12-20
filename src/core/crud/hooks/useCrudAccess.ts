import { usePermission } from "@core/hooks/use-permission";
import { usePermissions } from "@core/hooks/use-permissions";
import type { PermissionCode } from "@core/common/types/permissions";
import type { CrudAction } from "../crud-columns-actions";
import type { CrudConfig } from "../crud-config";

type AccessOptions = Pick<
  CrudConfig<unknown>,
  | "resource"
  | "permissions"
  | "hideAddButton"
  | "hideActionsColumn"
  | "enableBulkActions"
  | "bulkActions"
  | "customActions"
>;

/**
 * Resolve the screen's action policy on every render so permission changes take
 * effect even when the caller reuses its config. Field restrictions stay with
 * the grid's field checker and the server remains authoritative.
 */
export function useCrudAccess<T>(
  config: AccessOptions | undefined,
  rawActions: readonly CrudAction<T>[] | undefined,
  handleDelete: (item: T) => void,
) {
  const { hasPermission } = usePermissions();
  const { resource, permissions } = config ?? {};
  const view = usePermission(resource ? resource + ".view" : "");
  const create = usePermission(resource ? resource + ".create" : "");
  const update = usePermission(resource ? resource + ".update" : "");
  const remove = usePermission(resource ? resource + ".delete" : "");

  function resolve(value: boolean | PermissionCode | undefined, fallback: boolean) {
    if (value === undefined) return fallback;
    // A permission code must be evaluated even on screens with no resource.
    return typeof value === "boolean" ? value : hasPermission(value);
  }

  const effectivePermissions = {
    canView: resolve(permissions?.canView, view),
    canCreate: resolve(permissions?.canCreate, create),
    canUpdate: resolve(permissions?.canUpdate, update),
    canDelete: resolve(permissions?.canDelete, remove),
  };

  function allowed(action: { requiredPermission?: PermissionCode }) {
    return !action.requiredPermission || hasPermission(action.requiredPermission);
  }

  const allowedRows = rawActions?.filter((action) => {
    if (!allowed(action)) return false;
    if ((action.isDelete || action.onClick === handleDelete) && !effectivePermissions.canDelete)
      return false;
    return !action.isEdit || effectivePermissions.canUpdate;
  });
  const permittedRowActions = config?.hideActionsColumn ? undefined : allowedRows;
  const hasDeclaredEdit = rawActions?.some((action) => action.isEdit);

  // A filtered edit action must not silently become an unrestricted generic edit.
  // Hidden action columns still use the module's policy for the separate drawer.
  function resolveRecordEdit(
    row: T,
    actions: readonly CrudAction<T>[] | undefined,
    fallback: boolean,
  ) {
    if (!effectivePermissions.canView || !effectivePermissions.canUpdate) return { allowed: false };
    if (!hasDeclaredEdit) return { allowed: fallback };
    const candidate = (actions ?? allowedRows)?.find(
      (action) =>
        action.isEdit &&
        !action.loading &&
        (!action.show || action.show(row)) &&
        !action.disabled?.(row),
    );
    if (!candidate) return { allowed: false };
    return actions ? { allowed: true, action: candidate } : { allowed: fallback };
  }

  return {
    effectivePermissions,
    resolveRecordEdit,
    showAddButton: !config?.hideAddButton && effectivePermissions.canCreate,
    permittedRowActions,
    permittedBulkActions:
      config?.enableBulkActions === true ? (config.bulkActions?.filter(allowed) ?? []) : [],
    permittedCustomActions: config?.customActions?.filter(allowed),
  };
}
