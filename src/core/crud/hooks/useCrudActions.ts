import { useCallback } from "react";
import { useConfirmedAction } from "@core/hooks/use-confirmed-action";
import { extractDeleteErrorMessage } from "@core/hooks/use-enhanced-delete";
import type { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { isSudoCancelledError } from "@core/store/useSudoStore";
import type { CrudConfig } from "../crud-config";
import type { BulkAction, CrudAction, CustomAction } from "../crud-columns-actions";
import type { useCrudI18n } from "./useCrudI18n";

interface ActionOptions<T> {
  viewModel: {
    refreshItems(): unknown;
    setSelectedItems(ids: string[]): void;
    setIsCreateModalOpen(open: boolean): void;
  };
  config?: Pick<
    CrudConfig<T>,
    "getItemDisplayName" | "itemTypeKey" | "deleteService" | "onCreateClick"
  >;
  feedback: Pick<
    ReturnType<typeof useEnhancedToast>,
    "operationSuccess" | "operationError" | "info"
  >;
  onCreateClick?: () => void | Promise<void>;
  t: ReturnType<typeof useCrudI18n>["t"];
}

/** Own the confirmation lifecycle. The view filters actions by permission before exposing them. */
export function useCrudActions<T>({
  viewModel,
  config,
  onCreateClick,
  feedback,
  t,
}: ActionOptions<T>) {
  // Generic confirmation dialog lifecycle (toast ownership stays with each caller/handler)
  const actionConfirmation = useConfirmedAction();
  const { operationSuccess, operationError, info: toastInfo } = feedback;

  // Delete handler with confirmation dialog and delete-specific toast feedback
  const handleDelete = useCallback(
    async (item: T) => {
      const itemDisplayName = config?.getItemDisplayName
        ? config.getItemDisplayName(item)
        : (item as { name?: string }).name || t("common.item");
      const itemType = config?.itemTypeKey ? t(config.itemTypeKey) : t("common.item");
      const id = typeof item === "string" ? item : (item as { id: string }).id;

      actionConfirmation.requestConfirmation(
        async () => {
          if (config?.deleteService) {
            await config.deleteService(id);
            await viewModel.refreshItems();
          } else {
            throw new Error("Delete service not configured");
          }
        },
        {
          title: t("common.confirmDelete"),
          description: t("crud.confirm.deleteItem", { name: itemDisplayName }),
          variant: "destructive",
          onSuccess: () => {
            operationSuccess("Delete", itemDisplayName);
          },
          onError: (error) => {
            if (isSudoCancelledError(error)) {
              toastInfo?.({
                title: t("profile.sudo.cancelledTitle"),
                description: t("profile.sudo.cancelledDescription"),
              });
              return;
            }
            operationError(
              "Delete",
              itemDisplayName,
              extractDeleteErrorMessage(error, undefined, itemType),
            );
          },
        },
      );
    },
    [actionConfirmation, viewModel, config, t, operationSuccess, operationError, toastInfo],
  );

  // Generic bulk action handler
  const handleBulkAction = useCallback(
    async (action: BulkAction, selectedIds: string[]) => {
      const execute = async () => {
        await action.onClick(selectedIds);
        viewModel.setSelectedItems([]);
        await viewModel.refreshItems();
      };

      if (action.requiresConfirmation || action.confirmTitle || action.confirmDescription) {
        actionConfirmation.requestConfirmation(execute, {
          title: action.confirmTitle || action.label,
          description:
            action.confirmDescription ||
            t("crud.confirm.bulkAction", {
              action: action.label.toLowerCase(),
              count: selectedIds.length,
            }),
          variant: action.variant === "destructive" ? "destructive" : "default",
        });
      } else {
        try {
          await execute();
        } catch {
          // Mutation error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, t],
  );

  // Generic custom action handler
  const handleCustomAction = useCallback(
    async (action: CustomAction) => {
      const execute = async () => {
        await action.onClick();
        await viewModel.refreshItems();
      };

      if (action.confirmTitle || action.confirmDescription) {
        actionConfirmation.requestConfirmation(execute, {
          title: action.confirmTitle || action.label,
          description:
            action.confirmDescription ||
            t("crud.confirm.globalAction", { action: action.label.toLowerCase() }),
          variant: action.variant === "destructive" ? "destructive" : "default",
        });
      } else {
        try {
          await execute();
        } catch {
          // Error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, t],
  );

  // Generic individual action handler
  const handleIndividualAction = useCallback(
    async (action: CrudAction<T>, item: T) => {
      const execute = async () => {
        if (!action.onClick) return;
        await action.onClick(item);
        await viewModel.refreshItems();
      };
      // If action has confirmTitle or confirmDescription, it needs confirmation
      if (action.confirmTitle || action.confirmDescription) {
        const itemDisplayName = config?.getItemDisplayName
          ? config.getItemDisplayName(item)
          : (item as { name?: string }).name || (item as { id: string }).id;
        const resolvedDescription =
          typeof action.confirmDescription === "function"
            ? action.confirmDescription(item)
            : action.confirmDescription?.replace(/\{\{?name\}?\}/g, itemDisplayName);
        actionConfirmation.requestConfirmation(execute, {
          title: action.confirmTitle || action.label,
          description:
            resolvedDescription ||
            t("crud.confirm.itemAction", {
              action: action.label.toLowerCase(),
              name: itemDisplayName,
            }),
          variant: action.confirmVariant || "default",
          confirmButtonText: action.confirmButtonText,
        });
      } else {
        // No confirmation needed, execute and refresh if successful
        try {
          await execute();
        } catch {
          // Error / Sudo cancellation handled by action caller
        }
      }
    },
    [actionConfirmation, viewModel, config, t],
  );

  // Handle create button click
  const handleCreateClick = useCallback(() => {
    // If a custom create handler is provided (e.g. page navigation), use it exclusively
    const onCreateHandler = onCreateClick || config?.onCreateClick;
    if (onCreateHandler) {
      onCreateHandler();
      return; // Don't open the modal — the handler owns the flow
    }
    // Otherwise open the create modal
    viewModel.setIsCreateModalOpen(true);
  }, [onCreateClick, config, viewModel]);

  return {
    actionConfirmation,
    handleDelete,
    handleBulkAction,
    handleCustomAction,
    handleIndividualAction,
    handleCreateClick,
  };
}
