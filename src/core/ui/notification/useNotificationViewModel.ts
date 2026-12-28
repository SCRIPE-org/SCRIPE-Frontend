"use client";

/**
 * useNotificationViewModel — Notification bell ViewModel.
 *
 * PURE WEBSOCKET — zero polling, zero periodic HTTP requests.
 * Reads real-time unread count from NotificationSignalRProvider context.
 *
 * Data flow:
 * 1. NotificationSignalRProvider connects to /hubs/notifications
 * 2. Backend OnConnectedAsync() pushes initial UnreadCountUpdated(count)
 * 3. When a notification is sent, backend pushes ReceiveNotification + UnreadCountUpdated
 * 4. This viewmodel reads those values from the provider context
 */

import { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { isContextEpochStale } from "@core/cache/context-epoch-fence";
import { useModuleQueryScope } from "@core/cache/use-module-query-scope";
import { useAppStore } from "@core/store/useAppStore";
import { notificationBellContainer } from "@core/notification/di";
import { SecureTokenService } from "@core/common/secure-token-service";
import { useNotificationHub } from "@core/providers/notification-provider";
import type { NotificationItem } from "@core/notification/entities/NotificationItem";

// ─── Types ───────────────────────────────────────────────────────────

export interface NotificationViewModel {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  /** True when the last list fetch failed — lets the UI distinguish "no notifications yet" from "couldn't load". */
  isError: boolean;
  isOpen: boolean;
  toggleOpen: () => void;
  close: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refresh: () => void;
}

// ─── Hook ────────────────────────────────────────────────────────────

export function useNotificationViewModel(): NotificationViewModel {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isError, setIsError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // The provider owns unread counts and push delivery. Lists are fetched on demand.
  const hub = useNotificationHub();
  const { tenantScope, isScopeReady, epoch } = useModuleQueryScope({ requireAuth: true });
  const principalType = useAppStore((s) => s.principalType);
  const ready = isScopeReady && !!principalType;
  const latestNotification = hub.latestNotification;

  const repo = notificationBellContainer.notificationBellRepository;
  // The shell can stay mounted when the active account changes. Clear its
  // local list before the next owner renders, even when both accounts share an ID.
  const [owner, setOwner] = useState({ tenantScope, epoch, principalType });
  const sameOwner =
    owner.tenantScope === tenantScope &&
    owner.epoch === epoch &&
    owner.principalType === principalType;
  if (!sameOwner) {
    setOwner({ tenantScope, epoch, principalType });
    setNotifications([]);
    setIsLoading(false);
    setIsError(false);
    setIsOpen(false);
  }

  // Compare the mounted owner by reference so leaving and returning to the
  // same account cannot revive callbacks captured by an earlier session.
  const liveOwner = useRef<typeof owner | null>(null);
  useLayoutEffect(() => {
    liveOwner.current = ready ? owner : null;
    return () => {
      liveOwner.current = null;
    };
  }, [owner, ready]);
  const isCurrent = useCallback(() => {
    const state = useAppStore.getState();
    return (
      liveOwner.current === owner &&
      !isContextEpochStale(owner.epoch) &&
      state.isAuthenticated &&
      !state.isAuthTransitioning &&
      state.principalType === owner.principalType
    );
  }, [owner]);

  // ─── Handle new notification from WebSocket ────────────────────
  const lastPush = useRef<typeof latestNotification>(null);
  useEffect(() => {
    if (lastPush.current === latestNotification) return;
    lastPush.current = latestNotification;
    if (!latestNotification || !isCurrent()) return;
    const item: NotificationItem = {
      id: latestNotification.id,
      title: latestNotification.title,
      body: latestNotification.body,
      type: latestNotification.type,
      category: latestNotification.category,
      actionUrl: latestNotification.actionUrl,
      createdAt: latestNotification.createdAt,
      isRead: false,
      readAt: null,
      metadataJson: null,
    };
    queueMicrotask(() => {
      if (isCurrent()) setNotifications((prev) => [item, ...prev].slice(0, 20));
    });
  }, [latestNotification, isCurrent]);

  // ─── Fetch notification list (only when dropdown opens) ────────
  const fetchList = useCallback(async () => {
    const token = SecureTokenService.getAccessToken();
    if (!token || !isCurrent()) return;
    setIsLoading(true);
    try {
      const data = await repo.getNotifications({ pageSize: 10 });
      if (isCurrent()) {
        setNotifications(data.items);
        setIsError(false);
      }
    } catch {
      // Distinguish "failed to load" from "genuinely no notifications" — the panel
      // must not silently render an empty state when the fetch itself failed.
      if (isCurrent()) setIsError(true);
    } finally {
      if (isCurrent()) setIsLoading(false);
    }
  }, [repo, isCurrent]);

  // ─── Actions ──────────────────────────────────────────────────
  const markAsRead = useCallback(
    async (id: string) => {
      if (!isCurrent()) return;
      try {
        await repo.markAsRead(id);
        if (!isCurrent()) return;
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
          ),
        );
        hub.setUnreadCount((prev: number) => Math.max(0, prev - 1));
      } catch {
        /* silently fail */
      }
    },
    [repo, hub, isCurrent],
  );

  const markAllAsRead = useCallback(async () => {
    if (!isCurrent()) return;
    try {
      await repo.markAllAsRead();
      if (!isCurrent()) return;
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() })),
      );
      hub.setUnreadCount(0);
    } catch {
      /* silently fail */
    }
  }, [repo, hub, isCurrent]);

  const toggleOpen = useCallback(() => {
    if (!isCurrent()) return;
    setIsOpen(!isOpen);
    if (!isOpen) void fetchList();
  }, [fetchList, isOpen, isCurrent]);

  const close = useCallback(() => {
    if (isCurrent()) setIsOpen(false);
  }, [isCurrent]);

  const refresh = useCallback(() => {
    if (isOpen) fetchList();
  }, [fetchList, isOpen]);

  const visible = sameOwner && ready;
  return {
    notifications: visible ? notifications : [],
    unreadCount: visible ? hub.unreadCount : 0,
    isLoading: visible && isLoading,
    isError: visible && isError,
    isOpen: visible && isOpen,
    toggleOpen,
    close,
    markAsRead,
    markAllAsRead,
    refresh,
  };
}
