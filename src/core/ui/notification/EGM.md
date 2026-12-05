# @core/ui/notification

## Overview

In-app notification bell UI (`NotificationBell`) and ViewModel (`useNotificationViewModel`) integrating with Core SignalR notification dispatches.

## Interface

- **Barrel (`./index.ts`)**: `NotificationBell` (`./NotificationBell.tsx`), `useNotificationViewModel`, `NotificationViewModel` (`./useNotificationViewModel.ts`)

## Invariants

- **Tenant-Scoped Unread State**: Notification counts and feeds reflect the active tenant/user session from `useNotificationViewModel`.

## Side Effects

- Connects/subscribes to real-time notification updates and invokes read-receipt mutations.

## Verification

- Run: `pnpm --dir SCRIPE-Frontend exec vitest run src/core/ui/notification/`
- Run: `scripe build frontend`
