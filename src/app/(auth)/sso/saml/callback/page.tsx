import { Suspense } from "react";
import type { Metadata } from "@core/routing/metadata";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";
import SamlAcsCallbackView from "@modules/auth/signin/src/presentation/views/SamlAcsCallbackView";

export const metadata: Metadata = {
  title: "SAML Redirecting | SCRIPE",
  description: "Processing your SAML Sign-in...",
};

export default function SamlCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-nx-ground p-4">
          <div className="w-full max-w-md">
            <ShellBootstrapSkeleton variant="card" />
          </div>
        </div>
      }
    >
      <SamlAcsCallbackView />
    </Suspense>
  );
}
