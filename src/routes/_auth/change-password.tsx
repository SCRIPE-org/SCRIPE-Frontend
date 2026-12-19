import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/shell/auth/Loading";
import PageError from "@/shell/auth/Error";
/**
 * Force Change Password Page
 *
 * Displayed when an admin's mustChangePassword flag is set.
 * The route guard enforces this redirect — the admin cannot access
 * any other page until they change their password.
 */
import { ForceChangePasswordView } from "@modules/profile/core/src/presentation/views/ForceChangePasswordView";

export const Route = createFileRoute("/_auth/change-password")({
  component: ChangePasswordPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function ChangePasswordPage() {
  return <ForceChangePasswordView />;
}
