import { createFileRoute } from "@tanstack/react-router";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
/**
 * Dashboard Preview Page — Isolated dashboard layout preview for the Customizer Studio.
 *
 * This page sits under (auth) so it has NO DashboardLayout wrapper and NO auth guard.
 * The DashboardPreviewShell renders the real layout components directly with mock content,
 * receiving settings via postMessage from the Customizer Studio parent window.
 *
 * Pattern mirrors: /studio-preview → LoginPreviewShell (login page preview)
 */
import { DashboardPreviewShell } from "@modules/customization/branding/src/presentation/components/DashboardPreviewShell";

export const Route = createFileRoute("/_auth/dashboard-preview")({
  component: DashboardPreviewPage,
  pendingComponent: Loading,
  errorComponent: PageError,
});

function DashboardPreviewPage() {
  return <DashboardPreviewShell />;
}
