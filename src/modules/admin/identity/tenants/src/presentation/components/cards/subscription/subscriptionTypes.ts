import type { useTenantSubscriptionViewModel } from "@modules/identity/tenants/src/presentation/viewmodels/useTenantSubscriptionViewModel";
import type { SubscriptionType } from "../../../../domain/types/SubscriptionTypes";
import type { EditionThinModel } from "../../../../domain/types/SubscriptionTypes";

export type SubscriptionViewModel = ReturnType<typeof useTenantSubscriptionViewModel>;
export interface SubscriptionView {
  vm: SubscriptionViewModel;
  subscription: NonNullable<SubscriptionViewModel["subscription"]>;
  isInternal: boolean;
}
export type SubscriptionDialog =
  | "plan"
  | "renew"
  | "convert"
  | "suspend"
  | "cancel"
  | "resume"
  | "currency";
export interface DialogProps {
  vm: SubscriptionViewModel;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export interface CycleProps extends DialogProps {
  selectedType: SubscriptionType;
  setSelectedType: (type: SubscriptionType) => void;
  currentEdition: EditionThinModel | null;
}
