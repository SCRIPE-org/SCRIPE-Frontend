import { CrudDetailDrawer } from "./crud-detail-drawer";
import type { GenericCrudViewProps } from "./generic-crud-view-props";
import type { CrudAction } from "../crud-columns-actions";
import { getCrudRecordTitle } from "../hooks/useCrudRecord";

interface DrawerProps<T> {
  props: Pick<GenericCrudViewProps<T>, "config" | "detailDrawerTitle" | "renderDetailDrawer">;
  drawerItem: T | null;
  title: string;
  actions?: readonly CrudAction<T>[];
  edit?: { allowed: boolean; action?: CrudAction<T> };
  viewModel: { openEditModal?: (row: T) => void };
  closeDetailDrawer: () => void;
}

export function CrudRecordDrawer<T>({
  props,
  drawerItem,
  title,
  actions,
  edit,
  viewModel,
  closeDetailDrawer,
}: DrawerProps<T>) {
  const { config } = props;
  const effectiveRenderDetailDrawer = props.renderDetailDrawer ?? config?.renderDetailDrawer;
  if (!effectiveRenderDetailDrawer) return null;
  const drawerTitle = getCrudRecordTitle(props, drawerItem, title);
  const drawerSubtitle =
    drawerItem && config?.detailDrawerSubtitle
      ? config.detailDrawerSubtitle(drawerItem)
      : undefined;
  const editAction = edit?.action;
  const handleDrawerEdit =
    drawerItem && edit?.allowed
      ? () => {
          closeDetailDrawer();
          if (editAction?.onClick) {
            void editAction.onClick(drawerItem);
          } else {
            viewModel.openEditModal?.(drawerItem);
          }
        }
      : undefined;
  const drawerActions = actions?.filter((a) => !a.isEdit);

  return (
    <CrudDetailDrawer<T>
      open={Boolean(drawerItem)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          closeDetailDrawer();
        }
      }}
      item={drawerItem}
      title={drawerTitle}
      subtitle={drawerSubtitle}
      actions={drawerActions}
      onEdit={handleDrawerEdit}
    >
      {drawerItem
        ? effectiveRenderDetailDrawer(drawerItem, {
            close: closeDetailDrawer,
            onEdit: handleDrawerEdit,
          })
        : null}
    </CrudDetailDrawer>
  );
}
