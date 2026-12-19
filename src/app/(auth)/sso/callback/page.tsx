import type { Metadata } from "@core/routing/metadata";
import { SsoCallbackView } from "@modules/auth/signin/src/presentation/views/SsoCallbackView";
import { Suspense } from "react";
import { ShellBootstrapSkeleton } from "@core/ui/skeleton-composites";

export const metadata: Metadata = {
  title: "SSO Login | SCRIPE",
  description: "Processing SSO authentication",
};

export default function SsoCallbackPage() {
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
      <SsoCallbackView />
    </Suspense>
  );
}
