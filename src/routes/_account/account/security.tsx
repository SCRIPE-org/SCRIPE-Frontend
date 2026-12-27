import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/account/account/security/Loading";
import { AccountSecurityPage } from "@modules/profile/core/src/presentation/views/AccountSecurityPage";

export const Route = createFileRoute("/_account/account/security")({
  component: AccountSecurityPage,
  pendingComponent: Loading,
});
