/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type React from "react";
import { useEffect } from "react";
import { usePathname } from "@core/routing/navigation";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import dynamic from "@core/routing/dynamic";
import { isFrameablePreviewPath } from "@core/config/security-headers";
import { IsolatedPreviewProvider } from "@core/providers/isolated-preview-context";
import { ThemeProvider } from "@core/providers/theme-provider";
import { I18nProvider, type Language } from "@core/providers/i18n-provider";
import { ServiceProvider } from "@core/providers/service-provider";
import { SettingsProvider } from "@core/providers/settings-provider";
import { NavigationProvider } from "@core/providers/navigation-provider";
import { WorkspaceProvider } from "@core/providers/workspace-provider";
import { RouteGuard } from "@core/providers/route-guard";
import { PermissionProvider } from "@core/providers/permission-provider";
import { TenantContextProvider } from "@core/providers/tenant-context-provider";
import { AuthRefreshProvider } from "@core/providers/auth-refresh-provider";
import { EnhancedToaster } from "@core/ui/enhanced-toaster";
import { QueryAwareErrorBoundary } from "@core/ui/error-boundary";
import { TooltipProvider } from "@core/ui/tooltip";
import { RoutingProgressBar } from "@core/ui/routing-progress-bar";
// Side-effect-only registration imports. These must run inside the client
// module graph, not from the (server) root layout: a bare `import "./x"`
// with no used binding, reached only from an async Server Component, was
// silently dropped from the client bundle entirely -- registerXExtension()
// never ran in the browser, so every consumer read back an empty registry
// with no error (see customFieldsExtension.tsx's registeredApi). AppProvider
// is itself rendered as JSX from layout.tsx, so its own import graph is
// unconditionally part of the client bundle -- these are guaranteed to run.
import "@modules/auth"; // Eagerly run component registrations
import "@modules/identity"; // Eagerly run identity registrations
import "@modules/customization"; // Eagerly run customization registrations
import "@modules/entitlements"; // Eagerly run entitlements registrations
import "@/modules/custom-fields/custom-fields/bootstrap"; // Registers the CustomFields GenericCrudView extension

// Lazy-load React Query DevTools — dev only, zero production bundle cost
const ReactQueryDevtools =
  process.env.NODE_ENV === "development"
    ? dynamic(
        () =>
          import("@tanstack/react-query-devtools").then((m) => ({
            default: m.ReactQueryDevtools,
          })),
        { ssr: false },
      )
    : null;

// Lazy-load SignalR providers (~100KB @microsoft/signalr) — not needed for initial render
const SignalRProvider = dynamic(
  () => import("@core/providers/signalr-provider").then((m) => ({ default: m.SignalRProvider })),
  { ssr: false },
);
const NotificationSignalRProvider = dynamic(
  () =>
    import("@core/providers/notification-provider").then((m) => ({
      default: m.NotificationSignalRProvider,
    })),
  { ssr: false },
);

import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@core/query-client";

/**
 * Combined App Provider - Optimized provider composition
 *
 * This component combines all providers into a single, optimized structure
 * to reduce nesting complexity and improve performance.
 *
 * Provider order is important:
 * 1. QueryClientProvider - Server State (Must be outer layer)
 * 2. ThemeProvider - Must be outermost for theme context
 * 2a. TooltipProvider - Global tooltip context (inside ThemeProvider for correct styling)
 * 3. ServiceProvider - Provides API services
 * 4. SettingsProvider - User preferences and settings
 * 5. I18nProvider - Internationalization (depends on settings)
 * 6. ErrorBoundary - Catches all errors (must be inside I18nProvider for localization)
 * 7. PermissionProvider - Permission state
 * 8. TenantContextProvider - Tenant scoping
 * 9. SignalRProvider - Real-time audit events (depends on auth)
 * 10. NotificationSignalRProvider - Real-time notification WebSocket (depends on auth)
 * 11. NavigationProvider - Navigation and permissions (depends on auth)
 * 12. AuthRefreshProvider - Periodic refresh of permissions (depends on auth)
 * 13. RouteGuard - Route protection (depends on auth and navigation)
 *
 * @param children - The app content to be wrapped
 */
export function AppProvider({
  children,
  initialLanguage = "en",
  nonce,
}: {
  children: React.ReactNode;
  initialLanguage?: Language;
  nonce?: string;
}) {
  const pathname = usePathname() ?? "";
  const isIsolatedPreview = isFrameablePreviewPath(pathname);

  useEffect(() => {
    if (isIsolatedPreview) return;
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.location.protocol === "https:"
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Non-fatal in unsupported/private browsing contexts
      });
    }
  }, [isIsolatedPreview]);

  // Isolated preview routes (`/dashboard-preview`, `/studio-preview`) are strictly
  // presentational: zero auth refresh, SignalR, settings hydration, or API providers.
  if (isIsolatedPreview) {
    return (
      <IsolatedPreviewProvider>
        <NextThemesProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={true}
          nonce={nonce}
        >
          <TooltipProvider>
            <I18nProvider initialLanguage={initialLanguage} isolatedPreview>
              {children}
            </I18nProvider>
          </TooltipProvider>
        </NextThemesProvider>
      </IsolatedPreviewProvider>
    );
  }

  return (
    <>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider attribute="class" disableTransitionOnChange={true} nonce={nonce}>
          <TooltipProvider>
            <RoutingProgressBar />
            <ServiceProvider>
              <SettingsProvider>
                <I18nProvider initialLanguage={initialLanguage}>
                  <QueryAwareErrorBoundary>
                    <PermissionProvider>
                      <TenantContextProvider>
                        <SignalRProvider>
                          <NotificationSignalRProvider>
                            <NavigationProvider>
                              <WorkspaceProvider>
                                <AuthRefreshProvider intervalMs={1000 * 60 * 5}>
                                  <RouteGuard>{children}</RouteGuard>
                                </AuthRefreshProvider>
                              </WorkspaceProvider>
                            </NavigationProvider>
                          </NotificationSignalRProvider>
                        </SignalRProvider>
                      </TenantContextProvider>
                    </PermissionProvider>
                  </QueryAwareErrorBoundary>
                  <EnhancedToaster />
                </I18nProvider>
              </SettingsProvider>
            </ServiceProvider>
          </TooltipProvider>
        </ThemeProvider>
        {/* React Query DevTools — only rendered in development */}
        {process.env.NODE_ENV === "development" && ReactQueryDevtools && (
          <ReactQueryDevtools
            {...({ initialIsOpen: false, buttonPosition: "bottom-right" } as any)}
          />
        )}
      </QueryClientProvider>
    </>
  );
}
