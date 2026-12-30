import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { advanceContextCacheEpoch } from "@core/cache/context-epoch-fence";
import { SecureTokenService } from "@core/common/secure-token-service";
import type {
  NotificationItem,
  NotificationListResponse,
} from "@core/notification/entities/NotificationItem";
import type { NotificationPushPayload } from "@core/providers/notification-provider";
import { useAppStore } from "@core/store/useAppStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";
import { useNotificationViewModel } from "../useNotificationViewModel";

const { repo, hub } = vi.hoisted(() => ({
  repo: { getNotifications: vi.fn(), markAsRead: vi.fn(), markAllAsRead: vi.fn() },
  hub: {
    latestNotification: null as NotificationPushPayload | null,
    unreadCount: 3,
    setUnreadCount: vi.fn(),
  },
}));
vi.mock("@core/notification/di", () => ({
  notificationBellContainer: { notificationBellRepository: repo },
}));
vi.mock("@core/providers/notification-provider", () => ({ useNotificationHub: () => hub }));
vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => null,
  useOptionalTenantContext: () => null,
}));

function item(title: string): NotificationItem {
  return {
    id: "same-id",
    title,
    body: "",
    type: "info",
    category: "system",
    isRead: false,
    readAt: null,
    actionUrl: null,
    metadataJson: null,
    createdAt: "2026-12-26T00:00:00Z",
  };
}
function page(title: string): NotificationListResponse {
  return { items: [item(title)], pageSize: 10, pageNumber: 1, totalCount: 1 };
}
function user(id = "actor", tenantId = "tenant-a") {
  return new SessionPrincipal({
    principalType: "user",
    id,
    username: "alice",
    firstName: "Alice",
    lastName: "Test",
    phoneNumber: "+1000000000",
    userTypeName: "User",
    email: "alice@scripe.test",
    tenantId,
  });
}
function switchFamily() {
  act(() => useAppStore.setState({ principalType: "customer_account" }));
}

