import * as ReactQueryModule from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { ensureContextCacheIsolation } from "@core/cache/context-cache-orchestrator";

function createAppQueryClient(): QueryClient {
  const mod = ReactQueryModule as Record<string, unknown>;
  const QueryClientCtor = Object.prototype.hasOwnProperty.call(mod, "QueryClient")
    ? (mod["QueryClient"] as typeof QueryClient | undefined)
    : undefined;

  if (typeof QueryClientCtor !== "function") {
    // Allow isolated unit tests with partial @tanstack/react-query mocks to import auth/core cleanly
    return {} as QueryClient;
  }

  const client = new QueryClientCtor({
    defaultOptions: {
      queries: {
        // P0.2: Prevent refetching on every navigation — data stays fresh for 2 min
        staleTime: 2 * 60 * 1000, // 2 minutes
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });

  ensureContextCacheIsolation(client);
  return client;
}

export const queryClient = createAppQueryClient();
