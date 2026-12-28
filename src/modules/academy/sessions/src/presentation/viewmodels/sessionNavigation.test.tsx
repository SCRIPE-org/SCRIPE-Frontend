import { QueryClient, QueryClientProvider, QueryObserver } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Route } from "@/routes/_modules/(academy)/academy/sessions/index";
import { useTransitionSession } from "./useSessionsViewModel";

vi.mock("@modules/academy/sessions", () => ({ SessionsListView: () => null }));
vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({
    sessionsRepository: { transition: async () => ({ id: "session", version: "2" }) },
  }),
}));
vi.mock("@modules/academy/shared", () => ({ useAcademyScope: () => ["tenant", "user"] }));
vi.mock("@core/hooks/use-permission", () => ({}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn() }),
}));
vi.mock("./useSessionsCopy", () => ({ useSessionsCopy: () => ({ copy: String }) }));
vi.mock("@/shell/route-head", () => ({}));
vi.mock("@/shell/modules/Loading", () => ({ default: () => null }));
vi.mock("@/shell/modules/Error", () => ({ default: () => null }));
vi.mock("@/shell/modules/NotFound", () => ({ default: () => null }));
vi.mock("@core/ui/module-error-boundary", () => ({}));

it("preserves opaque group IDs and uses the first repeated value", () => {
  const validate = Route.options.validateSearch;
  if (typeof validate !== "function") throw new Error("Missing session search validator");
  expect(validate({ groupId: ["001", "other"] })).toEqual({ groupId: "001" });
  expect(validate({ groupId: 123 })).toEqual({ groupId: undefined });
  expect(validate({ groupId: "" })).toEqual({ groupId: undefined });
});

it("refreshes visible session lists and leaves inactive pages stale within the current scope", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  const key = ["academy-sessions", "tenant", "user", "list"];
  const active = vi.fn(async () => 1);
  const inactive = vi.fn(async () => 2);
  const other = ["academy-sessions", "other", "user", "list", 1];
  client.setQueryData(other, 1);
  client.setQueryData([...key, 1], 1);
  await client.fetchQuery({ queryKey: [...key, 2], queryFn: inactive });
  const observer = new QueryObserver(client, { queryKey: [...key, 1], queryFn: active });
  const unsubscribe = observer.subscribe(() => {});
  const hook = renderHook(
    () =>
      useTransitionSession(
        { id: "session", version: "1" } as Parameters<typeof useTransitionSession>[0],
        "start",
      ),
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
  try {
    await hook.result.current.mutateAsync(undefined);
    expect(active).toHaveBeenCalledTimes(1);
    expect(inactive).toHaveBeenCalledTimes(1);
    expect(client.getQueryState([...key, 2])?.isInvalidated).toBe(true);
    expect(client.getQueryState(other)?.isInvalidated).toBe(false);
  } finally {
    hook.unmount();
    unsubscribe();
    client.clear();
  }
});