describe("mounted notification ownership", () => {
  const initial = useAppStore.getState();
  beforeEach(() => {
    vi.resetAllMocks();
    hub.latestNotification = null;
    vi.spyOn(SecureTokenService, "getAccessToken").mockReturnValue("fixture");
    useAppStore.setState({
      user: user(),
      principalType: "user",
      isAuthenticated: true,
      isAuthTransitioning: false,
      _hasHydrated: true,
      permissions: ["read", "write"],
      roles: [],
      restrictedFields: {},
    });
    repo.getNotifications.mockResolvedValue(page("A"));
    repo.markAsRead.mockResolvedValue(undefined);
    repo.markAllAsRead.mockResolvedValue(undefined);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    useAppStore.setState(initial);
  });

  it.each(["family", "tenant", "permission", "epoch", "transition"] as const)(
    "clears every visible frame when the %s changes",
    async (change) => {
      const frames: unknown[] = [];
      let watching = false;
      const { result } = renderHook(() => {
        const vm = useNotificationViewModel();
        if (watching) frames.push([vm.notifications, vm.isOpen, vm.isLoading, vm.isError]);
        return vm;
      });
      act(() => result.current.toggleOpen());
      await waitFor(() => expect(result.current.notifications).toEqual([item("A")]));
      watching = true;
      act(() => {
        if (change === "family") useAppStore.setState({ principalType: "customer_account" });
        if (change === "tenant") useAppStore.setState({ user: user("actor", "tenant-b") });
        if (change === "permission") useAppStore.setState({ permissions: ["read"] });
        if (change === "epoch") advanceContextCacheEpoch();
        if (change === "transition") useAppStore.setState({ isAuthTransitioning: true });
      });
      expect(frames.length).toBeGreaterThan(0);
      for (const frame of frames) expect(frame).toEqual([[], false, false, false]);
    },
  );

  it.each(["resolve", "reject"])(
    "ignores a prior list %s while the new owner is loading",
    async (outcome) => {
      const stale = Promise.withResolvers<NotificationListResponse>();
      const active = Promise.withResolvers<NotificationListResponse>();
      repo.getNotifications.mockReturnValueOnce(stale.promise).mockReturnValueOnce(active.promise);
      const { result } = renderHook(useNotificationViewModel);
      act(() => result.current.toggleOpen());
      switchFamily();
      act(() => result.current.toggleOpen());
      await act(async () => {
        if (outcome === "resolve") stale.resolve(page("old"));
        else stale.reject(new Error("old"));
      });
      expect(result.current.notifications).toEqual([]);
      expect(result.current.isError).toBe(false);
      expect(result.current.isLoading).toBe(true);
      await act(async () => active.resolve(page("B")));
      expect(result.current.notifications).toEqual([item("B")]);
    },
  );

  it.each(["one", "all"])("ignores delayed %s read receipts for another family", async (which) => {
    const late = Promise.withResolvers<void>();
    const action = which === "one" ? repo.markAsRead : repo.markAllAsRead;
    action.mockReturnValueOnce(late.promise);
    const { result } = renderHook(useNotificationViewModel);
    const prior = result.current;
    act(() => {
      if (which === "one") void prior.markAsRead("same-id");
      else void prior.markAllAsRead();
    });
    expect(action).toHaveBeenCalledOnce();
    repo.getNotifications.mockResolvedValue(page("B"));
    switchFamily();
    act(() => result.current.toggleOpen());
    await waitFor(() => expect(result.current.notifications).toEqual([item("B")]));
    await act(async () => late.resolve());
    expect(result.current.notifications).toEqual([item("B")]);
    expect(hub.setUnreadCount).not.toHaveBeenCalled();
    await act(async () => {
      if (which === "one") await prior.markAsRead("same-id");
      else await prior.markAllAsRead();
    });
    expect(action).toHaveBeenCalledOnce();
  });

  it("drops a queued push across a family switch and accepts the next push", async () => {
    const { result, rerender } = renderHook(useNotificationViewModel);
    hub.latestNotification = item("old");
    rerender();
    switchFamily();
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.notifications).toEqual([]);
    hub.latestNotification = item("current");
    rerender();
    await waitFor(() => expect(result.current.notifications).toEqual([item("current")]));
  });

  it("expires a prior owner's callbacks after a round trip and unmount", async () => {
    const { result, unmount } = renderHook(useNotificationViewModel);
    const first = result.current;
    switchFamily();
    act(() => useAppStore.setState({ principalType: "user" }));
    act(() => first.toggleOpen());
    expect(repo.getNotifications).not.toHaveBeenCalled();
    const late = Promise.withResolvers<void>();
    repo.markAllAsRead.mockReturnValueOnce(late.promise);
    act(() => {
      void result.current.markAllAsRead();
    });
    expect(repo.markAllAsRead).toHaveBeenCalledOnce();
    unmount();
    await act(async () => late.resolve());
    expect(hub.setUnreadCount).not.toHaveBeenCalled();
  });

  it("blocks reads and mutations until the principal and context are ready", async () => {
    useAppStore.setState({ principalType: null });
    const { result } = renderHook(useNotificationViewModel);
    expect(result.current.unreadCount).toBe(0);
    act(() => result.current.toggleOpen());
    await act(async () => result.current.markAsRead("same-id"));
    await act(async () => result.current.markAllAsRead());
    expect(repo.getNotifications).not.toHaveBeenCalled();
    expect(repo.markAsRead).not.toHaveBeenCalled();
    expect(repo.markAllAsRead).not.toHaveBeenCalled();
  });

  it("preserves the open list through identity ciphertext and permission ordering refreshes", async () => {
    const { result } = renderHook(useNotificationViewModel);
    act(() => result.current.toggleOpen());
    await waitFor(() => expect(result.current.notifications).toEqual([item("A")]));
    act(() =>
      useAppStore.setState({ user: user("new-ciphertext"), permissions: ["write", "read"] }),
    );
    expect(result.current.isOpen).toBe(true);
    expect(result.current.notifications).toEqual([item("A")]);
    await act(async () => result.current.markAsRead("same-id"));
    expect(result.current.notifications[0]?.isRead).toBe(true);
    expect(hub.setUnreadCount.mock.calls[0]?.[0](3)).toBe(2);
    await act(async () => result.current.markAllAsRead());
    expect(hub.setUnreadCount).toHaveBeenLastCalledWith(0);
    expect(repo.getNotifications).toHaveBeenCalledOnce();
  });
});
