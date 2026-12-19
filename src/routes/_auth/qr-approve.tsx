import { createFileRoute } from "@tanstack/react-router";
import { routeHead } from "@/app/route-head";
import Loading from "@/app/(auth)/loading";
import PageError from "@/app/(auth)/error";
import { QrApprovePageView } from "@modules/auth/signin/src/presentation/views/QrApprovePageView";

/**
 * /qr-approve — QR Code Sign-in Approval Page (mobile side)
 *
 * Public page — no auth required.
 * Loaded when user scans a QR code on the login screen of another device.
 * URL params: ?session=<sessionId>&device=<deviceInfo>&loc=<location>
 */

export const Route = createFileRoute("/_auth/qr-approve")({
  component: QrApprovePage,
  head: () =>
    routeHead({
      title: "Approve Sign-in — SCRIPE",
      description: "Approve or reject a QR code sign-in request on your account.",
      robots: { index: false, follow: false },
    }),
  pendingComponent: Loading,
  errorComponent: PageError,
});

function QrApprovePage() {
  return <QrApprovePageView />;
}
